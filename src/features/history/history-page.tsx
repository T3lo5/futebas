import { useMemo } from "react";
import { Link } from "react-router";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/page-state";
import { computeMatchScore } from "@/domain/matches/score";
import { MATCH_STATUS_LABELS, type Goal, type GoalType } from "@/domain/matches/types";
import { useStatsData } from "@/features/statistics/use-stats";
import type { StatsData } from "@/features/statistics/api";

export function HistoryPage() {
  const { data, isLoading, isError, error, refetch } = useStatsData();

  const rounds = useMemo(() => {
    const src = data?.rounds ?? [];
    return [...src].sort((a, b) => b.round_date.localeCompare(a.round_date));
  }, [data]);

  const matchesByRound = useMemo(() => {
    const map = new Map<string, StatsData["matches"]>();
    for (const m of data?.matches ?? []) {
      const arr = map.get(m.round_id) ?? [];
      arr.push(m);
      map.set(m.round_id, arr);
    }
    return map;
  }, [data]);

  const matchTeamsByMatch = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const mt of data?.matchTeams ?? []) {
      const arr = map.get(mt.match_id) ?? [];
      arr.push(mt.team_id);
      map.set(mt.match_id, arr);
    }
    return map;
  }, [data]);

  const goalsByMatch = useMemo(() => {
    const map = new Map<string, Goal[]>();
    for (const g of data?.goals ?? []) {
      const arr = map.get(g.match_id) ?? [];
      arr.push({
        id: g.id,
        matchId: g.match_id,
        teamId: g.team_id,
        playerId: g.player_id,
        roundId: g.round_id,
        goalType: g.goal_type as GoalType,
        minute: g.minute,
        createdAt: g.created_at,
      });
      map.set(g.match_id, arr);
    }
    return map;
  }, [data]);

  const teamsById = useMemo(() => new Map((data?.teams ?? []).map((t) => [t.id, t])), [data]);

  if (isLoading) return <LoadingState description="Carregando histórico..." />;
  if (isError) {
    return (
      <ErrorState
        title="Erro ao carregar histórico"
        description={error instanceof Error ? error.message : "Tente novamente."}
        action={
          <button
            type="button"
            className="rounded-lg border px-4 py-2 text-sm"
            onClick={() => void refetch()}
          >
            Tentar novamente
          </button>
        }
      />
    );
  }

  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Histórico</h1>
        <p className="text-sm text-muted">Rodadas e partidas em ordem cronológica.</p>
      </header>

      {rounds.length === 0 ? (
        <EmptyState title="Sem rodadas" description="Crie rodadas para começar o histórico." />
      ) : null}

      <div className="space-y-3">
        {rounds.map((r) => {
          const ms = (matchesByRound.get(r.id) ?? [])
            .slice()
            .sort((a, b) => a.created_at.localeCompare(b.created_at));
          return (
            <article key={r.id} className="rounded-xl border bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">
                    {new Date(r.round_date + "T00:00:00").toLocaleDateString("pt-BR")}
                  </p>
                  <p className="text-sm text-muted">
                    {r.status} · {ms.length} partida(s)
                  </p>
                </div>
                <Link
                  to={`/rodada/${r.id}`}
                  className="rounded-lg border px-3 py-2 text-sm hover:bg-background"
                >
                  Abrir
                </Link>
              </div>
              {ms.length > 0 ? (
                <div className="space-y-2">
                  {ms.map((m) => {
                    const teamIds = matchTeamsByMatch.get(m.id) ?? [];
                    const goals = goalsByMatch.get(m.id) ?? [];
                    const score = computeMatchScore(teamIds, goals);
                    return (
                      <div key={m.id} className="rounded-lg border px-3 py-2 text-sm">
                        <span className="text-muted mr-2">
                          {MATCH_STATUS_LABELS[m.status as keyof typeof MATCH_STATUS_LABELS] ??
                            m.status}
                          :
                        </span>
                        {teamIds.map((tid, i) => (
                          <span key={tid}>
                            {i > 0 ? <span className="text-muted mx-1">x</span> : null}
                            {teamsById.get(tid)?.name ?? "Equipe"}{" "}
                            <span className="font-semibold">{score[tid] ?? 0}</span>
                          </span>
                        ))}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted">Sem partidas registradas.</p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
