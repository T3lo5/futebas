import { useMemo, useState } from "react";
import { EmptyState, ErrorState, LoadingState } from "@/components/shared/page-state";
import { buildHistoryLookup } from "@/domain/draw/history";
import { buildMetrics, buildPlayersById, buildWarnings } from "@/domain/draw/scoring";
import type { DrawAssignment, DrawPlayer, DrawResult } from "@/domain/draw/types";
import { PLAYER_POSITION_LABELS } from "@/domain/players/types";
import type { Attendance } from "@/domain/rounds/types";
import type { Player } from "@/domain/players/types";
import type { Round } from "@/domain/rounds/types";
import { useConfirmDraw, useDraws, useGenerateAndSaveDraw, useHistoryPairs } from "./use-draws";
import { saveDrawResult, type StoredDraw } from "./api";
import { useMutation, useQueryClient } from "@tanstack/react-query";

type Props = {
  round: Round;
  players: Player[];
  attendance: Attendance[];
};

function toDrawPlayers(confirmed: Player[]): DrawPlayer[] {
  return confirmed.map((p) => ({
    id: p.id,
    name: p.name,
    primaryPosition: p.primaryPosition,
    secondaryPositions: p.secondaryPositions,
    skillRating: p.skillRating,
    isGoalkeeper: p.isGoalkeeper,
  }));
}

function storedToResult(draw: StoredDraw, roundId: string): DrawResult {
  return {
    roundId,
    seed: draw.seed,
    algorithmVersion: draw.algorithmVersion,
    assignments: draw.assignments.map((a) => ({
      playerId: a.playerId,
      teamIndex: a.teamIndex,
      isReserve: a.isReserve,
    })),
    reserves: draw.assignments.filter((a) => a.isReserve).map((a) => a.playerId),
    metrics: draw.metrics as DrawResult["metrics"],
    warnings: (draw.warnings as DrawResult["warnings"]) ?? [],
    generatedAt: draw.createdAt,
  };
}

function recalcMetrics(
  assignments: DrawAssignment[],
  players: DrawPlayer[],
  historyPairs: import("@/domain/draw/types").DrawHistoryPair[],
  seed: string,
  roundId: string,
  algorithmVersion: string,
  config: { teamCount: number; playersPerTeam: number; maxTeamSizeDifference: number },
): DrawResult {
  const teamCount = Math.max(
    config.teamCount,
    ...assignments.filter((a) => !a.isReserve).map((a) => a.teamIndex + 1),
    0,
  );
  const teams: string[][] = Array.from({ length: teamCount }, () => []);
  const reserves: string[] = [];
  for (const a of assignments) {
    if (a.isReserve) reserves.push(a.playerId);
    else (teams[a.teamIndex] ??= []).push(a.playerId);
  }
  const solution = { teams, reserves };
  const playersById = buildPlayersById(players);
  const history = buildHistoryLookup(historyPairs ?? []);
  const metrics = buildMetrics(solution, playersById, history);
  const warnings = buildWarnings(solution, playersById, config, []);
  return {
    roundId,
    seed,
    algorithmVersion,
    assignments,
    reserves,
    metrics,
    warnings,
    generatedAt: new Date().toISOString(),
  };
}

export function DrawPanel({ round, players, attendance }: Props) {
  const roundId = round.id;
  const { data: draws, isLoading, isError, error, refetch } = useDraws(roundId);
  const generateAndSave = useGenerateAndSaveDraw(roundId);
  const confirmDraw = useConfirmDraw(roundId);
  const qc = useQueryClient();
  const saveManual = useMutation({
    mutationFn: (result: DrawResult) =>
      saveDrawResult(roundId, result, {
        teamCount: round.teamCount,
        playersPerTeam: round.playersPerTeam,
        maxTeamSizeDifference: 1,
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["draws", roundId] }),
  });

  const confirmedPlayers = useMemo(() => {
    const confirmedIds = new Set(
      attendance.filter((a) => a.status === "confirmed").map((a) => a.playerId),
    );
    return players.filter((p) => confirmedIds.has(p.id) && p.isActive);
  }, [players, attendance]);

  const drawPlayers = useMemo(() => toDrawPlayers(confirmedPlayers), [confirmedPlayers]);
  const playerIds = useMemo(() => confirmedPlayers.map((p) => p.id), [confirmedPlayers]);
  const { data: historyPairs } = useHistoryPairs(roundId, playerIds);

  const [selectedDrawId, setSelectedDrawId] = useState<string | null>(null);
  const [working, setWorking] = useState<DrawResult | null>(null);
  const [swapSource, setSwapSource] = useState<string | null>(null);
  const [genError, setGenError] = useState<string | null>(null);

  const selectedStored = useMemo(() => {
    if (!draws?.length) return null;
    if (selectedDrawId) return draws.find((d) => d.id === selectedDrawId) ?? draws[0];
    return draws[0];
  }, [draws, selectedDrawId]);

  const viewResult = useMemo(() => {
    if (working) return working;
    if (selectedStored) return storedToResult(selectedStored, roundId);
    return null;
  }, [working, selectedStored, roundId]);

  const playersById = useMemo(
    () => new Map(confirmedPlayers.map((p) => [p.id, p])),
    [confirmedPlayers],
  );

  const onGenerate = async () => {
    setGenError(null);
    setWorking(null);
    setSwapSource(null);
    try {
      const seed = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      await generateAndSave.mutateAsync({
        players: drawPlayers,
        config: {
          teamCount: round.teamCount,
          playersPerTeam: round.playersPerTeam,
          maxTeamSizeDifference: 1,
        },
        historyPairs: historyPairs ?? [],
        seed,
        maxIterations: 2000,
      });
      setSelectedDrawId(null);
    } catch (e) {
      setGenError(e instanceof Error ? e.message : "Erro ao gerar sorteio.");
    }
  };

  const onSelectDraw = (draw: StoredDraw) => {
    setSelectedDrawId(draw.id);
    setWorking(null);
    setSwapSource(null);
  };

  const onPickPlayer = (playerId: string) => {
    if (!viewResult) return;
    if (!swapSource) {
      setSwapSource(playerId);
      return;
    }
    if (swapSource === playerId) {
      setSwapSource(null);
      return;
    }

    // Swap
    const nextAssignments = viewResult.assignments.map((a) => ({ ...a }));
    const a = nextAssignments.find((x) => x.playerId === swapSource);
    const b = nextAssignments.find((x) => x.playerId === playerId);
    if (!a || !b) {
      setSwapSource(null);
      return;
    }
    const aTeam = a.teamIndex;
    const aRes = a.isReserve;
    a.teamIndex = b.teamIndex;
    a.isReserve = b.isReserve;
    b.teamIndex = aTeam;
    b.isReserve = aRes;

    const recalced = recalcMetrics(
      nextAssignments,
      drawPlayers,
      historyPairs ?? [],
      viewResult.seed,
      roundId,
      viewResult.algorithmVersion,
      {
        teamCount: round.teamCount,
        playersPerTeam: round.playersPerTeam,
        maxTeamSizeDifference: 1,
      },
    );
    setWorking(recalced);
    setSwapSource(null);
  };

  const onSaveManual = async () => {
    if (!working) return;
    await saveManual.mutateAsync(working);
    setWorking(null);
    setSelectedDrawId(null);
  };

  const onConfirm = async () => {
    if (!selectedStored) return;
    const ok = window.confirm(
      "Confirmar esta versão como formação oficial? Versões anteriores não serão apagadas.",
    );
    if (!ok) return;
    await confirmDraw.mutateAsync(selectedStored.id);
  };

  return (
    <section className="space-y-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Sorteio</h2>
          <p className="text-sm text-muted">Gere, revise, ajuste e confirme a formação oficial.</p>
        </div>
        <button
          type="button"
          onClick={() => void onGenerate()}
          disabled={generateAndSave.isPending || confirmedPlayers.length < 2}
          className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-strong disabled:opacity-60"
        >
          {generateAndSave.isPending ? "Gerando..." : "Gerar sorteio"}
        </button>
      </header>

      {genError ? (
        <div
          className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger"
          role="alert"
        >
          {genError}
        </div>
      ) : null}
      {confirmedPlayers.length < 2 ? (
        <EmptyState
          title="Poucos jogadores confirmados"
          description="Confirme pelo menos 2 jogadores para gerar o sorteio."
        />
      ) : null}

      {isLoading ? <LoadingState description="Carregando sorteios." /> : null}
      {isError ? (
        <ErrorState
          title="Erro ao carregar sorteios"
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

      {draws && draws.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {draws.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => onSelectDraw(d)}
              className={[
                "rounded-lg border px-3 py-2 text-sm",
                (selectedStored?.id === d.id && !working) ||
                (working && selectedStored?.id === d.id)
                  ? "border-brand bg-brand/10 text-brand"
                  : "hover:bg-background",
              ].join(" ")}
            >
              v{d.version}
              {d.isOfficial ? " (oficial)" : ""}
            </button>
          ))}
        </div>
      ) : null}

      {working ? (
        <div className="flex flex-wrap gap-2">
          <span className="rounded-lg bg-warning/10 px-3 py-2 text-sm text-warning">
            Ajuste manual não salvo
          </span>
          <button
            type="button"
            onClick={() => void onSaveManual()}
            disabled={saveManual.isPending}
            className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            Salvar como nova versão
          </button>
          <button
            type="button"
            onClick={() => {
              setWorking(null);
              setSwapSource(null);
            }}
            className="rounded-lg border px-3 py-2 text-sm"
          >
            Descartar ajuste
          </button>
        </div>
      ) : null}

      {viewResult ? (
        <div className="space-y-4">
          {viewResult.warnings.length > 0 ? (
            <div className="rounded-xl border border-warning/30 bg-warning/5 p-4">
              <p className="font-medium text-warning">Avisos</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
                {viewResult.warnings.map((w, i) => (
                  <li key={i}>{w.message}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="rounded-xl border bg-surface p-4">
            <p className="text-sm text-muted">
              Seed: <span className="font-mono text-xs">{viewResult.seed}</span> · Algoritmo:{" "}
              {viewResult.algorithmVersion}
            </p>
            <p className="text-sm text-muted">
              Custo total: {viewResult.metrics.totalCost.toFixed(3)} (skill{" "}
              {viewResult.metrics.skillImbalance.toFixed(3)} · posição{" "}
              {viewResult.metrics.positionImbalance.toFixed(3)} · goleiro{" "}
              {viewResult.metrics.goalkeeperPenalty.toFixed(3)} · histórico{" "}
              {viewResult.metrics.repetitionPenalty.toFixed(3)})
            </p>
            {swapSource ? (
              <p className="mt-2 text-sm text-brand">
                Selecione outro jogador para trocar com{" "}
                {playersById.get(swapSource)?.name ?? swapSource}.
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted">
                Toque em um jogador e depois em outro para trocar.
              </p>
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {viewResult.metrics.teamMetrics.map((team) => (
              <div key={team.teamIndex} className="rounded-xl border bg-surface p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-semibold">Time {team.teamIndex + 1}</h3>
                  <span className="text-sm text-muted">
                    Média {team.skillAverage.toFixed(2)} · {team.size} jog.
                  </span>
                </div>
                <p className="mb-3 text-xs text-muted">
                  Goleiros: {team.goalkeeperCount} ·{" "}
                  {Object.entries(team.positionCounts)
                    .filter(([, v]) => v > 0)
                    .map(
                      ([k, v]) =>
                        `${PLAYER_POSITION_LABELS[k as keyof typeof PLAYER_POSITION_LABELS]} ${v}`,
                    )
                    .join(" · ")}
                </p>
                <div className="space-y-2">
                  {team.playerIds.map((pid) => {
                    const p = playersById.get(pid);
                    if (!p) return null;
                    const selected = swapSource === pid;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => onPickPlayer(pid)}
                        className={[
                          "w-full rounded-lg border px-3 py-2 text-left text-sm",
                          selected ? "border-brand bg-brand/10" : "hover:bg-background",
                        ].join(" ")}
                      >
                        <span className="font-medium">{p.name}</span>
                        <span className="text-muted">
                          {" "}
                          · {PLAYER_POSITION_LABELS[p.primaryPosition]} · {p.skillRating}/5
                          {p.isGoalkeeper ? " · GK" : ""}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {viewResult.reserves.length > 0 ? (
            <div className="rounded-xl border bg-surface p-4">
              <h3 className="mb-3 font-semibold">Reservas</h3>
              <div className="space-y-2">
                {viewResult.reserves.map((pid) => {
                  const p = playersById.get(pid);
                  if (!p) return null;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => onPickPlayer(pid)}
                      className={[
                        "w-full rounded-lg border px-3 py-2 text-left text-sm",
                        swapSource === pid ? "border-brand bg-brand/10" : "hover:bg-background",
                      ].join(" ")}
                    >
                      <span className="font-medium">{p.name}</span>
                      <span className="text-muted">
                        {" "}
                        · {PLAYER_POSITION_LABELS[p.primaryPosition]} · {p.skillRating}/5
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {selectedStored && !selectedStored.isOfficial && !working ? (
            <button
              type="button"
              onClick={() => void onConfirm()}
              disabled={confirmDraw.isPending}
              className="rounded-lg bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-strong disabled:opacity-60"
            >
              {confirmDraw.isPending ? "Confirmando..." : "Confirmar como formação oficial"}
            </button>
          ) : null}
          {selectedStored?.isOfficial ? (
            <div className="rounded-lg border border-success/30 bg-success/5 px-3 py-2 text-sm text-success">
              Esta versão é a formação oficial.
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
