-- Modo de goleiro quando há menos goleiros que times.
-- line: alguém da linha assume o gol nos times sem goleiro.
-- rotation: goleiros revezam entre os times.

do $$ begin
  create type public.goalkeeper_mode as enum ('line', 'rotation');
exception when duplicate_object then null;
end $$;

alter table public.rounds
  add column if not exists goalkeeper_mode public.goalkeeper_mode not null default 'line';

comment on column public.rounds.goalkeeper_mode is
  'line = jogador de linha vai ao gol quando faltar goleiro; rotation = goleiros revezam entre times.';
