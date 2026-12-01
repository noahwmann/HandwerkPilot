-- AngebotsPilot V1 – Grundschema
-- Regeln: Jede Tabelle mit Betriebsdaten hat company_id, RLS und zusammengesetzte
-- Fremdschlüssel (id, company_id), damit kein Datensatz auf Daten eines anderen
-- Betriebs zeigen kann. Geld als Integer in Cent, Mengen/Maße als numeric.

create schema if not exists app_private;
grant usage on schema app_private to authenticated, anon;

-- ---------------------------------------------------------------------------
-- Betriebe und Mitgliedschaften
-- ---------------------------------------------------------------------------

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  owner_name text check (char_length(owner_name) <= 200),
  street text check (char_length(street) <= 200),
  postal_code text check (char_length(postal_code) <= 20),
  city text check (char_length(city) <= 100),
  phone text check (char_length(phone) <= 50),
  email text check (char_length(email) <= 200),
  website text check (char_length(website) <= 200),
  tax_number text check (char_length(tax_number) <= 50),
  vat_id text check (char_length(vat_id) <= 50),
  bank_name text check (char_length(bank_name) <= 100),
  iban text check (char_length(iban) <= 50),
  bic text check (char_length(bic) <= 20),
  logo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.company_members (
  company_id uuid not null references public.companies (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner')),
  created_at timestamptz not null default now(),
  primary key (company_id, user_id),
  -- V1: ein Betrieb je Nutzer
  unique (user_id)
);

create or replace function app_private.is_member(p_company_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.company_members m
    where m.company_id = p_company_id and m.user_id = (select auth.uid())
  );
$$;

create or replace function app_private.current_company_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.company_id from public.company_members m where m.user_id = (select auth.uid());
$$;

create or replace function app_private.try_uuid(p text)
returns uuid
language plpgsql
immutable
as $$
begin
  return p::uuid;
exception when others then
  return null;
end;
$$;

grant execute on function app_private.is_member(uuid) to authenticated;
grant execute on function app_private.current_company_id() to authenticated;
grant execute on function app_private.try_uuid(text) to authenticated, anon;

create table public.company_settings (
  company_id uuid primary key references public.companies (id) on delete cascade,
  default_tax_rate numeric(5, 2) not null default 19 check (default_tax_rate between 0 and 100),
  small_business boolean not null default false,
  small_business_note text check (char_length(small_business_note) <= 500),
  payment_terms text check (char_length(payment_terms) <= 1000),
  validity_days integer not null default 30 check (validity_days between 1 and 365),
  -- Abzugsregel für Öffnungen: keine stille Voreinstellung (null = nicht eingerichtet)
  opening_rule text check (opening_rule in ('all', 'threshold')),
  opening_threshold_m2 numeric(6, 3) check (opening_threshold_m2 > 0),
  next_offer_number integer not null default 1 check (next_offer_number >= 1),
  ai_retention_days integer not null default 90 check (ai_retention_days between 1 and 3650),
  updated_at timestamptz not null default now(),
  check (opening_rule is distinct from 'threshold' or opening_threshold_m2 is not null)
);

-- ---------------------------------------------------------------------------
-- Kunden und Leistungskatalog
-- ---------------------------------------------------------------------------

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default app_private.current_company_id()
    references public.companies (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  company_name text check (char_length(company_name) <= 200),
  email text check (char_length(email) <= 200),
  phone text check (char_length(phone) <= 50),
  street text check (char_length(street) <= 200),
  postal_code text check (char_length(postal_code) <= 20),
  city text check (char_length(city) <= 100),
  notes text check (char_length(notes) <= 5000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, company_id)
);
create index customers_company_idx on public.customers (company_id, name);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default app_private.current_company_id()
    references public.companies (id) on delete cascade,
  trade text not null default 'painting' check (trade in ('painting')),
  name text not null check (char_length(name) between 1 and 200),
  description text check (char_length(description) <= 2000),
  unit text not null check (unit in ('m2', 'lfm', 'stk', 'h', 'psch')),
  net_price_cents integer check (net_price_cents >= 0),
  tax_rate numeric(5, 2) check (tax_rate between 0 and 100),
  task_key text check (task_key in ('wall_paint', 'ceiling_paint', 'priming', 'crack_filling', 'other')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, company_id)
);
create index services_company_idx on public.services (company_id, name);

-- ---------------------------------------------------------------------------
-- Angebote
-- ---------------------------------------------------------------------------

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default app_private.current_company_id()
    references public.companies (id) on delete cascade,
  customer_id uuid,
  offer_number integer,
  status text not null default 'draft' check (status in ('draft', 'approved', 'sent', 'accepted', 'rejected')),
  title text not null default 'Angebot' check (char_length(title) between 1 and 200),
  description text check (char_length(description) <= 5000),
  valid_until date,
  discount_percent numeric(5, 2) not null default 0 check (discount_percent between 0 and 100),
  source_request_id uuid,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, company_id),
  unique (company_id, offer_number),
  foreign key (customer_id, company_id) references public.customers (id, company_id)
);
create index offers_company_idx on public.offers (company_id, updated_at desc);

create table public.rooms (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default app_private.current_company_id()
    references public.companies (id) on delete cascade,
  offer_id uuid not null,
  name text not null check (char_length(name) between 1 and 100),
  length numeric(8, 3) check (length > 0),
  length_source text not null default 'missing'
    check (length_source in ('measured', 'customer_statement', 'estimated', 'missing')),
  length_estimate_confirmed boolean not null default false,
  width numeric(8, 3) check (width > 0),
  width_source text not null default 'missing'
    check (width_source in ('measured', 'customer_statement', 'estimated', 'missing')),
  width_estimate_confirmed boolean not null default false,
  height numeric(8, 3) check (height > 0),
  height_source text not null default 'missing'
    check (height_source in ('measured', 'customer_statement', 'estimated', 'missing')),
  height_estimate_confirmed boolean not null default false,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (id, company_id),
  foreign key (offer_id, company_id) references public.offers (id, company_id) on delete cascade,
  check ((length is null) = (length_source = 'missing')),
  check ((width is null) = (width_source = 'missing')),
  check ((height is null) = (height_source = 'missing'))
);
create index rooms_offer_idx on public.rooms (offer_id, position);

create table public.openings (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default app_private.current_company_id()
    references public.companies (id) on delete cascade,
  room_id uuid not null,
  kind text not null check (kind in ('door', 'window', 'other')),
  width numeric(6, 3) not null check (width > 0),
  height numeric(6, 3) not null check (height > 0),
  count integer not null default 1 check (count between 1 and 100),
  created_at timestamptz not null default now(),
  foreign key (room_id, company_id) references public.rooms (id, company_id) on delete cascade
);
create index openings_room_idx on public.openings (room_id);

create table public.offer_items (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default app_private.current_company_id()
    references public.companies (id) on delete cascade,
  offer_id uuid not null,
  service_id uuid,
  room_id uuid,
  area_kind text check (area_kind in ('wall', 'ceiling')),
  description text not null check (char_length(description) between 1 and 2000),
  quantity numeric(12, 3) check (quantity > 0),
  unit text not null check (unit in ('m2', 'lfm', 'stk', 'h', 'psch')),
  unit_price_cents integer check (unit_price_cents >= 0),
  tax_rate numeric(5, 2) check (tax_rate between 0 and 100),
  -- calculated: aus Raummaßen; manual: manuelle Position; override: berechnete Menge manuell geändert
  quantity_source text not null default 'manual' check (quantity_source in ('calculated', 'manual', 'override')),
  quantity_reason text check (char_length(quantity_reason) <= 500),
  calculation_trace text,
  confirmed_at timestamptz,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (offer_id, company_id) references public.offers (id, company_id) on delete cascade,
  foreign key (service_id, company_id) references public.services (id, company_id) on delete set null (service_id),
  foreign key (room_id, company_id) references public.rooms (id, company_id) on delete set null (room_id),
  check (quantity_source <> 'override' or char_length(coalesce(quantity_reason, '')) > 0),
  check (quantity_source <> 'calculated' or (room_id is not null and area_kind is not null))
);
create index offer_items_offer_idx on public.offer_items (offer_id, position);

create table public.offer_versions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id) on delete cascade,
  offer_id uuid not null,
  version_number integer not null check (version_number >= 1),
  snapshot jsonb not null,
  pdf_path text,
  approved_by uuid,
  approved_at timestamptz not null default now(),
  unique (offer_id, version_number),
  foreign key (offer_id, company_id) references public.offers (id, company_id)
);
create index offer_versions_offer_idx on public.offer_versions (offer_id, version_number desc);

create table public.ai_requests (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default app_private.current_company_id()
    references public.companies (id) on delete cascade,
  user_id uuid default auth.uid(),
  offer_id uuid,
  input_text text check (char_length(input_text) <= 8000),
  output jsonb,
  status text not null default 'pending' check (status in ('pending', 'succeeded', 'failed')),
  error text,
  model text,
  prompt_version text,
  token_usage jsonb,
  duration_ms integer,
  purged_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, company_id),
  foreign key (offer_id, company_id) references public.offers (id, company_id) on delete set null (offer_id)
);
create index ai_requests_company_idx on public.ai_requests (company_id, created_at desc);

alter table public.offers
  add foreign key (source_request_id, company_id) references public.ai_requests (id, company_id)
  on delete set null (source_request_id);

-- Pilot-Anmeldungen von der Landingseite (keine Betriebsdaten)
create table public.pilot_signups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 200),
  email text not null check (char_length(email) between 3 and 200 and email like '%@%'),
  company_name text check (char_length(company_name) <= 200),
  trade text check (char_length(trade) <= 100),
  message text check (char_length(message) <= 2000),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Trigger: updated_at, Bearbeitungssperre, Unveränderlichkeit
-- ---------------------------------------------------------------------------

create or replace function app_private.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

create trigger companies_touch before update on public.companies
  for each row execute function app_private.touch_updated_at();
create trigger company_settings_touch before update on public.company_settings
  for each row execute function app_private.touch_updated_at();
create trigger customers_touch before update on public.customers
  for each row execute function app_private.touch_updated_at();
create trigger services_touch before update on public.services
  for each row execute function app_private.touch_updated_at();
create trigger offers_touch before update on public.offers
  for each row execute function app_private.touch_updated_at();
create trigger offer_items_touch before update on public.offer_items
  for each row execute function app_private.touch_updated_at();

-- Statusänderungen am Angebot: „approved“ nur über approve_offer(); Nummer unveränderlich.
create or replace function app_private.guard_offer_update()
returns trigger language plpgsql as $$
begin
  if new.company_id is distinct from old.company_id then
    raise exception 'company_id darf nicht geändert werden';
  end if;
  if new.offer_number is distinct from old.offer_number
     and coalesce(current_setting('app.approving', true), '') <> 'on' then
    raise exception 'Angebotsnummer darf nicht geändert werden';
  end if;
  if new.status = 'approved' and old.status <> 'approved'
     and coalesce(current_setting('app.approving', true), '') <> 'on' then
    raise exception 'Freigabe nur über die Freigabeprüfung';
  end if;
  if new.status <> old.status and not (
       (old.status = 'draft' and new.status = 'approved')
    or (old.status = 'approved' and new.status in ('sent', 'draft'))
    or (old.status = 'sent' and new.status in ('accepted', 'rejected', 'draft'))
    or (old.status = 'rejected' and new.status = 'draft')
  ) then
    raise exception 'Statuswechsel von % zu % ist nicht erlaubt', old.status, new.status;
  end if;
  -- Inhalt nur im Entwurf änderbar (Statuswechsel selbst ausgenommen)
  if old.status <> 'draft' and new.status = old.status and (
       new.title is distinct from old.title
    or new.description is distinct from old.description
    or new.customer_id is distinct from old.customer_id
    or new.valid_until is distinct from old.valid_until
    or new.discount_percent is distinct from old.discount_percent
  ) then
    raise exception 'Angebot ist nicht im Entwurf und kann nicht bearbeitet werden';
  end if;
  return new;
end;
$$;

create trigger offers_guard before update on public.offers
  for each row execute function app_private.guard_offer_update();

create or replace function app_private.guard_offer_delete()
returns trigger language plpgsql as $$
begin
  -- Beim Löschen des ganzen Betriebs (Kontolöschung) erlaubt
  if not exists (select 1 from public.companies c where c.id = old.company_id) then
    return old;
  end if;
  if old.status <> 'draft' or exists (select 1 from public.offer_versions v where v.offer_id = old.id) then
    raise exception 'Nur Entwürfe ohne freigegebene Version können gelöscht werden';
  end if;
  return old;
end;
$$;

create trigger offers_guard_delete before delete on public.offers
  for each row execute function app_private.guard_offer_delete();

-- Räume, Öffnungen und Positionen nur im Entwurf änderbar; Änderungen markieren das Angebot.
create or replace function app_private.guard_offer_child()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_offer_id uuid;
  v_status text;
  v_company uuid;
begin
  if tg_table_name = 'openings' then
    select r.offer_id into v_offer_id from public.rooms r
      where r.id = coalesce(new.room_id, old.room_id);
  else
    v_offer_id := coalesce(new.offer_id, old.offer_id);
  end if;

  select o.status, o.company_id into v_status, v_company from public.offers o where o.id = v_offer_id;
  -- Angebot oder Raum wird gerade per Kaskade gelöscht
  if v_status is null then
    return coalesce(new, old);
  end if;
  if v_status <> 'draft' then
    raise exception 'Angebot ist nicht im Entwurf und kann nicht bearbeitet werden';
  end if;
  update public.offers set updated_at = clock_timestamp() where id = v_offer_id;
  return coalesce(new, old);
end;
$$;

create trigger rooms_guard before insert or update or delete on public.rooms
  for each row execute function app_private.guard_offer_child();
create trigger openings_guard before insert or update or delete on public.openings
  for each row execute function app_private.guard_offer_child();
create trigger offer_items_guard before insert or update or delete on public.offer_items
  for each row execute function app_private.guard_offer_child();

-- Versionen sind unveränderlich. Einzige Ausnahme: pdf_path wird einmalig gesetzt.
create or replace function app_private.guard_version()
returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    if not exists (select 1 from public.companies c where c.id = old.company_id) then
      return old;
    end if;
    raise exception 'Freigegebene Versionen können nicht gelöscht werden';
  end if;
  if old.pdf_path is null and new.pdf_path is not null
     and new.id = old.id and new.company_id = old.company_id and new.offer_id = old.offer_id
     and new.version_number = old.version_number and new.snapshot = old.snapshot
     and new.approved_by is not distinct from old.approved_by and new.approved_at = old.approved_at then
    return new;
  end if;
  raise exception 'Freigegebene Versionen sind unveränderlich';
end;
$$;

create trigger offer_versions_guard before update or delete on public.offer_versions
  for each row execute function app_private.guard_version();

-- ---------------------------------------------------------------------------
-- Funktionen
-- ---------------------------------------------------------------------------

create or replace function public.create_company(p_name text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Nicht angemeldet';
  end if;
  if exists (select 1 from public.company_members where user_id = (select auth.uid())) then
    raise exception 'Für dieses Konto existiert bereits ein Betrieb';
  end if;
  insert into public.companies (name) values (p_name) returning id into v_id;
  insert into public.company_members (company_id, user_id, role) values (v_id, (select auth.uid()), 'owner');
  insert into public.company_settings (company_id) values (v_id);
  return v_id;
end;
$$;

revoke execute on function public.create_company(text) from public, anon;
grant execute on function public.create_company(text) to authenticated;

/**
 * Freigabe: prüft serverseitig, vergibt lückenlos die Angebotsnummer (Zeilensperre
 * auf company_settings), erzeugt die unveränderliche Version und setzt den Status.
 * Der Snapshot wird von der Anwendung (Rechenkern) erstellt; die Datenbank prüft
 * zusätzlich die Mindestbedingungen und den Bearbeitungsstand (updated_at).
 */
create or replace function public.approve_offer(
  p_offer_id uuid,
  p_expected_updated_at timestamptz,
  p_snapshot jsonb
)
returns table (version_id uuid, version_number integer, offer_number integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_offer public.offers%rowtype;
  v_small boolean;
  v_number integer;
  v_version integer;
  v_version_id uuid;
begin
  select * into v_offer from public.offers o where o.id = p_offer_id for update;
  if not found or not app_private.is_member(v_offer.company_id) then
    raise exception 'Angebot nicht gefunden';
  end if;
  if v_offer.status <> 'draft' then
    raise exception 'Angebot ist bereits freigegeben oder nicht im Entwurf';
  end if;
  if v_offer.updated_at <> p_expected_updated_at then
    raise exception 'Angebot wurde inzwischen geändert. Bitte neu laden und erneut prüfen.';
  end if;
  if v_offer.customer_id is null then
    raise exception 'Kein Kunde zugeordnet';
  end if;

  select s.small_business into v_small from public.company_settings s where s.company_id = v_offer.company_id;

  if not exists (select 1 from public.offer_items i where i.offer_id = p_offer_id) then
    raise exception 'Angebot hat keine Positionen';
  end if;
  if exists (
    select 1 from public.offer_items i
    where i.offer_id = p_offer_id
      and (i.quantity is null or i.unit_price_cents is null or i.confirmed_at is null
           or (not v_small and i.tax_rate is null))
  ) then
    raise exception 'Es gibt offene oder unbestätigte Positionen';
  end if;
  if exists (
    select 1 from public.rooms r
    where r.offer_id = p_offer_id
      and exists (select 1 from public.offer_items i where i.room_id = r.id and i.quantity_source = 'calculated')
      and ((r.length_source = 'estimated' and not r.length_estimate_confirmed)
        or (r.width_source = 'estimated' and not r.width_estimate_confirmed)
        or (r.height_source = 'estimated' and not r.height_estimate_confirmed))
  ) then
    raise exception 'Geschätzte Maße sind noch nicht einzeln bestätigt';
  end if;

  v_number := v_offer.offer_number;
  if v_number is null then
    update public.company_settings s
      set next_offer_number = s.next_offer_number + 1
      where s.company_id = v_offer.company_id
      returning s.next_offer_number - 1 into v_number;
  end if;

  select coalesce(max(v.version_number), 0) + 1 into v_version
    from public.offer_versions v where v.offer_id = p_offer_id;

  insert into public.offer_versions (company_id, offer_id, version_number, snapshot, approved_by)
  values (
    v_offer.company_id, p_offer_id, v_version,
    p_snapshot || jsonb_build_object('offer_number', v_number, 'version_number', v_version, 'approved_at', now()),
    (select auth.uid())
  )
  returning id into v_version_id;

  perform set_config('app.approving', 'on', true);
  update public.offers o set status = 'approved', offer_number = v_number where o.id = p_offer_id;
  perform set_config('app.approving', 'off', true);

  return query select v_version_id, v_version, v_number;
end;
$$;

revoke execute on function public.approve_offer(uuid, timestamptz, jsonb) from public, anon;
grant execute on function public.approve_offer(uuid, timestamptz, jsonb) to authenticated;

create or replace function public.set_version_pdf(p_version_id uuid, p_path text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v public.offer_versions%rowtype;
begin
  select * into v from public.offer_versions where id = p_version_id;
  if not found or not app_private.is_member(v.company_id) then
    raise exception 'Version nicht gefunden';
  end if;
  if v.pdf_path is not null then
    raise exception 'PDF ist bereits gespeichert';
  end if;
  if split_part(p_path, '/', 1) <> v.company_id::text then
    raise exception 'Ungültiger Pfad';
  end if;
  update public.offer_versions set pdf_path = p_path where id = p_version_id;
end;
$$;

revoke execute on function public.set_version_pdf(uuid, text) from public, anon;
grant execute on function public.set_version_pdf(uuid, text) to authenticated;

-- Löschfrist: Anfragetexte und KI-Ausgaben nach ai_retention_days leeren.
create or replace function public.purge_expired_ai_requests()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.ai_requests a
     set input_text = null, output = null, purged_at = now()
    from public.company_settings s
   where s.company_id = a.company_id
     and a.purged_at is null
     and a.created_at < now() - make_interval(days => s.ai_retention_days)
     and (
       -- Aufruf durch Nutzer: nur eigener Betrieb; Aufruf ohne Sitzung (Cron): alle
       (select auth.uid()) is null or app_private.is_member(a.company_id)
     );
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke execute on function public.purge_expired_ai_requests() from public, anon;
grant execute on function public.purge_expired_ai_requests() to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.companies enable row level security;
alter table public.company_members enable row level security;
alter table public.company_settings enable row level security;
alter table public.customers enable row level security;
alter table public.services enable row level security;
alter table public.offers enable row level security;
alter table public.rooms enable row level security;
alter table public.openings enable row level security;
alter table public.offer_items enable row level security;
alter table public.offer_versions enable row level security;
alter table public.ai_requests enable row level security;
alter table public.pilot_signups enable row level security;

-- Grundrechte: anon hat auf Betriebsdaten keine Rechte.
revoke all on all tables in schema public from anon;
grant insert on public.pilot_signups to anon, authenticated;

create policy companies_select on public.companies for select to authenticated
  using (app_private.is_member(id));
create policy companies_update on public.companies for update to authenticated
  using (app_private.is_member(id)) with check (app_private.is_member(id));
revoke insert, delete on public.companies from authenticated;

create policy members_select on public.company_members for select to authenticated
  using (user_id = (select auth.uid()));
revoke insert, update, delete on public.company_members from authenticated;

create policy settings_select on public.company_settings for select to authenticated
  using (app_private.is_member(company_id));
create policy settings_update on public.company_settings for update to authenticated
  using (app_private.is_member(company_id)) with check (app_private.is_member(company_id));
revoke insert, delete, update on public.company_settings from authenticated;
grant update (default_tax_rate, small_business, small_business_note, payment_terms, validity_days,
  opening_rule, opening_threshold_m2, ai_retention_days) on public.company_settings to authenticated;

-- Standardrichtlinien für Tabellen mit company_id
do $$
declare
  t text;
begin
  foreach t in array array['customers', 'services', 'offers', 'rooms', 'openings', 'offer_items', 'ai_requests'] loop
    execute format('create policy %1$s_select on public.%1$s for select to authenticated using (app_private.is_member(company_id))', t);
    execute format('create policy %1$s_insert on public.%1$s for insert to authenticated with check (app_private.is_member(company_id))', t);
    execute format('create policy %1$s_update on public.%1$s for update to authenticated using (app_private.is_member(company_id)) with check (app_private.is_member(company_id))', t);
    execute format('create policy %1$s_delete on public.%1$s for delete to authenticated using (app_private.is_member(company_id))', t);
  end loop;
end;
$$;

-- Angebotsnummer und Status „approved“ nicht direkt setzbar
revoke update on public.offers from authenticated;
grant update (customer_id, status, title, description, valid_until, discount_percent, source_request_id)
  on public.offers to authenticated;
revoke insert on public.offers from authenticated;
grant insert (id, company_id, customer_id, title, description, valid_until, discount_percent, source_request_id, created_by)
  on public.offers to authenticated;

-- KI-Anfragen: Nutzer dürfen Ergebnisse nicht nachträglich umschreiben
revoke update on public.ai_requests from authenticated;
grant update (offer_id) on public.ai_requests to authenticated;

-- Versionen: nur lesen; Anlage über approve_offer(), PDF über set_version_pdf()
create policy versions_select on public.offer_versions for select to authenticated
  using (app_private.is_member(company_id));
revoke insert, update, delete on public.offer_versions from authenticated;

create policy pilot_signups_insert on public.pilot_signups for insert to anon, authenticated
  with check (true);
revoke select, update, delete on public.pilot_signups from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storage: private Buckets, Pfad beginnt mit company_id
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('logos', 'logos', false, 2097152, array['image/png', 'image/jpeg']),
  ('offer-pdfs', 'offer-pdfs', false, 10485760, array['application/pdf'])
on conflict (id) do nothing;

create policy logos_select on storage.objects for select to authenticated
  using (bucket_id = 'logos' and app_private.is_member(app_private.try_uuid((storage.foldername(name))[1])));
create policy logos_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and app_private.is_member(app_private.try_uuid((storage.foldername(name))[1])));
create policy logos_update on storage.objects for update to authenticated
  using (bucket_id = 'logos' and app_private.is_member(app_private.try_uuid((storage.foldername(name))[1])))
  with check (bucket_id = 'logos' and app_private.is_member(app_private.try_uuid((storage.foldername(name))[1])));
create policy logos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'logos' and app_private.is_member(app_private.try_uuid((storage.foldername(name))[1])));

-- PDFs: lesen und einmalig anlegen; kein Überschreiben, kein Löschen durch Nutzer
create policy pdfs_select on storage.objects for select to authenticated
  using (bucket_id = 'offer-pdfs' and app_private.is_member(app_private.try_uuid((storage.foldername(name))[1])));
create policy pdfs_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'offer-pdfs' and app_private.is_member(app_private.try_uuid((storage.foldername(name))[1])));
