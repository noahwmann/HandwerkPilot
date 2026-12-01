-- DEMODATEN – nur für lokale Entwicklung. Keine echten Personen oder Betriebe.
-- Login: demo@example.test / demo-passwort-123
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token,
  email_change_token_new, email_change)
values ('00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111', 'authenticated',
  'authenticated', 'demo@example.test', crypt('demo-passwort-123', gen_salt('bf')), now(),
  '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', '');

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111',
  '{"sub":"11111111-1111-1111-1111-111111111111","email":"demo@example.test"}', 'email', now(), now(), now());

insert into public.companies (id, name, owner_name, street, postal_code, city, email)
values ('22222222-2222-2222-2222-222222222222', 'Malerbetrieb Demo (DEMODATEN)', 'Max Demo', 'Musterweg 1',
  '12345', 'Musterstadt', 'info@example.test');
insert into public.company_members (company_id, user_id, role)
values ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'owner');
insert into public.company_settings (company_id, opening_rule, payment_terms)
values ('22222222-2222-2222-2222-222222222222', 'all', 'Zahlbar innerhalb von 14 Tagen ohne Abzug. (Demo)');

insert into public.customers (company_id, name, street, postal_code, city, email)
values ('22222222-2222-2222-2222-222222222222', 'Erika Beispiel (DEMO)', 'Beispielstraße 5', '54321', 'Beispielhausen', 'erika@example.test');

insert into public.services (company_id, name, description, unit, net_price_cents, tax_rate, task_key) values
  ('22222222-2222-2222-2222-222222222222', 'Wandflächen streichen', 'Zweimal deckend, inkl. Material (Demopreis)', 'm2', 850, 19, 'wall_paint'),
  ('22222222-2222-2222-2222-222222222222', 'Deckenflächen streichen', 'Zweimal deckend, inkl. Material (Demopreis)', 'm2', 950, 19, 'ceiling_paint'),
  ('22222222-2222-2222-2222-222222222222', 'Grundierung', 'Tiefgrund (Demopreis)', 'm2', 250, 19, 'priming'),
  ('22222222-2222-2222-2222-222222222222', 'Risse spachteln', 'Demopreis', 'lfm', 600, 19, 'crack_filling'),
  ('22222222-2222-2222-2222-222222222222', 'Abdeckarbeiten', 'Demopreis', 'psch', 8000, 19, null);
