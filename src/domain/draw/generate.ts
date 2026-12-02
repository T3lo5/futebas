import type { DrawAssignment, DrawInput, DrawResult } from "./types";
import { validateDrawInput } from "./validate";
import { buildHistoryLookup } from "./history";
import { buildLockedMap, optimizeDraw, DEFAULT_MAX_ITERATIONS } from "./optimize";
import { buildMetrics, buildPlayersById, buildWarnings } from "./scoring";
import { computeTeamSizes, normalizeDrawTeamConfig } from "./utils";

export const DRAW_ALGORITHM_VERSION = "1.0.0";

export function generateDraw(input: DrawInput): DrawResult {
  const config = normalizeDrawTeamConfig(input.config);
  const normalizedInput: DrawInput = { ...input, config };
  validateDrawInput(normalizedInput);

  const maxIterations = input.maxIterations ?? DEFAULT_MAX_ITERATIONS;
  const playersById = buildPlayersById(input.players);
  const playerIds = new Set(input.players.map((p) => p.id));

  const teamSizes = computeTeamSizes(input.players.length, config);
  const teamCount = teamSizes.length;

  const { lockedMap, conflicts: lockBuildConflicts } = buildLockedMap(
    input.lockedAssignments,
    playerIds,
    teamCount,
  );

  const history = buildHistoryLookup(input.historyPairs);

  const { solution, lockConflicts, score } = optimizeDraw({
    players: input.players,
    teamCount,
    teamSizes,
    lockedMap,
    history,
    maxIterations,
    seed: input.seed,
    config,
  });

  const allLockConflicts = [...lockBuildConflicts, ...lockConflicts];

  const metrics = buildMetrics(solution, playersById, history, config, score);
  const warnings = buildWarnings(solution, playersById, config, history, allLockConflicts);

  const assignments: DrawAssignment[] = [];
  const reserves: string[] = [];
  for (let ti = 0; ti < config.teams.length; ti++) {
    for (const playerId of solution.teams[ti] ?? []) {
      assignments.push({ playerId, teamIndex: ti, isReserve: false });
    }
  }
  for (const playerId of solution.reserves) {
    reserves.push(playerId);
    assignments.push({ playerId, teamIndex: -1, isReserve: true });
  }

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
