-- Seed local de desenvolvimento (NÃO usar em produção).
-- Cria 2 administradores para ambiente local Supabase.
-- Credenciais dev:
--   admin1@futebas.dev / Futebas123!
--   admin2@futebas.dev / Futebas123!

create extension if not exists pgcrypto;

-- Admin 1
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token
)
select
  '00000000-0000-0000-0000-000000000000',
  '11111111-1111-1111-1111-111111111111',
  'authenticated',
  'authenticated',
  'admin1@futebas.dev',
  crypt('Futebas123!', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"display_name":"Admin 1"}'::jsonb,
  now(),
  now(),
  '',
  '',
  '',
  ''
where not exists (select 1 from auth.users where email = 'admin1@futebas.dev');

insert into auth.identities (
  id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select
  '11111111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  '11111111-1111-1111-1111-111111111111',
  jsonb_build_object('sub', '11111111-1111-1111-1111-111111111111', 'email', 'admin1@futebas.dev', 'email_verified', true),
  'email',
  now(),
  now(),
  now()
where not exists (select 1 from auth.identities where provider = 'email' and provider_id = '11111111-1111-1111-1111-111111111111');

insert into public.profiles (id, role, display_name, is_active)
values ('11111111-1111-1111-1111-111111111111', 'admin', 'Admin 1', true)
on conflict (id) do update set display_name = excluded.display_name, role = excluded.role, is_active = excluded.is_active;

-- Admin 2
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change,
  email_change_token_new, recovery_token
)
select
  '00000000-0000-0000-0000-000000000000',
  '22222222-2222-2222-2222-222222222222',
  'authenticated',
  'authenticated',
  'admin2@futebas.dev',
  crypt('Futebas123!', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"display_name":"Admin 2"}'::jsonb,
  now(),
  now(),
  '',
  '',
  '',
  ''
where not exists (select 1 from auth.users where email = 'admin2@futebas.dev');

insert into auth.identities (
  id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select
  '22222222-2222-2222-2222-222222222222',
  '22222222-2222-2222-2222-222222222222',
  '22222222-2222-2222-2222-222222222222',
  jsonb_build_object('sub', '22222222-2222-2222-2222-222222222222', 'email', 'admin2@futebas.dev', 'email_verified', true),
  'email',
  now(),
  now(),
  now()
where not exists (select 1 from auth.identities where provider = 'email' and provider_id = '22222222-2222-2222-2222-222222222222');

insert into public.profiles (id, role, display_name, is_active)
values ('22222222-2222-2222-2222-222222222222', 'admin', 'Admin 2', true)
on conflict (id) do update set display_name = excluded.display_name, role = excluded.role, is_active = excluded.is_active;

