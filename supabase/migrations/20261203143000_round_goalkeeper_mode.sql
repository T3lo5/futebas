-- Rodadas: modo de goleiro quando faltam goleiros.
-- auto_line: alguém da linha vai pro gol nos times sem goleiro.
-- rotate: goleiros revezam entre os times.

alter table public.rounds
  add column if not exists goalkeeper_mode text not null default 'auto_line';

do $$ begin
  alter table public.rounds
    add constraint rounds_goalkeeper_mode_check
    check (goalkeeper_mode in ('auto_line', 'rotate'));
exception when duplicate_object then null;
end $$;

comment on column public.rounds.goalkeeper_mode is
  'auto_line = jogador de linha assume gol quando faltam goleiros; rotate = goleiros revezam entre times.';
