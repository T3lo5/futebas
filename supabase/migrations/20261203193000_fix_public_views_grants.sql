-- Fase 5 hardening: public views readable by anon/authenticated, no base-table grants.
-- Views stay security_invoker so underlying RLS/policies remain authoritative.

do $$
declare
  v text;
  views text[] := array[
    'public_next_round',
    'public_players',
    'public_scorers',
    'public_teams',
    'public_round_attendance',
    'public_round_assignments'
  ];
begin
  foreach v in array views loop
    execute format('grant select on table public.%I to anon, authenticated', v);
    -- Postgres 15+: ensure view respects querying user's privileges/RLS.
    execute format('alter view public.%I set (security_invoker = true)', v);
  end loop;
end $$;
