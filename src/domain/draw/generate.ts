import type { DrawAssignment, DrawInput, DrawResult } from "./types";
import { validateDrawInput } from "./validate";
import { buildHistoryLookup } from "./history";
import { buildLockedMap, optimizeDraw, DEFAULT_MAX_ITERATIONS } from "./optimize";
import { buildMetrics, buildPlayersById, buildWarnings } from "./scoring";
import { computeTeamSizes } from "./utils";

export const DRAW_ALGORITHM_VERSION = "1.0.0";

export function generateDraw(input: DrawInput): DrawResult {
  validateDrawInput(input);

  const maxIterations = input.maxIterations ?? DEFAULT_MAX_ITERATIONS;
  const playersById = buildPlayersById(input.players);
  const playerIds = new Set(input.players.map((p) => p.id));

  const { lockedMap, conflicts: lockBuildConflicts } = buildLockedMap(
    input.lockedAssignments,
    playerIds,
    input.config.teamCount,
  );

  // Handle case with no players.
  if (input.players.length === 0) {
    const { teamSizes } = computeTeamSizes(0, input.config);
    const emptyTeams = teamSizes.map(() => [] as string[]);
    const history = buildHistoryLookup(input.historyPairs);
    const solution = { teams: emptyTeams, reserves: [] as string[] };
    const metrics = buildMetrics(solution, playersById, history);
    const warnings = buildWarnings(solution, playersById, input.config, lockBuildConflicts);
    return {
      roundId: input.roundId,
      seed: input.seed,
      algorithmVersion: DRAW_ALGORITHM_VERSION,
      assignments: [],
      reserves: [],
      metrics,
      warnings,
      generatedAt: new Date().toISOString(),
    };
  }

  const { solution, lockedConflicts } = optimizeDraw(
    input.players,
    input.config,
    input.historyPairs,
    input.seed,
    maxIterations,
    lockedMap,
  );

  const allLockConflicts = [...lockBuildConflicts, ...lockedConflicts];

  // Build assignments for all players.
  const teamByPlayer = new Map<string, number>();
  for (let t = 0; t < solution.teams.length; t++) {
    for (const id of solution.teams[t] ?? []) {
      teamByPlayer.set(id, t);
    }
  }

  const assignments: DrawAssignment[] = input.players.map((p) => {
    const teamIndex = teamByPlayer.get(p.id);
    if (teamIndex === undefined) {
      return { playerId: p.id, teamIndex: -1, isReserve: true };
    }
    return { playerId: p.id, teamIndex, isReserve: false };
  });

  const reserves = assignments
    .filter((a) => a.isReserve)
    .map((a) => a.playerId)
    .sort();

  const history = buildHistoryLookup(input.historyPairs);
  const metrics = buildMetrics(solution, playersById, history);
  const warnings = buildWarnings(solution, playersById, input.config, allLockConflicts);

  // Add history_conflict warning when repetition penalty is notably high.
  if (metrics.repetitionPenalty > 0) {
    const assignedCount = input.players.length - reserves.length;
    const pairsCount = (assignedCount * (assignedCount - 1)) / 2;
    const avgPairPenalty = pairsCount > 0 ? metrics.repetitionPenalty / pairsCount : 0;
    if (avgPairPenalty > 0.5) {
      warnings.push({
        code: "history_conflict",
        message:
          "Repetição de companheiros está alta dadas as restrições e o histórico disponível.",
      });
    }
  }

  // Sort assignments deterministically: by teamIndex then playerId, reserves last.
  assignments.sort((a, b) => {
    if (a.isReserve !== b.isReserve) return a.isReserve ? 1 : -1;
    if (a.teamIndex !== b.teamIndex) return a.teamIndex - b.teamIndex;
    return a.playerId.localeCompare(b.playerId);
  });

  return {
    roundId: input.roundId,
    seed: input.seed,
    algorithmVersion: DRAW_ALGORITHM_VERSION,
    assignments,
    reserves,
    metrics,
    warnings,
    generatedAt: new Date().toISOString(),
  };
}
