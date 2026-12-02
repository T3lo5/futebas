import { useMemo, useState } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/page-state";
import { computePlayerStats, topScorers, type RawStats } from "@/domain/statistics/compute";
import { usePlayers } from "@/features/players/use-players";
import { useStatsData } from "./use-stats";

type Period = "all" | "30d" | "90d" | "365d";

const PERIOD_LABELS: Record<Period, string> = {
  all: "Geral",
  "30d": "Últimos 30 dias",
  "90d": "Últimos 90 dias",
  "365d": "Últimos 365 dias",
};

function filterByPeriod(data: RawStats, period: Period): RawStats {
  if (period === "all") return data;
  const days = period === "30d" ? 30 : period === "90d" ? 90 : 365;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffStr = cutoff.toISOString().slice(0, 10);
  const roundIds = new Set(data.rounds.filter((r) => r.round_date >= cutoffStr).map((r) => r.id));
  const matchIds = new Set(data.matches.filter((m) => roundIds.has(m.round_id)).map((m) => m.id));
  return {
    rounds: data.rounds.filter((r) => roundIds.has(r.id)),
    matches: data.matches.filter((m) => roundIds.has(m.round_id)),
    matchTeams: data.matchTeams.filter((mt) => matchIds.has(mt.match_id)),
    goals: data.goals.filter((g) => matchIds.has(g.match_id)),
    teamPlayers: data.teamPlayers.filter((tp) => roundIds.has(tp.round_id)),
    attendance: data.attendance.filter((a) => roundIds.has(a.round_id)),
    teams: data.teams.filter((t) => roundIds.has(t.round_id)),
  };
}

export function StatisticsPage() {
  const { data: raw, isLoading, isError, error, refetch } = useStatsData();
  const { data: players } = usePlayers();
  const [period, setPeriod] = useState<Period>("all");

  const playersById = useMemo(() => new Map((players ?? []).map((p) => [p.id, p])), [players]);

  const filtered = useMemo(() => {
    if (!raw) return null;
    const base: RawStats = {
      rounds: raw.rounds,
      matches: raw.matches,
      matchTeams: raw.matchTeams,
      goals: raw.goals,
      teamPlayers: raw.teamPlayers,
      attendance: raw.attendance,
      teams: raw.teams,
    };
    return filterByPeriod(base, period);
  }, [raw, period]);

  const computed = useMemo(() => {
    if (!filtered) return null;
    const stats = computePlayerStats(filtered);
    const scorers = topScorers(stats, 50);
    const attendanceRows = Array.from(stats.values())
      .filter((s) => s.attendanceTotal > 0)
      .sort(
        (a, b) =>
          b.attendanceConfirmed - a.attendanceConfirmed || b.attendanceTotal - a.attendanceTotal,
      );
    return { stats, scorers, attendanceRows };
  }, [filtered]);

  if (isLoading) return <LoadingState description="Carregando estatísticas..." />;
  if (isError) {
    return (
      <ErrorState
        title="Erro ao carregar estatísticas"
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
    <section className="space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight">Estatísticas</h1>
          <p className="text-sm text-muted">Artilharia, presença e desempenho.</p>
        </div>
        <select
          className="rounded-lg border bg-surface px-3 py-2 text-sm"
          value={period}
          onChange={(e) => setPeriod(e.target.value as Period)}
        >
          {(Object.keys(PERIOD_LABELS) as Period[]).map((p) => (
            <option key={p} value={p}>
              {PERIOD_LABELS[p]}
            </option>
          ))}
        </select>
      </header>

      <div className="rounded-xl border bg-surface p-4">
        <h2 className="text-lg font-semibold mb-3">Artilharia</h2>
        {!computed || computed.scorers.length === 0 ? (
          <EmptyState
            title="Sem gols no período"
            description="Registre gols nas partidas para ver a artilharia."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted">
                  <th className="py-2 pr-2">#</th>
                  <th className="py-2 pr-2">Jogador</th>
                  <th className="py-2 pr-2 text-right">Gols</th>
                  <th className="py-2 pr-2 text-right">Pên.</th>
                  <th className="py-2 pr-2 text-right">Jogos</th>
                  <th className="py-2 text-right">V/E/D</th>
                </tr>
              </thead>
              <tbody>
                {computed.scorers.map((s, i) => {
                  const p = playersById.get(s.playerId);
                  return (
                    <tr key={s.playerId} className="border-b last:border-0">
                      <td className="py-2 pr-2 text-muted">{i + 1}</td>
                      <td className="py-2 pr-2 font-medium">{p?.name ?? s.playerId.slice(0, 8)}</td>
                      <td className="py-2 pr-2 text-right font-semibold">{s.goals}</td>
                      <td className="py-2 pr-2 text-right text-muted">{s.penalties}</td>
                      <td className="py-2 pr-2 text-right text-muted">{s.matchesPlayed}</td>
                      <td className="py-2 text-right text-muted">
                        {s.wins}/{s.draws}/{s.losses}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="rounded-xl border bg-surface p-4">
        <h2 className="text-lg font-semibold mb-3">Presença</h2>
        {!computed || computed.attendanceRows.length === 0 ? (
          <EmptyState
            title="Sem presenças no período"
            description="Registre presenças nas rodadas."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-muted">
                  <th className="py-2 pr-2">Jogador</th>
                  <th className="py-2 pr-2 text-right">Confirmadas</th>
                  <th className="py-2 text-right">Registros</th>
                </tr>
              </thead>
              <tbody>
                {computed.attendanceRows.map((s) => {
                  const p = playersById.get(s.playerId);
                  return (
                    <tr key={s.playerId} className="border-b last:border-0">
                      <td className="py-2 pr-2 font-medium">{p?.name ?? s.playerId.slice(0, 8)}</td>
                      <td className="py-2 pr-2 text-right font-semibold">
                        {s.attendanceConfirmed}
                      </td>
                      <td className="py-2 text-right text-muted">{s.attendanceTotal}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
