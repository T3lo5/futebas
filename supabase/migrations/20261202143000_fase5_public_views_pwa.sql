-- Fase 5: views públicas autorizadas (somente dados esportivos)
-- Sem dados financeiros, sem notas técnicas/observações privadas.

create or replace view public.public_next_round
with (security_invoker = false)
as
select
  r.id,
  r.round_date,
  r.status
from public.rounds r
where r.round_date >= current_date
  and r.status in ('draft', 'attendance_closed', 'draw_confirmed')
order by r.round_date asc, r.created_at asc
limit 1;

create or replace view public.public_teams
with (security_invoker = false)
as
select
  t.id,
  t.round_id,
  t.name,
  null::text as color,
  t.team_index as team_order
from public.teams t
join public.rounds r on r.id = t.round_id
where r.status in ('draw_confirmed', 'completed');

create or replace view public.public_players
with (security_invoker = false)
as
select
  p.id,
  coalesce(nullif(trim(p.nickname), ''), p.name) as display_name,
  p.primary_position,
  p.is_goalkeeper
from public.players p
where p.is_active = true
order by p.name asc;

create or replace view public.public_scorers
with (security_invoker = false)
as
select
  g.player_id,
  coalesce(nullif(trim(p.nickname), ''), p.name) as display_name,
  count(*)::int as goals
from public.goals g
join public.players p on p.id = g.player_id
where g.goal_type in ('regular', 'penalty')
group by g.player_id, p.name, p.nickname
order by goals desc, display_name asc;

create or replace view public.public_round_attendance
with (security_invoker = false)
as
select
  a.round_id,
  count(*) filter (where a.status = 'confirmed')::int as confirmed_count
from public.attendance a
group by a.round_id;

create or replace view public.public_round_assignments
with (security_invoker = false)
as
select
  d.round_id,
  a.player_id,
  a.team_index,
  a.is_reserve
from public.round_draw_assignments a
join public.round_draws d on d.id = a.draw_id
where d.is_official = true;

grant select on public.public_next_round to anon, authenticated;
grant select on public.public_teams to anon, authenticated;
grant select on public.public_players to anon, authenticated;
grant select on public.public_scorers to anon, authenticated;
grant select on public.public_round_attendance to anon, authenticated;
grant select on public.public_round_assignments to anon, authenticated;
