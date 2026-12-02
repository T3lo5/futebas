import { useMemo, useState } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/page-state";
import { computeMatchScore } from "@/domain/matches/score";
import { computeTeamStandings } from "@/domain/matches/standings";
import { roundRobinTotalMatches } from "@/domain/matches/round-robin";
import {
  GOAL_TYPE_LABELS,
  GOAL_TYPES,
  MATCH_STATUS_LABELS,
  type GoalType,
  type MatchStatus,
  type MatchWithDetails,
} from "@/domain/matches/types";
import type { Player } from "@/domain/players/types";
import type { RoundStatus } from "@/domain/rounds/types";
import { cn } from "@/lib/utils/cn";
import {
  useAddGoal,
  useCreateMatch,
  useCreateRoundRobinMatches,
  useDeleteGoal,
  useDeleteMatch,
  useMatches,
  useTeamPlayers,
  useTeams,
  useUpdateMatchStatus,
} from "./use-matches";

type Props = {
  roundId: string;
  roundStatus: RoundStatus;
  canEdit: boolean;
  players: Player[];
};

type GoalDraft = { teamId: string; playerId: string; goalType: GoalType; minute: string };

export function MatchesPanel({ roundId, roundStatus: _roundStatus, canEdit, players }: Props) {
  const { data: teams, isLoading: tLoading, isError: tError, error: tErr, refetch: refetchTeams } = useTeams(roundId);
  const { data: teamPlayers, isLoading: tpLoading, isError: tpError, error: tpErr, refetch: refetchTp } = useTeamPlayers(roundId);
  const { data: matches, isLoading, isError, error, refetch } = useMatches(roundId);

  const createMatch = useCreateMatch(roundId);
  const createRR = useCreateRoundRobinMatches(roundId);
  const updateStatus = useUpdateMatchStatus(roundId);
  const deleteMatch = useDeleteMatch(roundId);
  const addGoal = useAddGoal(roundId);
  const deleteGoal = useDeleteGoal(roundId);

  const [createOpen, setCreateOpen] = useState(false);
  const [homeTeamId, setHomeTeamId] = useState("");
  const [awayTeamId, setAwayTeamId] = useState("");
  const [rrCycles, setRrCycles] = useState(1);
  const [goalDraft, setGoalDraft] = useState<Record<string, GoalDraft>>({});

  const teamsById = useMemo(() => new Map((teams ?? []).map((t) => [t.id, t])), [teams]);
  const playersById = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const playersByTeam = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const tp of teamPlayers ?? []) {
      const arr = m.get(tp.teamId) ?? [];
      arr.push(tp.playerId);
      m.set(tp.teamId, arr);
    }
    return m;
  }, [teamPlayers]);

  const teamIds = useMemo(() => (teams ?? []).map((t) => t.id), [teams]);
  const standings = useMemo(() => computeTeamStandings(matches ?? [], teamIds), [matches, teamIds]);
  const finishedCount = (matches ?? []).filter((m) => m.status === "finished").length;
  const schedulable = (matches ?? []).filter((m) => m.status === "scheduled" || m.status === "in_progress").length;
  const teamCount = (teams ?? []).length;
  const rrTotal = roundRobinTotalMatches(teamCount, rrCycles);
  const allFinished = (matches ?? []).length > 0 && finishedCount === (matches ?? []).length && schedulable === 0;
  const top = standings[0];
  const second = standings[1];
  const champion = allFinished && top && (!second || top.points > second.points || top.goalDiff > second.goalDiff || top.goalsFor > second.goalsFor) ? top : null;

  const busy = tLoading || tpLoading || isLoading;
  const anyError = tError || tpError || isError;
  const anyErr = tErr ?? tpErr ?? error;

  const onCreateMatch = async () => {
    if (!homeTeamId || !awayTeamId || homeTeamId === awayTeamId) return;
    await createMatch.mutateAsync({ teamIds: [homeTeamId, awayTeamId] });
    setHomeTeamId(""); setAwayTeamId(""); setCreateOpen(false);
  };

  const onGenerateRR = async () => {
    if (teamCount < 2) return;
    await createRR.mutateAsync({ teamIds: (teams ?? []).map((t) => t.id), cycles: rrCycles });
  };

  const getDraft = (matchId: string, match: MatchWithDetails): GoalDraft =>
    goalDraft[matchId] ?? { teamId: match.teamIds[0] ?? "", playerId: "", goalType: "regular", minute: "" };

  const onAddGoal = async (match: MatchWithDetails) => {
    const d = getDraft(match.id, match);
    if (!d.teamId || !d.playerId) return;
    const minute = d.minute.trim() === "" ? null : Number(d.minute);
    await addGoal.mutateAsync({ matchId: match.id, teamId: d.teamId, playerId: d.playerId, goalType: d.goalType, minute: Number.isFinite(minute) ? minute : null });
    setGoalDraft((prev) => ({ ...prev, [match.id]: { ...d, playerId: "", minute: "" } }));
  };

  if (busy) return <LoadingState label="Carregando partidas..." />;
  if (anyError) return <ErrorState message={anyErr instanceof Error ? anyErr.message : "Não foi possível carregar partidas."} onRetry={() => { void refetchTeams(); void refetchTp(); void refetch(); }} />;

  if ((teams ?? []).length === 0) {
    return <EmptyState title="Sem equipes nesta rodada" description="Confirme um sorteio oficial para materializar equipes e criar partidas." />;
  }

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Partidas & tabela</h2>
          <p className="text-sm text-muted">Vitória 3 · Empate 1 · Derrota 0. Tabela atualiza com gols/encerramento.</p>
        </div>
        {canEdit ? (
          <div className="flex flex-wrap items-center gap-2">
            <select className="rounded-lg border bg-background px-3 py-2 text-sm" value={rrCycles} onChange={(e) => setRrCycles(Number(e.target.value))}>
              {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}x todos contra todos</option>)}
            </select>
            <button type="button" className="rounded-lg border border-brand px-3 py-2 text-sm font-medium text-brand hover:bg-brand/5 disabled:opacity-60" disabled={createRR.isPending || teamCount < 2} onClick={() => void onGenerateRR()}>
              {createRR.isPending ? "Gerando..." : `Gerar ${rrTotal} partidas`}
            </button>
            <button type="button" className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white" onClick={() => setCreateOpen((v) => !v)}>
              {createOpen ? "Fechar" : "Partida avulsa"}
            </button>
          </div>
        ) : null}
      </header>

      {champion ? (
        <div className="rounded-2xl border border-brand/30 bg-brand/10 p-4">
          <p className="text-sm font-medium text-brand">Campeão da rodada</p>
          <p className="text-2xl font-bold">{teamsById.get(champion.teamId)?.name ?? champion.teamId.slice(0, 8)}</p>
          <p className="text-sm text-muted">{champion.points} pts · {champion.wins}V {champion.draws}E {champion.losses}D · saldo {champion.goalDiff > 0 ? "+" : ""}{champion.goalDiff}</p>
        </div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border bg-surface">
        <table className="min-w-full text-sm">
          <thead className="bg-background/60 text-left text-muted">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Time</th>
              <th className="px-4 py-3 text-center">J</th>
              <th className="px-4 py-3 text-center">V</th>
              <th className="px-4 py-3 text-center">E</th>
              <th className="px-4 py-3 text-center">D</th>
              <th className="px-4 py-3 text-center">GP</th>
              <th className="px-4 py-3 text-center">GC</th>
              <th className="px-4 py-3 text-center">SG</th>
              <th className="px-4 py-3 text-center font-semibold text-foreground">Pts</th>
            </tr>
          </thead>
          <tbody>
            {standings.map((s, i) => (
              <tr key={s.teamId} className={cn("border-t", champion?.teamId === s.teamId && "bg-brand/5")}>
                <td className="px-4 py-3 text-muted">{i + 1}</td>
                <td className="px-4 py-3 font-medium">{i === 0 && allFinished ? "🏆 " : ""}{teamsById.get(s.teamId)?.name ?? s.teamId.slice(0, 8)}</td>
                <td className="px-4 py-3 text-center">{s.played}</td>
                <td className="px-4 py-3 text-center">{s.wins}</td>
                <td className="px-4 py-3 text-center">{s.draws}</td>
                <td className="px-4 py-3 text-center">{s.losses}</td>
                <td className="px-4 py-3 text-center">{s.goalsFor}</td>
                <td className="px-4 py-3 text-center">{s.goalsAgainst}</td>
                <td className="px-4 py-3 text-center">{s.goalDiff > 0 ? `+${s.goalDiff}` : s.goalDiff}</td>
                <td className="px-4 py-3 text-center font-bold">{s.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {createOpen && canEdit ? (
        <div className="rounded-2xl border bg-surface p-4 space-y-3">
          <p className="text-sm font-medium">Nova partida avulsa</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <select className="rounded-lg border bg-background px-3 py-2 text-sm" value={homeTeamId} onChange={(e) => setHomeTeamId(e.target.value)}>
              <option value="">Time A</option>
              {(teams ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <select className="rounded-lg border bg-background px-3 py-2 text-sm" value={awayTeamId} onChange={(e) => setAwayTeamId(e.target.value)}>
              <option value="">Time B</option>
              {(teams ?? []).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <button type="button" className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white disabled:opacity-60" disabled={createMatch.isPending || !homeTeamId || !awayTeamId || homeTeamId === awayTeamId} onClick={() => void onCreateMatch()}>
              {createMatch.isPending ? "Criando..." : "Criar partida"}
            </button>
          </div>
        </div>
      ) : null}

      {(matches ?? []).length === 0 ? (
        <EmptyState title="Nenhuma partida gerada" description="Gere o todos-contra-todos ou crie partidas avulsas." />
      ) : null}

      {(matches ?? []).map((match) => {
        const score = computeMatchScore(match.teamIds, match.goals);
        const draft = getDraft(match.id, match);
        const teamPlayersForDraft = playersByTeam.get(draft.teamId) ?? [];
        const isFinished = match.status === "finished" || match.status === "cancelled";
        return (
          <article key={match.id} className="rounded-2xl border bg-surface p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-muted">{MATCH_STATUS_LABELS[match.status]}</p>
                <p className="text-lg font-semibold">
                  {match.teamIds.map((tid, i) => (
                    <span key={tid}>
                      {i > 0 ? <span className="text-muted"> × </span> : null}
                      {teamsById.get(tid)?.name ?? "Equipe"}{" "}
                      <span className="text-brand">{score[tid] ?? 0}</span>
                    </span>
                  ))}
                </p>
              </div>
              {canEdit ? (
                <div className="flex flex-wrap gap-2">
                  {(["scheduled", "in_progress", "finished", "cancelled"] as MatchStatus[]).map((st) => (
                    <button key={st} type="button" disabled={updateStatus.isPending || match.status === st} onClick={() => void updateStatus.mutateAsync({ matchId: match.id, status: st })} className={cn("rounded-lg border px-3 py-1.5 text-xs font-medium disabled:opacity-50", match.status === st ? "border-brand bg-brand/10 text-brand" : "text-muted hover:text-foreground")}>
                      {MATCH_STATUS_LABELS[st]}
                    </button>
                  ))}
                  <button type="button" className="rounded-lg border px-3 py-1.5 text-xs text-danger" onClick={() => void deleteMatch.mutateAsync(match.id)}>Excluir</button>
                </div>
              ) : null}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Gols</p>
              {match.goals.length === 0 ? <p className="text-sm text-muted">Nenhum gol registrado.</p> : null}
              {match.goals.map((g) => {
                const p = playersById.get(g.playerId);
                const t = teamsById.get(g.teamId);
                return (
                  <div key={g.id} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
                    <span><span className="font-medium">{p?.name ?? "Jogador"}</span><span className="text-muted"> · {t?.name ?? "Equipe"} · {GOAL_TYPE_LABELS[g.goalType]}{g.minute != null ? ` · ${g.minute}'` : ""}</span></span>
                    {canEdit ? <button type="button" className="text-danger text-xs" onClick={() => void deleteGoal.mutateAsync(g.id)}>Remover</button> : null}
                  </div>
                );
              })}
            </div>

            {canEdit && !isFinished ? (
              <div className="grid gap-2 sm:grid-cols-5">
                <select className="rounded-lg border bg-background px-3 py-2 text-sm" value={draft.teamId} onChange={(e) => setGoalDraft((prev) => ({ ...prev, [match.id]: { ...getDraft(match.id, match), teamId: e.target.value, playerId: "" } }))}>
                  {match.teamIds.map((tid) => <option key={tid} value={tid}>{teamsById.get(tid)?.name ?? tid}</option>)}
                </select>
                <select className="rounded-lg border bg-background px-3 py-2 text-sm sm:col-span-2" value={draft.playerId} onChange={(e) => setGoalDraft((prev) => ({ ...prev, [match.id]: { ...getDraft(match.id, match), playerId: e.target.value } }))}>
                  <option value="">Jogador</option>
                  {teamPlayersForDraft.map((pid) => <option key={pid} value={pid}>{playersById.get(pid)?.name ?? pid}</option>)}
                </select>
                <select className="rounded-lg border bg-background px-3 py-2 text-sm" value={draft.goalType} onChange={(e) => setGoalDraft((prev) => ({ ...prev, [match.id]: { ...getDraft(match.id, match), goalType: e.target.value as GoalType } }))}>
                  {GOAL_TYPES.map((gt) => <option key={gt} value={gt}>{GOAL_TYPE_LABELS[gt]}</option>)}
                </select>
                <div className="flex gap-2">
                  <input className="w-full rounded-lg border bg-background px-3 py-2 text-sm" placeholder="Min" inputMode="numeric" value={draft.minute} onChange={(e) => setGoalDraft((prev) => ({ ...prev, [match.id]: { ...getDraft(match.id, match), minute: e.target.value } }))} />
                  <button type="button" className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white disabled:opacity-60" disabled={addGoal.isPending || !draft.playerId} onClick={() => void onAddGoal(match)}>+ Gol</button>
                </div>
              </div>
            ) : null}
          </article>
        );
      })}
    </section>
  );
}
