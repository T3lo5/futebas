-- Fase 1: autenticação administrativa e cadastro de jogadores
-- Decisões: D8 bootstrap admin via seed local; D9 email+senha; D10 posições fixas + is_goalkeeper ortogonal.

create extension if not exists pgcrypto;

-- Enums / domínio
do $$ begin
  create type public.player_position as enum ('goleiro', 'zagueiro', 'lateral', 'meia', 'atacante');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.app_role as enum ('admin');
exception when duplicate_object then null;
end $$;

-- Helpers
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Perfis administrativos (fonte de autorização no banco)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'admin',
  display_name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_display_name_length check (char_length(trim(display_name)) between 2 and 120)
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and p.is_active = true
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- Jogadores
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  nickname text,
  primary_position public.player_position not null,
  skill_rating integer not null,
  is_goalkeeper boolean not null default false,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint players_name_length check (char_length(trim(name)) between 2 and 120),
  constraint players_nickname_length check (nickname is null or char_length(trim(nickname)) between 1 and 60),
  constraint players_skill_rating_range check (skill_rating between 1 and 5),
  constraint players_notes_length check (notes is null or char_length(notes) <= 500)
);

create index if not exists players_is_active_idx on public.players (is_active);
create index if not exists players_primary_position_idx on public.players (primary_position);
create index if not exists players_name_idx on public.players (name);

create trigger players_set_updated_at
before update on public.players
for each row execute function public.set_updated_at();

-- Posições secundárias
create table if not exists public.player_secondary_positions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  position public.player_position not null,
  created_at timestamptz not null default now(),
  constraint player_secondary_positions_unique unique (player_id, position)
);

create index if not exists player_secondary_positions_player_id_idx
  on public.player_secondary_positions (player_id);

-- Impede posição secundária igual à principal
create or replace function public.validate_secondary_position()
returns trigger
language plpgsql
as $$
declare
  main_position public.player_position;
begin
  select p.primary_position into main_position
  from public.players p
  where p.id = new.player_id;

  if main_position is null then
    raise exception 'Jogador não encontrado';
  end if;

  if new.position = main_position then
    raise exception 'Posição secundária não pode ser igual à posição principal';
  end if;

  return new;
end;
$$;

create trigger player_secondary_positions_validate
before insert or update on public.player_secondary_positions
for each row execute function public.validate_secondary_position();

-- Ao trocar posição principal, remove secundária conflitante
create or replace function public.cleanup_secondary_on_primary_change()
returns trigger
language plpgsql
as $$
begin
  if new.primary_position is distinct from old.primary_position then
    delete from public.player_secondary_positions
    where player_id = new.id and position = new.primary_position;
  end if;
  return new;
end;
$$;

create trigger players_cleanup_secondary_on_primary_change
after update of primary_position on public.players
for each row execute function public.cleanup_secondary_on_primary_change();

-- RLS
alter table public.profiles enable row level security;
alter table public.players enable row level security;
alter table public.player_secondary_positions enable row level security;

-- profiles: admin autenticado e ativo pode ler seu próprio perfil; admins podem ler perfis admin
create policy "profiles_select_own_admin"
on public.profiles
for select
to authenticated
using (id = auth.uid() and public.is_admin());

-- players: somente admins
create policy "players_select_admin"
on public.players
for select
to authenticated
using (public.is_admin());

create policy "players_insert_admin"
on public.players
for insert
to authenticated
with check (public.is_admin());

create policy "players_update_admin"
on public.players
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- Sem policy de delete para players: exclusão física não permitida pelo app comum.

-- player_secondary_positions: somente admins
create policy "player_secondary_positions_select_admin"
on public.player_secondary_positions
for select
to authenticated
using (public.is_admin());

create policy "player_secondary_positions_insert_admin"
on public.player_secondary_positions
for insert
to authenticated
with check (public.is_admin());

create policy "player_secondary_positions_update_admin"
on public.player_secondary_positions
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "player_secondary_positions_delete_admin"
on public.player_secondary_positions
for delete
to authenticated
using (public.is_admin());

-- Grants (RLS ainda aplica)
grant usage on schema public to authenticated;
grant select on public.profiles to authenticated;
grant select, insert, update on public.players to authenticated;
grant select, insert, update, delete on public.player_secondary_positions to authenticated;
