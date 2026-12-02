-- Fase 2A: rodadas e presença

do $$ begin
  create type public.round_status as enum ('draft', 'attendance_closed', 'draw_confirmed', 'completed');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.attendance_status as enum ('pending', 'confirmed', 'absent');
exception when duplicate_object then null;
end $$;

create table if not exists public.rounds (
  id uuid primary key default gen_random_uuid(),
  round_date date not null,
  status public.round_status not null default 'draft',
  team_count integer not null default 2,
  players_per_team integer not null default 7,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rounds_team_count_check check (team_count between 2 and 8),
  constraint rounds_players_per_team_check check (players_per_team between 1 and 11),
  constraint rounds_notes_length check (notes is null or char_length(notes) <= 500)
);

create trigger rounds_set_updated_at
before update on public.rounds
for each row execute function public.set_updated_at();

create table if not exists public.attendance (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.rounds(id) on delete cascade,
  player_id uuid not null references public.players(id) on delete restrict,
  status public.attendance_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint attendance_round_player_unique unique (round_id, player_id)
);

create index if not exists attendance_round_id_idx on public.attendance (round_id);
create index if not exists attendance_player_id_idx on public.attendance (player_id);
create index if not exists attendance_status_idx on public.attendance (status);

create trigger attendance_set_updated_at
before update on public.attendance
for each row execute function public.set_updated_at();

-- Somente jogadores ativos podem ter presença em rodada
create or replace function public.validate_attendance_player_active()
returns trigger
language plpgsql
as $$
declare
  player_active boolean;
begin
  select p.is_active into player_active
  from public.players p
  where p.id = new.player_id;

  if player_active is null then
    raise exception 'Jogador não encontrado';
  end if;

  if player_active is not true then
    raise exception 'Jogador inativo não pode ter presença em rodada';
  end if;

  return new;
end;
$$;

create trigger attendance_validate_player_active
before insert or update on public.attendance
for each row execute function public.validate_attendance_player_active();

alter table public.rounds enable row level security;
alter table public.attendance enable row level security;

create policy "rounds_select_admin" on public.rounds for select to authenticated using (public.is_admin());
create policy "rounds_insert_admin" on public.rounds for insert to authenticated with check (public.is_admin());
create policy "rounds_update_admin" on public.rounds for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "rounds_delete_admin" on public.rounds for delete to authenticated using (public.is_admin());

create policy "attendance_select_admin" on public.attendance for select to authenticated using (public.is_admin());
create policy "attendance_insert_admin" on public.attendance for insert to authenticated with check (public.is_admin());
create policy "attendance_update_admin" on public.attendance for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "attendance_delete_admin" on public.attendance for delete to authenticated using (public.is_admin());

grant select, insert, update, delete on public.rounds to authenticated;
grant select, insert, update, delete on public.attendance to authenticated;
