import { useMemo, useState } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/page-state";
import { computeMatchScore } from "@/domain/matches/score";
import {
  GOAL_TYPE_LABELS,
  MATCH_STATUS_LABELS,
  type GoalType,
  type MatchStatus,
  type MatchWithDetails,
} from "@/domain/matches/types";
import type { Player } from "@/domain/players/types";
import {
  useAddGoal,
  useCreateMatch,
  useDeleteGoal,
  useDeleteMatch,
  useMatches,
  useTeamPlayers,
  useTeams,
  useUpdateMatchStatus,
} from "./use-matches";

type Props = {
  roundId: string;
  players: Player[];
};

const GOAL_TYPES: GoalType[] = ["regular", "penalty", "own_goal"];

export function MatchesPanel({ roundId, players }: Props) {
  const { data: teams, isLoading: teamsLoading } = useTeams(roundId);
  const { data: teamPlayers, isLoading: tpLoading } = useTeamPlayers(roundId);
  const { data: matches, isLoading, isError, error, refetch } = useMatches(roundId);

  const createMatch = useCreateMatch(roundId);
  const updateStatus = useUpdateMatchStatus(roundId);
  const deleteMatch = useDeleteMatch(roundId);
  const addGoal = useAddGoal(roundId);
  const deleteGoal = useDeleteGoal(roundId);

  const [selectedTeamIds, setSelectedTeamIds] = useState<string[]>([]);
  const [createError, setCreateError] = useState<string | null>(null);
  const [goalDraft, setGoalDraft] = useState<
    Record<string, { teamId: string; playerId: string; goalType: GoalType; minute: string }>
  >({});

  const playersById = useMemo(() => new Map(players.map((p) => [p.id, p])), [players]);
  const teamsById = useMemo(() => new Map((teams ?? []).map((t) => [t.id, t])), [teams]);

  const playersByTeam = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const tp of teamPlayers ?? []) {
      const arr = map.get(tp.teamId) ?? [];
      arr.push(tp.playerId);
      map.set(tp.teamId, arr);
    }
    return map;
  }, [teamPlayers]);

  const toggleTeam = (teamId: string) => {
    setSelectedTeamIds((prev) =>
      prev.includes(teamId) ? prev.filter((id) => id !== teamId) : [...prev, teamId],
    );
  };

  const onCreateMatch = async () => {
    setCreateError(null);
    if (selectedTeamIds.length < 2) {
      setCreateError("Selecione pelo menos 2 equipes.");
      return;
    }
    try {
      await createMatch.mutateAsync({ teamIds: selectedTeamIds });
      setSelectedTeamIds([]);
    } catch (e) {
      setCreateError(e instanceof Error ? e.message : "Erro ao criar partida.");
    }
  };

  const getDraft = (matchId: string, match: MatchWithDetails) => {
    return (
      goalDraft[matchId] ?? {
        teamId: match.teamIds[0] ?? "",
        playerId: "",
        goalType: "regular" as GoalType,
        minute: "",
      }
    );
  };

  const onAddGoal = async (match: MatchWithDetails) => {
    const draft = getDraft(match.id, match);
    if (!draft.teamId || !draft.playerId) return;
    const minute = draft.minute.trim() === "" ? null : Number(draft.minute);
    await addGoal.mutateAsync({
      matchId: match.id,
      teamId: draft.teamId,
      playerId: draft.playerId,
      goalType: draft.goalType,
      minute: Number.isFinite(minute) ? minute : null,
    });
    setGoalDraft((prev) => ({
      ...prev,
      [match.id]: { ...draft, playerId: "", minute: "" },
    }));
  };

  const onStatus = async (matchId: string, status: MatchStatus) => {
    if (status === "finished") {
      const ok = window.confirm(
        "Encerrar partida? Gols ainda poderão ser corrigidos após reabrir.",
      );
      if (!ok) return;
    }
    if (status === "scheduled") {
      const ok = window.confirm("Reabrir partida para edição?");
      if (!ok) return;
    }
    await updateStatus.mutateAsync({ matchId, status });
  };

  const busy = teamsLoading || tpLoading || isLoading;

  return (
    <section className="space-y-4">
      <header className="space-y-1">
        <h2 className="text-xl font-semibold tracking-tight">Partidas</h2>
        <p className="text-sm text-muted">Registre partidas e gols da rodada.</p>
      </header>

      {busy ? <LoadingState description="Carregando partidas..." /> : null}
      {isError ? (
        <ErrorState
          title="Erro ao carregar partidas"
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
      ) : null}

      {!busy && !isError && (teams ?? []).length === 0 ? (
        <EmptyState
          title="Sem equipes materializadas"
          description="Confirme uma formação oficial no sorteio para criar partidas."
        />
      ) : null}

      {!busy && !isError && (teams ?? []).length > 0 ? (
        <div className="rounded-xl border bg-surface p-4 space-y-3">
          <p className="text-sm font-medium">Nova partida</p>
          <div className="flex flex-wrap gap-2">
            {(teams ?? []).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => toggleTeam(t.id)}
                className={[
                  "rounded-lg border px-3 py-2 text-sm",
                  selectedTeamIds.includes(t.id)
                    ? "border-brand bg-brand/10 text-brand"
                    : "hover:bg-background",
                ].join(" ")}
              >
                {t.name}
              </button>
            ))}
          </div>
          {createError ? <p className="text-sm text-danger">{createError}</p> : null}
          <button
            type="button"
            onClick={() => void onCreateMatch()}
            disabled={createMatch.isPending}
            className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-strong disabled:opacity-60"
          >
            {createMatch.isPending ? "Criando..." : "Criar partida"}
          </button>
        </div>
      ) : null}

      {!busy && !isError && (matches ?? []).length === 0 && (teams ?? []).length > 0 ? (
        <EmptyState
          title="Nenhuma partida"
          description="Crie uma partida entre as equipes da rodada."
        />
      ) : null}

      {(matches ?? []).map((match) => {
        const score = computeMatchScore(match.teamIds, match.goals);
        const draft = getDraft(match.id, match);
        const teamPlayersForDraft = playersByTeam.get(draft.teamId) ?? [];
        const canEdit = match.status !== "cancelled" && match.status !== "finished";

        return (
          <article key={match.id} className="rounded-xl border bg-surface p-4 space-y-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm text-muted">{MATCH_STATUS_LABELS[match.status]}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-lg font-semibold">
                  {match.teamIds.map((tid, i) => (
                    <span key={tid} className="flex items-center gap-2">
                      {i > 0 ? <span className="text-muted text-sm font-normal">x</span> : null}
                      <span>
                        {teamsById.get(tid)?.name ?? "Equipe"}{" "}
                        <span className="text-brand">{score[tid] ?? 0}</span>
                      </span>
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {match.status === "scheduled" ? (
                  <button
                    type="button"
                    className="rounded-lg border px-3 py-2 text-sm"
                    onClick={() => void onStatus(match.id, "in_progress")}
                  >
                    Iniciar
                  </button>
                ) : null}
                {match.status === "in_progress" ? (
                  <button
                    type="button"
                    className="rounded-lg border px-3 py-2 text-sm"
                    onClick={() => void onStatus(match.id, "finished")}
                  >
                    Encerrar
                  </button>
                ) : null}
                {match.status === "finished" ? (
                  <button
                    type="button"
                    className="rounded-lg border px-3 py-2 text-sm"
                    onClick={() => void onStatus(match.id, "scheduled")}
                  >
                    Reabrir
                  </button>
                ) : null}
                {match.status !== "cancelled" && match.status !== "finished" ? (
                  <button
                    type="button"
                    className="rounded-lg border px-3 py-2 text-sm text-danger"
                    onClick={() => void onStatus(match.id, "cancelled")}
                  >
                    Cancelar
                  </button>
                ) : null}
                {(match.status === "scheduled" || match.status === "cancelled") &&
                match.goals.length === 0 ? (
                  <button
                    type="button"
                    className="rounded-lg border px-3 py-2 text-sm text-danger"
                    onClick={() => void deleteMatch.mutateAsync(match.id)}
                  >
                    Excluir
                  </button>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Gols</p>
              {match.goals.length === 0 ? (
                <p className="text-sm text-muted">Nenhum gol registrado.</p>
              ) : null}
              {match.goals.map((g) => {
                const p = playersById.get(g.playerId);
                const t = teamsById.get(g.teamId);
                return (
                  <div
                    key={g.id}
                    className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
                  >
                    <span>
                      <span className="font-medium">{p?.name ?? "Jogador"}</span>
                      <span className="text-muted">
                        {" "}
                        · {t?.name ?? "Equipe"} · {GOAL_TYPE_LABELS[g.goalType]}
                        {g.minute != null ? ` · ${g.minute}'` : ""}
                      </span>
                    </span>
                    {canEdit ? (
                      <button
                        type="button"
                        className="text-danger text-xs"
                        onClick={() => void deleteGoal.mutateAsync(g.id)}
                      >
                        Remover
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {canEdit ? (
              <div className="grid gap-2 sm:grid-cols-5">
                <select
                  className="rounded-lg border bg-background px-3 py-2 text-sm"
                  value={draft.teamId}
                  onChange={(e) => {
                    const teamId = e.target.value;
                    setGoalDraft((prev) => ({
                      ...prev,
                      [match.id]: {
                        ...getDraft(match.id, match),
                        ...prev[match.id],
                        teamId,
                        playerId: "",
                      },
                    }));
                  }}
                >
                  {match.teamIds.map((tid) => (
                    <option key={tid} value={tid}>
                      {teamsById.get(tid)?.name ?? tid}
                    </option>
                  ))}
                </select>
                <select
                  className="rounded-lg border bg-background px-3 py-2 text-sm sm:col-span-2"
                  value={draft.playerId}
                  onChange={(e) =>
                    setGoalDraft((prev) => ({
                      ...prev,
                      [match.id]: {
                        ...getDraft(match.id, match),
                        ...prev[match.id],
                        playerId: e.target.value,
                      },
                    }))
                  }
                >
                  <option value="">Jogador</option>
                  {teamPlayersForDraft.map((pid) => (
                    <option key={pid} value={pid}>
                      {playersById.get(pid)?.name ?? pid}
                    </option>
                  ))}
                </select>
                <select
                  className="rounded-lg border bg-background px-3 py-2 text-sm"
                  value={draft.goalType}
                  onChange={(e) =>
                    setGoalDraft((prev) => ({
                      ...prev,
                      [match.id]: {
                        ...getDraft(match.id, match),
                        ...prev[match.id],
                        goalType: e.target.value as GoalType,
                      },
                    }))
                  }
                >
                  {GOAL_TYPES.map((gt) => (
                    <option key={gt} value={gt}>
                      {GOAL_TYPE_LABELS[gt]}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <input
                    className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                    placeholder="Min"
                    inputMode="numeric"
                    value={draft.minute}
                    onChange={(e) =>
                      setGoalDraft((prev) => ({
                        ...prev,
                        [match.id]: {
                          ...getDraft(match.id, match),
                          ...prev[match.id],
                          minute: e.target.value,
                        },
                      }))
                    }
                  />
                  <button
                    type="button"
                    className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
                    disabled={addGoal.isPending || !draft.playerId}
                    onClick={() => void onAddGoal(match)}
                  >
                    + Gol
                  </button>
                </div>
              </div>
            ) : null}
          </article>
        );
      })}
    </section>
  );
}
