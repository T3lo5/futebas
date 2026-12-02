-- Fase 2C: versionamento e persistência de sorteios

create table if not exists public.round_draws (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds(id) on delete cascade,
  version integer not null,
  seed text not null,
  algorithm_version text not null,
  params jsonb not null default '{}'::jsonb,
  metrics jsonb not null default '{}'::jsonb,
  warnings jsonb not null default '[]'::jsonb,
  is_official boolean not null default false,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  constraint round_draws_round_version_unique unique (round_id, version),
  constraint round_draws_version_positive check (version > 0)
);

create unique index if not exists round_draws_one_official_idx
  on public.round_draws (round_id)
  where is_official = true;

create index if not exists round_draws_round_id_idx on public.round_draws (round_id);

create table if not exists public.round_draw_assignments (
  id uuid primary key default gen_random_uuid(),
  draw_id uuid not null references public.round_draws(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete restrict,
  team_index integer not null,
  is_reserve boolean not null default false,
  created_at timestamptz not null default now(),
  constraint round_draw_assignments_unique_player unique (draw_id, player_id),
  constraint round_draw_assignments_reserve_team_idx check (
    (is_reserve = true and team_index = -1) or (is_reserve = false and team_index >= 0)
  )
);

create index if not exists round_draw_assignments_draw_id_idx on public.round_draw_assignments (draw_id);
create index if not exists round_draw_assignments_player_id_idx on public.round_draw_assignments (player_id);

alter table public.round_draws enable row level security;
alter table public.round_draw_assignments enable row level security;

create policy "round_draws_select_admin" on public.round_draws for select to authenticated using (public.is_admin());
create policy "round_draws_insert_admin" on public.round_draws for insert to authenticated with check (public.is_admin());
create policy "round_draws_update_admin" on public.round_draws for update to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "round_draw_assignments_select_admin" on public.round_draw_assignments for select to authenticated using (public.is_admin());
create policy "round_draw_assignments_insert_admin" on public.round_draw_assignments for insert to authenticated with check (public.is_admin());
create policy "round_draw_assignments_update_admin" on public.round_draw_assignments for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "round_draw_assignments_delete_admin" on public.round_draw_assignments for delete to authenticated using (public.is_admin());

grant select, insert, update on public.round_draws to authenticated;
grant select, insert, update, delete on public.round_draw_assignments to authenticated;
