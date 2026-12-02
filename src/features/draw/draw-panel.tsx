import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog } from "@/components/shared/dialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/page-state";
import { buildHistoryLookup } from "@/domain/draw/history";
import { buildMetrics, buildWarnings } from "@/domain/draw/scoring";
import type { DrawAssignment, DrawPlayer, DrawResult, DrawTeamConfig } from "@/domain/draw/types";
import type { Player } from "@/domain/players/types";
import type { Attendance, Round } from "@/domain/rounds/types";
import { getHistoryPairs, type StoredDraw } from "./api";
import { historyPairsQueryKey, useConfirmDraw, useDraws, useGenerateAndSaveDraw } from "./use-draws";

type Props = {
  round: Round;
  players: Player[];
  attendance: Attendance[];
};

type WorkingState = {
  teams: string[][];
  reserves: string[];
};

function storedToResult(d: StoredDraw, roundId: string, teamConfigs: DrawTeamConfig["teams"]): DrawResult {
  const teamCount = teamConfigs.length;
  const teams: string[][] = Array.from({ length: teamCount }, () => []);
  const reserves: string[] = [];
  const assignments: DrawAssignment[] = [];
  for (const a of d.assignments) {
    assignments.push({ playerId: a.playerId, teamIndex: a.teamIndex, isReserve: a.isReserve });
    if (a.isReserve) {
      reserves.push(a.playerId);
    } else if (a.teamIndex >= 0 && a.teamIndex < teamCount) {
      teams[a.teamIndex]!.push(a.playerId);
    }
  }
  return {
    roundId,
    seed: d.seed,
    algorithmVersion: d.algorithmVersion,
    assignments,
    reserves,
    metrics: (d.metrics as DrawResult["metrics"]) ?? { totalCost: 0, skillImbalance: 0, positionImbalance: 0, goalkeeperPenalty: 0, repetitionPenalty: 0, teams: [], teamMetrics: [] },
    warnings: (d.warnings as DrawResult["warnings"]) ?? [],
    generatedAt: d.createdAt,
  };
}

function workingToResult(
  working: WorkingState,
  roundId: string,
  seed: string,
  playersById: Map<string, DrawPlayer>,
  teamConfigs: DrawTeamConfig["teams"],
  goalkeeperMode: DrawTeamConfig["goalkeeperMode"],
): DrawResult {
  const assignments: DrawAssignment[] = [];
  for (let ti = 0; ti < working.teams.length; ti++) {
    for (const pid of working.teams[ti] ?? []) {
      assignments.push({ playerId: pid, teamIndex: ti, isReserve: false });
    }
  }
  for (const pid of working.reserves) {
    assignments.push({ playerId: pid, teamIndex: -1, isReserve: true });
  }
  const solution = { teams: working.teams.map((t) => [...t]), reserves: [...working.reserves] };
  const historyLookup = buildHistoryLookup([]);
  const config: DrawTeamConfig = { teams: teamConfigs, maxTeamSizeDifference: 1, goalkeeperMode };
  const metrics = buildMetrics(solution, playersById, historyLookup, config);
  const warnings = buildWarnings(solution, playersById, config, historyLookup, []);

  return {
    roundId,
    seed,
    algorithmVersion: "manual-edit",
    assignments,
    reserves: [...working.reserves],
    metrics,
    warnings,
    generatedAt: new Date().toISOString(),
  };
}

export function DrawPanel({ round, players, attendance }: Props) {
  const roundId = round.id;
  const teamConfigs = round.teamConfigs;
  const { data: draws, isLoading, isError, error, refetch } = useDraws(roundId);
  const generateAndSave = useGenerateAndSaveDraw(roundId);
  const confirm = useConfirmDraw(roundId);

  const [selectedDrawId, setSelectedDrawId] = useState<string | null>(null);
  const [working, setWorking] = useState<WorkingState | null>(null);
  const [swapSource, setSwapSource] = useState<{ playerId: string; fromTeam: number | "reserve" } | null>(null);
  const [genError, setGenError] = useState<string | null>(null);

  const confirmedPlayers = useMemo(() => {
    const confirmedIds = new Set(
      attendance.filter((a) => a.status === "confirmed").map((a) => a.playerId),
    );
    return players.filter((p) => confirmedIds.has(p.id));
  }, [players, attendance]);

  const playerIds = useMemo(() => confirmedPlayers.map((p) => p.id).sort(), [confirmedPlayers]);
  const { data: historyPairs } = useQuery({
    queryKey: historyPairsQueryKey(roundId, playerIds),
    queryFn: () => getHistoryPairs(playerIds),
    enabled: playerIds.length >= 2,
  });

  const playersById = useMemo(() => {
    const m = new Map<string, DrawPlayer>();
    for (const p of confirmedPlayers) {
      m.set(p.id, {
        id: p.id,
        name: p.name,
        primaryPosition: p.primaryPosition,
        secondaryPositions: p.secondaryPositions ?? [],
        skillRating: p.skillRating,
        isGoalkeeper: p.isGoalkeeper,
      });
    }
    // also include any players present in draw but not currently confirmed (defensive)
    for (const p of players) {
      if (!m.has(p.id)) {
        m.set(p.id, {
          id: p.id,
          name: p.name,
          primaryPosition: p.primaryPosition,
          secondaryPositions: p.secondaryPositions ?? [],
          skillRating: p.skillRating,
          isGoalkeeper: p.isGoalkeeper,
        });
      }
    }
    return m;
  }, [confirmedPlayers, players]);

  const selectedStored = useMemo(() => {
    if (!draws || draws.length === 0) return null;
    if (selectedDrawId) return draws.find((d) => d.id === selectedDrawId) ?? draws[0] ?? null;
    return draws[0] ?? null;
  }, [draws, selectedDrawId]);

  const viewResult: DrawResult | null = useMemo(() => {
    if (working) {
      return workingToResult(working, roundId, selectedStored?.seed ?? "manual", playersById, teamConfigs, round.goalkeeperMode);
    }
    if (!selectedStored) return null;
    return storedToResult(selectedStored, roundId, teamConfigs);
  }, [working, selectedStored, roundId, playersById, teamConfigs]);

  const isConfirmed = selectedStored?.isOfficial ?? false;
  const canEdit = !!selectedStored && !isConfirmed;

  function startEditing() {
    if (!selectedStored || !viewResult) return;
    const teams: string[][] = Array.from({ length: teamConfigs.length }, () => []);
    const reserves: string[] = [];
    for (const a of viewResult.assignments) {
      if (a.isReserve) reserves.push(a.playerId);
      else if (a.teamIndex >= 0 && a.teamIndex < teams.length) teams[a.teamIndex]!.push(a.playerId);
    }
    setWorking({ teams, reserves });
    setSwapSource(null);
  }

  function cancelEditing() {
    setWorking(null);
    setSwapSource(null);
  }

  function handlePlayerClick(playerId: string, fromTeam: number | "reserve") {
    if (!working) return;
    if (!swapSource) {
      setSwapSource({ playerId, fromTeam });
      return;
    }
    if (swapSource.playerId === playerId) {
      setSwapSource(null);
      return;
    }

    const nextTeams = working.teams.map((t) => [...t]);
    const nextReserves = [...working.reserves];

    const removeFrom = (pid: string, from: number | "reserve") => {
      if (from === "reserve") {
        const idx = nextReserves.indexOf(pid);
        if (idx >= 0) nextReserves.splice(idx, 1);
      } else {
        const arr = nextTeams[from];
        if (!arr) return;
        const idx = arr.indexOf(pid);
        if (idx >= 0) arr.splice(idx, 1);
      }
    };
    const addTo = (pid: string, to: number | "reserve") => {
      if (to === "reserve") nextReserves.push(pid);
      else nextTeams[to]?.push(pid);
    };

    removeFrom(swapSource.playerId, swapSource.fromTeam);
    removeFrom(playerId, fromTeam);
    addTo(swapSource.playerId, fromTeam);
    addTo(playerId, swapSource.fromTeam);

    setWorking({ teams: nextTeams, reserves: nextReserves });
    setSwapSource(null);
  }

  async function handleGenerate() {
    setGenError(null);
    try {
      const drawPlayers: DrawPlayer[] = confirmedPlayers.map((p) => ({
        id: p.id,
        name: p.name,
        primaryPosition: p.primaryPosition,
        secondaryPositions: p.secondaryPositions ?? [],
        skillRating: p.skillRating,
        isGoalkeeper: p.isGoalkeeper,
      }));
      if (drawPlayers.length < 2) {
        setGenError("Confirme pelo menos 2 jogadores para gerar o sorteio.");
        return;
      }
      const result = await generateAndSave.mutateAsync({
        kind: "generate",
        input: {
          players: drawPlayers,
          config: { teams: teamConfigs, maxTeamSizeDifference: 1 },
          historyPairs: historyPairs ?? [],
          seed: crypto.randomUUID(),
          algorithmVersion: "v2",
          lockedAssignments: [],
        },
      });
      setSelectedDrawId(result.id);
      setWorking(null);
    } catch (e) {
      setGenError(e instanceof Error ? e.message : "Erro ao gerar sorteio.");
    }
  }

  async function handleSaveEdit() {
    if (!working || !viewResult) return;
    setGenError(null);
    try {
      const saved = await generateAndSave.mutateAsync({
        kind: "manual",
        result: viewResult,
      });
      setSelectedDrawId(saved.id);
      setWorking(null);
      setSwapSource(null);
    } catch (e) {
      setGenError(e instanceof Error ? e.message : "Erro ao salvar edição.");
    }
  }

  async function handleConfirm() {
    if (!selectedStored) return;
    setGenError(null);
    try {
      await confirm.mutateAsync(selectedStored.id);
    } catch (e) {
      setGenError(e instanceof Error ? e.message : "Erro ao confirmar sorteio.");
    }
  }

  const teamCount = teamConfigs.length;
  const gridCols = teamCount <= 2 ? "md:grid-cols-2" : teamCount === 3 ? "md:grid-cols-3" : "md:grid-cols-2 xl:grid-cols-4";

  return (
    <div className="space-y-4 rounded-xl border bg-surface p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Sorteio</h2>
          <p className="text-sm text-muted">
            {teamConfigs.map((t) => `${t.name} (${t.targetSize})`).join(" · ")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {working ? (
            <>
              <button type="button" className="rounded-lg border px-3 py-2 text-sm hover:bg-background" onClick={cancelEditing}>
                Cancelar edição
              </button>
              <button
                type="button"
                className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
                onClick={() => void handleSaveEdit()}
                disabled={generateAndSave.isPending}
              >
                {generateAndSave.isPending ? "Salvando..." : "Salvar como novo sorteio"}
              </button>
            </>
          ) : (
            <>
              {canEdit ? (
                <button type="button" className="rounded-lg border px-3 py-2 text-sm hover:bg-background" onClick={startEditing}>
                  Editar / trocar jogadores
                </button>
              ) : null}
              <button
                type="button"
                className="rounded-lg border px-3 py-2 text-sm hover:bg-background disabled:opacity-50"
                onClick={() => void handleGenerate()}
                disabled={generateAndSave.isPending || confirmedPlayers.length < 2}
              >
                {generateAndSave.isPending ? "Gerando..." : "Gerar sorteio"}
              </button>
              {selectedStored && !isConfirmed ? (
                <button
                  type="button"
                  className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
                  onClick={() => void handleConfirm()}
                  disabled={confirm.isPending}
                >
                  {confirm.isPending ? "Confirmando..." : "Confirmar oficial"}
                </button>
              ) : null}
            </>
          )}
        </div>
      </div>

      {genError ? <p className="text-sm text-danger">{genError}</p> : null}

      {isLoading ? <LoadingState label="Carregando sorteios..." /> : null}
      {isError ? <ErrorState message={error instanceof Error ? error.message : "Erro."} onRetry={() => refetch()} /> : null}

      {!isLoading && !isError && draws && draws.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {draws.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => { setSelectedDrawId(d.id); setWorking(null); setSwapSource(null); }}
              className={[
                "rounded-lg border px-3 py-1.5 text-xs",
                (selectedStored?.id === d.id && !working) ? "border-brand bg-brand/10" : "hover:bg-background",
              ].join(" ")}
            >
              v{d.version}{d.isOfficial ? " · oficial" : ""}
            </button>
          ))}
        </div>
      ) : null}

      {!isLoading && !isError && !viewResult ? (
        <EmptyState message="Nenhum sorteio gerado ainda." />
      ) : null}

      {viewResult ? (
        <div className="space-y-4">
          {(viewResult.warnings ?? []).length > 0 ? (
            <div className="rounded-xl border border-warning/30 bg-warning/5 p-4">
              <p className="font-medium text-warning">Avisos</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                {(viewResult.warnings ?? []).map((w, i) => <li key={i}>{w.message}</li>)}
              </ul>
            </div>
          ) : null}

          <div className={`grid gap-4 ${gridCols}`}>
            {Array.from({ length: teamCount }, (_, teamIndex) => {
              const cfg = teamConfigs[teamIndex];
              const assignments = viewResult.assignments ?? [];
              const teamAssignments = assignments.filter((a) => a.teamIndex === teamIndex && !a.isReserve);
              const tm = (viewResult.metrics?.teamMetrics ?? []).find((t) => t.teamIndex === teamIndex);
              return (
                <div key={teamIndex} className="rounded-xl border p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-semibold">{cfg?.name ?? `Time ${teamIndex + 1}`}</h3>
                    <span className="text-xs text-muted">
                      {teamAssignments.length} jogadores{tm ? ` · força ${(tm.avgSkill ?? 0).toFixed(1)}` : ""}
                    </span>
                  </div>
                  <ul className="space-y-1.5">
                    {teamAssignments.map((a) => {
                      const p = playersById.get(a.playerId);
                      return (
                        <li key={a.playerId} className="flex items-center justify-between rounded-lg bg-background px-3 py-2 text-sm">
                          <span className="truncate">{p?.name ?? a.playerId}</span>
                          <span className="ml-2 shrink-0 text-xs text-muted">{p?.primaryPosition ?? "—"}</span>
                        </li>
                      );
                    })}
                    {teamAssignments.length === 0 ? <li className="text-sm text-muted">Sem jogadores.</li> : null}
                  </ul>
                </div>
              );
            })}
          </div>

          {viewResult.reserves.length > 0 ? (
            <div className="rounded-xl border border-dashed p-4">
              <h3 className="mb-2 font-semibold">Reservas ({viewResult.reserves.length})</h3>
              <ul className="flex flex-wrap gap-2">
                {viewResult.reserves.map((pid) => {
                  const p = playersById.get(pid);
                  return (
                    <li key={pid} className="rounded-lg bg-surface px-3 py-1.5 text-sm">
                      {p?.name ?? pid}
                    </li>
                  );
                })}
              </ul>
            </div>
          ) : null}
        </div>
      ) : null}

      <Dialog
        open={!!working}
        onClose={() => setWorking(null)}
        title="Editar sorteio"
        description="Clique em um jogador e depois em outro para trocar de time/posição."
        maxWidth="lg"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setWorking(null)} className="rounded-lg border px-4 py-2 text-sm hover:bg-background focus-ring">
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => void handleSaveEdit()}
              disabled={generateAndSave.isPending}
              className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-strong disabled:opacity-50 focus-ring"
            >
              {generateAndSave.isPending ? "Salvando..." : "Salvar como novo sorteio"}
            </button>
          </div>
        }
      >
        {working ? (
          <div className="space-y-4">
            {swapSource ? (
              <p className="rounded-lg bg-brand/10 px-3 py-2 text-sm text-brand">
                Selecionado: <strong>{playersById.get(swapSource.playerId)?.name ?? swapSource.playerId}</strong>. Clique em outro jogador para trocar.
              </p>
            ) : (
              <p className="text-sm text-muted">Selecione um jogador para iniciar uma troca.</p>
            )}

            <div className={`grid gap-4 ${gridCols}`}>
              {Array.from({ length: teamCount }, (_, teamIndex) => {
                const cfg = teamConfigs[teamIndex];
                const ids = working.teams[teamIndex] ?? [];
                return (
                  <div key={teamIndex} className="rounded-xl border p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="font-semibold">{cfg?.name ?? `Time ${teamIndex + 1}`}</h3>
                      <span className="text-xs text-muted">{ids.length} jogadores</span>
                    </div>
                    <ul className="space-y-1.5">
                      {ids.map((pid) => {
                        const p = playersById.get(pid);
                        const isSource = swapSource?.playerId === pid;
                        return (
                          <li key={pid}>
                            <button
                              type="button"
                              onClick={() => handlePlayerClick(pid, teamIndex)}
                              className={[
                                "w-full rounded-lg px-3 py-2 text-left text-sm transition",
                                isSource ? "bg-brand text-white" : "bg-background hover:bg-surface",
                              ].join(" ")}
                            >
                              {p?.name ?? pid}
                              <span className={isSource ? "ml-2 text-xs text-white/80" : "ml-2 text-xs text-muted"}>
                                {p?.primaryPosition ?? "—"}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                      {ids.length === 0 ? <li className="text-sm text-muted">Vazio</li> : null}
                    </ul>
                  </div>
                );
              })}
            </div>

            {working.reserves.length > 0 ? (
              <div className="rounded-xl border border-dashed p-3">
                <h3 className="mb-2 font-semibold">Reservas ({working.reserves.length})</h3>
                <ul className="flex flex-wrap gap-2">
                  {working.reserves.map((pid) => {
                    const p = playersById.get(pid);
                    const isSource = swapSource?.playerId === pid;
                    return (
                      <li key={pid}>
                        <button
                          type="button"
                          onClick={() => handlePlayerClick(pid, "reserve")}
                          className={[
                            "rounded-lg px-3 py-1.5 text-sm transition",
                            isSource ? "bg-brand text-white" : "bg-surface hover:bg-background",
                          ].join(" ")}
                        >
                          {p?.name ?? pid}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>
    </div>
  );
}