-- Rodadas: configuração flexível de equipes (nome + tamanho alvo por equipe).
-- Substitui o modelo fixo team_count/players_per_team como fonte de verdade.
-- Mantém colunas antigas para compatibilidade de leitura/escrita durante transição.

alter table public.rounds
  add column if not exists team_configs jsonb not null default '[]'::jsonb;

-- Backfill: gera configs a partir de team_count/players_per_team existentes.
update public.rounds
set team_configs = (
  select jsonb_agg(
    jsonb_build_object(
      'name', 'Time ' || gs::text,
      'targetSize', players_per_team
    )
    order by gs
  )
  from generate_series(1, greatest(team_count, 2)) as gs
)
where team_configs = '[]'::jsonb or jsonb_typeof(team_configs) <> 'array' or jsonb_array_length(team_configs) = 0;

comment on column public.rounds.team_configs is
  'Array de {name: string, targetSize: number}. Fonte de verdade para equipes da rodada.';
