-- Fase 3A: equipes materializadas, partidas e gols

do $$ begin
  create type public.match_status as enum ('scheduled', 'in_progress', 'finished', 'cancelled');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.goal_type as enum ('regular', 'own_goal', 'penalty');
exception when duplicate_object then null;
end $$;

-- Equipes materializadas a partir da formação oficial confirmada
create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds(id) on delete cascade,
  draw_id uuid not null references public.round_draws(id) on delete cascade,
  team_index integer not null,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint teams_round_team_index_unique unique (round_id, team_index),
  constraint teams_team_index_nonneg check (team_index >= 0),
  constraint teams_name_length check (char_length(name) between 1 and 60)
);

create index if not exists teams_round_id_idx on public.teams (round_id);
create index if not exists teams_draw_id_idx on public.teams (draw_id);

create trigger teams_set_updated_at
before update on public.teams
for each row execute function public.set_updated_at();

create table if not exists public.team_players (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  round_id uuid not null references public.rounds(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint team_players_team_player_unique unique (team_id, player_id),
  constraint team_players_round_player_unique unique (round_id, player_id)
);

create index if not exists team_players_team_id_idx on public.team_players (team_id);
create index if not exists team_players_round_id_idx on public.team_players (round_id);
create index if not exists team_players_player_id_idx on public.team_players (player_id);

-- Partidas
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds(id) on delete cascade,
  status public.match_status not null default 'scheduled',
  started_at timestamptz,
  ended_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint matches_notes_length check (notes is null or char_length(notes) <= 500),
  constraint matches_time_order check (ended_at is null or started_at is null or ended_at >= started_at)
);

create index if not exists matches_round_id_idx on public.matches (round_id);
create index if not exists matches_status_idx on public.matches (status);

create trigger matches_set_updated_at
before update on public.matches
for each row execute function public.set_updated_at();

create table if not exists public.match_teams (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete restrict,
  round_id uuid not null references public.rounds(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint match_teams_match_team_unique unique (match_id, team_id)
);

create index if not exists match_teams_match_id_idx on public.match_teams (match_id);
create index if not exists match_teams_team_id_idx on public.match_teams (team_id);
create index if not exists match_teams_round_id_idx on public.match_teams (round_id);

-- Gols
create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.matches(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete restrict,
  player_id uuid not null references public.players(id) on delete restrict,
  round_id uuid not null references public.rounds(id) on delete cascade,
  goal_type public.goal_type not null default 'regular',
  minute integer,
  created_at timestamptz not null default now(),
  constraint goals_minute_check check (minute is null or (minute >= 0 and minute <= 200))
);

create index if not exists goals_match_id_idx on public.goals (match_id);
create index if not exists goals_team_id_idx on public.goals (team_id);
create index if not exists goals_player_id_idx on public.goals (player_id);
create index if not exists goals_round_id_idx on public.goals (round_id);

-- Validação: time da partida pertence à mesma rodada da partida
create or replace function public.validate_match_team_round()
returns trigger
language plpgsql
as $$
declare
  match_round uuid;
  team_round uuid;
begin
  select m.round_id into match_round from public.matches m where m.id = new.match_id;
  select t.round_id into team_round from public.teams t where t.id = new.team_id;
  if match_round is null then raise exception 'Partida não encontrada'; end if;
  if team_round is null then raise exception 'Equipe não encontrada'; end if;
  if new.round_id is distinct from match_round then
    raise exception 'round_id inconsistente com a partida';
  end if;
  if team_round <> match_round then
    raise exception 'Equipe não pertence à rodada da partida';
  end if;
  return new;
end;
$$;

create trigger match_teams_validate_round
before insert or update on public.match_teams
for each row execute function public.validate_match_team_round();

-- Validação: gol deve ser de equipe participante e jogador da equipe na partida
create or replace function public.validate_goal()
returns trigger
language plpgsql
as $$
declare
  match_round uuid;
  team_round uuid;
  in_match boolean;
  in_team boolean;
begin
  select m.round_id into match_round from public.matches m where m.id = new.match_id;
  select t.round_id into team_round from public.teams t where t.id = new.team_id;
  if match_round is null then raise exception 'Partida não encontrada'; end if;
  if team_round is null then raise exception 'Equipe não encontrada'; end if;
  if new.round_id is distinct from match_round then
    raise exception 'round_id inconsistente com a partida';
  end if;
  if team_round <> match_round then
    raise exception 'Equipe não pertence à rodada da partida';
  end if;

  select exists (
    select 1 from public.match_teams mt
    where mt.match_id = new.match_id and mt.team_id = new.team_id
  ) into in_match;
  if not in_match then
    raise exception 'Equipe não participa desta partida';
  end if;

  select exists (
    select 1 from public.team_players tp
    where tp.team_id = new.team_id and tp.player_id = new.player_id
  ) into in_team;
  if not in_team then
    raise exception 'Jogador não pertence à equipe informada nesta rodada';
  end if;

  return new;
end;
$$;

create trigger goals_validate
before insert or update on public.goals
for each row execute function public.validate_goal();

-- RLS
alter table public.teams enable row level security;
alter table public.team_players enable row level security;
alter table public.matches enable row level security;
alter table public.match_teams enable row level security;
alter table public.goals enable row level security;

create policy "teams_select_admin" on public.teams for select to authenticated using (public.is_admin());
create policy "teams_insert_admin" on public.teams for insert to authenticated with check (public.is_admin());
create policy "teams_update_admin" on public.teams for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "teams_delete_admin" on public.teams for delete to authenticated using (public.is_admin());

create policy "team_players_select_admin" on public.team_players for select to authenticated using (public.is_admin());
create policy "team_players_insert_admin" on public.team_players for insert to authenticated with check (public.is_admin());
create policy "team_players_update_admin" on public.team_players for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "team_players_delete_admin" on public.team_players for delete to authenticated using (public.is_admin());

create policy "matches_select_admin" on public.matches for select to authenticated using (public.is_admin());
create policy "matches_insert_admin" on public.matches for insert to authenticated with check (public.is_admin());
create policy "matches_update_admin" on public.matches for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "matches_delete_admin" on public.matches for delete to authenticated using (public.is_admin());

create policy "match_teams_select_admin" on public.match_teams for select to authenticated using (public.is_admin());
create policy "match_teams_insert_admin" on public.match_teams for insert to authenticated with check (public.is_admin());
create policy "match_teams_update_admin" on public.match_teams for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "match_teams_delete_admin" on public.match_teams for delete to authenticated using (public.is_admin());

create policy "goals_select_admin" on public.goals for select to authenticated using (public.is_admin());
create policy "goals_insert_admin" on public.goals for insert to authenticated with check (public.is_admin());
create policy "goals_update_admin" on public.goals for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "goals_delete_admin" on public.goals for delete to authenticated using (public.is_admin());

grant select, insert, update, delete on public.teams to authenticated;
grant select, insert, update, delete on public.team_players to authenticated;
grant select, insert, update, delete on public.matches to authenticated;
grant select, insert, update, delete on public.match_teams to authenticated;
grant select, insert, update, delete on public.goals to authenticated;
