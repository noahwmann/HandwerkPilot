-- Speichert einen Angebotsentwurf atomar. Läuft mit den Rechten des Nutzers
-- (security invoker), RLS greift für jede Anweisung. Bestätigungen können hier
-- nur erhalten oder verworfen, nie neu gesetzt werden – dafür gibt es eigene
-- Aktionen in der Anwendung.

create or replace function public.save_offer_draft(
  p_offer_id uuid,
  p_expected_updated_at timestamptz,
  p_payload jsonb
)
returns timestamptz
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_offer public.offers%rowtype;
  v_header jsonb := p_payload -> 'header';
  v_room jsonb;
  v_opening jsonb;
  v_item jsonb;
  v_room_ids uuid[];
  v_item_ids uuid[];
  v_count integer;
  v_updated timestamptz;
begin
  select * into v_offer from public.offers where id = p_offer_id for update;
  if not found then
    raise exception 'Angebot nicht gefunden';
  end if;
  if v_offer.status <> 'draft' then
    raise exception 'Angebot ist nicht im Entwurf';
  end if;
  if v_offer.updated_at <> p_expected_updated_at then
    raise exception 'KONFLIKT: Angebot wurde inzwischen an anderer Stelle geändert. Bitte neu laden.';
  end if;

  update public.offers set
    customer_id = nullif(v_header ->> 'customer_id', '')::uuid,
    title = v_header ->> 'title',
    description = nullif(v_header ->> 'description', ''),
    valid_until = nullif(v_header ->> 'valid_until', '')::date,
    discount_percent = coalesce(nullif(v_header ->> 'discount_percent', '')::numeric, 0)
  where id = p_offer_id;

  select coalesce(array_agg((r ->> 'id')::uuid), '{}') into v_room_ids from jsonb_array_elements(p_payload -> 'rooms') r;
  select coalesce(array_agg((i ->> 'id')::uuid), '{}') into v_item_ids from jsonb_array_elements(p_payload -> 'items') i;

  delete from public.offer_items where offer_id = p_offer_id and not (id = any (v_item_ids));
  delete from public.rooms where offer_id = p_offer_id and not (id = any (v_room_ids));

  for v_room in select * from jsonb_array_elements(p_payload -> 'rooms') loop
    insert into public.rooms as r (
      id, offer_id, name, position,
      length, length_source, width, width_source, height, height_source
    ) values (
      (v_room ->> 'id')::uuid, p_offer_id, v_room ->> 'name', (v_room ->> 'position')::int,
      (v_room ->> 'length')::numeric, v_room ->> 'length_source',
      (v_room ->> 'width')::numeric, v_room ->> 'width_source',
      (v_room ->> 'height')::numeric, v_room ->> 'height_source'
    )
    on conflict (id) do update set
      name = excluded.name,
      position = excluded.position,
      length = excluded.length,
      length_source = excluded.length_source,
      length_estimate_confirmed = r.length_estimate_confirmed and coalesce((v_room ->> 'keep_length_confirmation')::boolean, false),
      width = excluded.width,
      width_source = excluded.width_source,
      width_estimate_confirmed = r.width_estimate_confirmed and coalesce((v_room ->> 'keep_width_confirmation')::boolean, false),
      height = excluded.height,
      height_source = excluded.height_source,
      height_estimate_confirmed = r.height_estimate_confirmed and coalesce((v_room ->> 'keep_height_confirmation')::boolean, false)
    where r.offer_id = p_offer_id;
    get diagnostics v_count = row_count;
    if v_count = 0 then
      raise exception 'Raum gehört nicht zu diesem Angebot';
    end if;

    if v_room -> 'openings' is not null and jsonb_typeof(v_room -> 'openings') = 'array' then
      delete from public.openings where room_id = (v_room ->> 'id')::uuid;
      for v_opening in select * from jsonb_array_elements(v_room -> 'openings') loop
        insert into public.openings (room_id, kind, width, height, count)
        values ((v_room ->> 'id')::uuid, v_opening ->> 'kind', (v_opening ->> 'width')::numeric,
                (v_opening ->> 'height')::numeric, (v_opening ->> 'count')::int);
      end loop;
    end if;
  end loop;

  for v_item in select * from jsonb_array_elements(p_payload -> 'items') loop
    insert into public.offer_items as i (
      id, offer_id, service_id, room_id, area_kind, description, quantity, unit,
      unit_price_cents, tax_rate, quantity_source, quantity_reason, calculation_trace, position
    ) values (
      (v_item ->> 'id')::uuid, p_offer_id, nullif(v_item ->> 'service_id', '')::uuid,
      nullif(v_item ->> 'room_id', '')::uuid, nullif(v_item ->> 'area_kind', ''),
      v_item ->> 'description', (v_item ->> 'quantity')::numeric, v_item ->> 'unit',
      (v_item ->> 'unit_price_cents')::int, (v_item ->> 'tax_rate')::numeric,
      v_item ->> 'quantity_source', nullif(v_item ->> 'quantity_reason', ''),
      v_item ->> 'calculation_trace', (v_item ->> 'position')::int
    )
    on conflict (id) do update set
      service_id = excluded.service_id,
      room_id = excluded.room_id,
      area_kind = excluded.area_kind,
      description = excluded.description,
      quantity = excluded.quantity,
      unit = excluded.unit,
      unit_price_cents = excluded.unit_price_cents,
      tax_rate = excluded.tax_rate,
      quantity_source = excluded.quantity_source,
      quantity_reason = excluded.quantity_reason,
      calculation_trace = excluded.calculation_trace,
      position = excluded.position,
      confirmed_at = case when coalesce((v_item ->> 'keep_confirmation')::boolean, false) then i.confirmed_at else null end
    where i.offer_id = p_offer_id;
    get diagnostics v_count = row_count;
    if v_count = 0 then
      raise exception 'Position gehört nicht zu diesem Angebot';
    end if;
  end loop;

  select updated_at into v_updated from public.offers where id = p_offer_id;
  return v_updated;
end;
$$;

revoke execute on function public.save_offer_draft(uuid, timestamptz, jsonb) from public, anon;
grant execute on function public.save_offer_draft(uuid, timestamptz, jsonb) to authenticated;
