import type { DrawPlayer, DrawTeamConfig, DrawHistoryPair } from "./types";
import { createRng, shuffle, type Rng } from "./random";
import { computeTeamSizes } from "./utils";
import { buildHistoryLookup } from "./history";
import {
  buildPlayersById,
  scoreSolution,
  type InternalSolution,
  type ScoreResult,
} from "./scoring";

export const DEFAULT_MAX_ITERATIONS = 2000;
const INITIAL_SOLUTIONS = 8;

export type LockedMap = Map<string, number>; // playerId -> teamIndex

export type BuildResult = {
  solution: InternalSolution;
  lockedConflicts: string[];
};

function cloneSolution(solution: InternalSolution): InternalSolution {
  return {
    teams: solution.teams.map((t) => [...t]),
    reserves: [...solution.reserves],
  };
}

function solutionKey(solution: InternalSolution): string {
  // Deterministic key for deduping: teams in order, players within team sorted.
  const teamParts = solution.teams.map((t) => [...t].sort().join(","));
  const reserves = [...solution.reserves].sort().join(",");
  return `${teamParts.join("|")}#${reserves}`;
}

export function buildLockedMap(
  lockedAssignments: Array<{ playerId: string; teamIndex: number }> | undefined,
  playerIds: Set<string>,
  teamCount: number,
): { lockedMap: LockedMap; conflicts: string[] } {
  const lockedMap: LockedMap = new Map();
  const conflicts: string[] = [];

  for (const lock of lockedAssignments ?? []) {
    if (!playerIds.has(lock.playerId)) {
      conflicts.push(
        `Jogador travado ${lock.playerId} não está entre os elegíveis; trava ignorada.`,
      );
      continue;
    }
    if (lock.teamIndex < 0 || lock.teamIndex >= teamCount) {
      conflicts.push(
        `Trava inválida para ${lock.playerId}: equipe ${lock.teamIndex} inexistente; trava ignorada.`,
      );
      continue;
    }
    // validateDrawInput should prevent duplicates, but be defensive.
    if (lockedMap.has(lock.playerId)) {
      conflicts.push(`Jogador ${lock.playerId} possui múltiplas travas; primeira trava mantida.`);
      continue;
    }
    lockedMap.set(lock.playerId, lock.teamIndex);
  }

  return { lockedMap, conflicts };
}

function makeInitialSolution(
  players: DrawPlayer[],
  teamSizes: number[],
  lockedMap: LockedMap,
  rng: Rng,
): BuildResult {
  const conflicts: string[] = [];
  const teamCount = teamSizes.length;
  const teams: string[][] = Array.from({ length: teamCount }, () => []);
  const assigned = new Set<string>();
  const reserveCount = players.length - teamSizes.reduce((a, b) => a + b, 0);

  // 1) Place locked players first.
  const lockedEntries = Array.from(lockedMap.entries());
  // Deterministic order: by teamIndex then playerId.
  lockedEntries.sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));

  for (const [playerId, teamIndex] of lockedEntries) {
    const team = teams[teamIndex];
    const size = teamSizes[teamIndex] ?? 0;
    if (!team) continue;
    if (team.length < size) {
      team.push(playerId);
      assigned.add(playerId);
    } else {
      conflicts.push(
        `Jogador travado ${playerId} não coube na equipe ${teamIndex}; trava ignorada e alocação automática aplicada.`,
      );
    }
  }

  // 2) Fill remaining slots with shuffled unassigned players.
  const remaining = shuffle(
    players.filter((p) => !assigned.has(p.id)).map((p) => p.id),
    rng,
  );

  // Fill teams that still have space.
  let remainingIdx = 0;
  for (let t = 0; t < teamCount; t++) {
    const team = teams[t];
    const targetSize = teamSizes[t] ?? 0;
    if (!team) continue;
    while (team.length < targetSize && remainingIdx < remaining.length) {
      const id = remaining[remainingIdx];
      remainingIdx++;
      if (id === undefined) break;
      team.push(id);
      assigned.add(id);
    }
  }

  // 3) Remaining players become reserves.
  const reserves: string[] = [];
  for (; remainingIdx < remaining.length; remainingIdx++) {
    const id = remaining[remainingIdx];
    if (id !== undefined) reserves.push(id);
  }

  // Sanity: if reserves count doesn't match due to over-locked weirdness, adjust.
  // (Should not happen with proper validation, but be safe.)
  if (reserves.length !== reserveCount && reserveCount >= 0) {
    // Reconcile by moving players from teams to reserves or vice versa if needed.
    conflicts.push(...reconcileSolution(teams, reserves, teamSizes, lockedMap));
  }

  return { solution: { teams, reserves }, lockedConflicts: conflicts };
}

function reconcileSolution(
  teams: string[][],
  reserves: string[],
  teamSizes: number[],
  lockedMap: LockedMap,
): string[] {
  const conflicts: string[] = [];
  // Ensure team sizes match targets by moving non-locked players.
  for (let t = 0; t < teams.length; t++) {
    const team = teams[t];
    const target = teamSizes[t] ?? 0;
    if (!team) continue;
    // Too many: move non-locked to reserves.
    while (team.length > target) {
      let idx = team.findIndex((id) => !lockedMap.has(id));
      if (idx === -1) {
        // All locked - force move the last locked player to produce a valid solution.
        idx = team.length - 1;
        const forced = team[idx];
        if (forced !== undefined) {
          conflicts.push(
            `Jogador travado ${forced} foi movido para reserva porque a equipe ${t} excede a capacidade; melhor solução válida aplicada.`,
          );
          // Break the lock to prevent oscillation; solution validity wins.
          lockedMap.delete(forced);
        }
      }
      const [removed] = team.splice(idx, 1);
      if (removed !== undefined) reserves.push(removed);
    }
    // Too few: pull from reserves (prefer non-locked reserves).
    while (team.length < target && reserves.length > 0) {
      let reserveIdx = reserves.findIndex((id) => !lockedMap.has(id));
      if (reserveIdx === -1) reserveIdx = 0;
      const [id] = reserves.splice(reserveIdx, 1);
      if (id !== undefined) team.push(id);
    }
  }
  return conflicts;
}

export function repairLocks(
  solution: InternalSolution,
  lockedMap: LockedMap,
  teamSizes: number[],
): string[] {
  const conflicts: string[] = [];
  const teamOf = new Map<string, number>();
  for (let t = 0; t < solution.teams.length; t++) {
    for (const id of solution.teams[t] ?? []) teamOf.set(id, t);
  }
  for (const id of solution.reserves) teamOf.set(id, -1);

  for (const [playerId, lockedTeam] of lockedMap.entries()) {
    const currentTeam = teamOf.get(playerId);
    if (currentTeam === undefined) {
      conflicts.push(`Jogador travado ${playerId} não está na solução; trava ignorada.`);
      continue;
    }
    if (currentTeam === lockedTeam) continue;

    const targetTeam = solution.teams[lockedTeam];
    if (!targetTeam) {
      conflicts.push(
        `Jogador travado ${playerId} aponta para equipe ${lockedTeam} inexistente; trava ignorada.`,
      );
      continue;
    }

    const targetSize = teamSizes[lockedTeam] ?? 0;
    // Ensure target team has room or a non-locked player to swap out.
    if (targetTeam.length < targetSize) {
      // Move player into target team directly.
      removeFromCurrent(solution, playerId, currentTeam);
      targetTeam.push(playerId);
      teamOf.set(playerId, lockedTeam);
      continue;
    }

    // Try to swap with a non-locked player in the target team.
    const swapIdx = targetTeam.findIndex((id) => !lockedMap.has(id));
    if (swapIdx === -1) {
      conflicts.push(
        `Jogador travado ${playerId} não pôde ser colocado na equipe ${lockedTeam} (equipe cheia de travas); melhor solução válida aplicada.`,
      );
      continue;
    }

    const displaced = targetTeam[swapIdx];
    if (displaced === undefined) continue;
    // Place locked player into target.
    targetTeam[swapIdx] = playerId;
    removeFromCurrent(solution, playerId, currentTeam);
    // Put displaced player where the locked player was.
    if (currentTeam === -1) {
      solution.reserves.push(displaced);
    } else {
      const sourceTeam = solution.teams[currentTeam];
      if (sourceTeam) sourceTeam.push(displaced);
    }
    teamOf.set(playerId, lockedTeam);
    teamOf.set(displaced, currentTeam);
  }

  // Ensure team sizes still match targets after repairs.
  conflicts.push(...reconcileSolution(solution.teams, solution.reserves, teamSizes, lockedMap));
  return conflicts;
}

function removeFromCurrent(
  solution: InternalSolution,
  playerId: string,
  currentTeam: number,
): void {
  if (currentTeam === -1) {
    const idx = solution.reserves.indexOf(playerId);
    if (idx !== -1) solution.reserves.splice(idx, 1);
  } else {
    const team = solution.teams[currentTeam];
    if (!team) return;
    const idx = team.indexOf(playerId);
    if (idx !== -1) team.splice(idx, 1);
  }
}

type SwapCandidate = {
  kind: "team-team" | "team-reserve";
  teamA: number;
  indexA: number;
  teamB: number; // -1 for reserve
  indexB: number;
};

function canMovePlayer(lockMap: LockedMap, playerId: string, fromTeam: number): boolean {
  const lockedTeam = lockMap.get(playerId);
  if (lockedTeam === undefined) return true;
  // Locked to this team - cannot move.
  if (lockedTeam === fromTeam) return false;
  // Locked to somewhere else but currently here - shouldn't happen, but block.
  return false;
}

function applySwap(solution: InternalSolution, swap: SwapCandidate): void {
  if (swap.kind === "team-team") {
    const teamA = solution.teams[swap.teamA];
    const teamB = solution.teams[swap.teamB];
    if (!teamA || !teamB) return;
    const a = teamA[swap.indexA];
    const b = teamB[swap.indexB];
    if (a === undefined || b === undefined) return;
    teamA[swap.indexA] = b;
    teamB[swap.indexB] = a;
  } else {
    const team = solution.teams[swap.teamA];
    if (!team) return;
    const a = team[swap.indexA];
    const b = solution.reserves[swap.indexB];
    if (a === undefined || b === undefined) return;
    team[swap.indexA] = b;
    solution.reserves[swap.indexB] = a;
  }
}

function evaluateSwap(
  solution: InternalSolution,
  swap: SwapCandidate,
  playersById: Map<string, DrawPlayer>,
  history: ReturnType<typeof buildHistoryLookup>,
  currentScore: ScoreResult,
): number {
  applySwap(solution, swap);
  const newScore = scoreSolution(solution, playersById, history);
  applySwap(solution, swap); // revert
  return newScore.totalCost - currentScore.totalCost;
}

export function localSearch(
  initial: InternalSolution,
  playersById: Map<string, DrawPlayer>,
  historyPairs: DrawHistoryPair[],
  lockedMap: LockedMap,
  maxIterations: number,
): InternalSolution {
  const history = buildHistoryLookup(historyPairs);
  let current = cloneSolution(initial);
  let currentScore = scoreSolution(current, playersById, history);
  let iterations = 0;

  while (iterations < maxIterations) {
    let bestDelta = 0;
    let bestSwap: SwapCandidate | null = null;

    // Team-team swaps
    for (let t1 = 0; t1 < current.teams.length; t1++) {
      const team1 = current.teams[t1];
      if (!team1) continue;
      for (let t2 = t1 + 1; t2 < current.teams.length; t2++) {
        const team2 = current.teams[t2];
        if (!team2) continue;
        for (let i = 0; i < team1.length; i++) {
          const p1 = team1[i];
          if (p1 === undefined) continue;
          if (!canMovePlayer(lockedMap, p1, t1)) continue;
          for (let j = 0; j < team2.length; j++) {
            const p2 = team2[j];
            if (p2 === undefined) continue;
            if (!canMovePlayer(lockedMap, p2, t2)) continue;
            if (iterations >= maxIterations) break;
            const swap: SwapCandidate = {
              kind: "team-team",
              teamA: t1,
              indexA: i,
              teamB: t2,
              indexB: j,
            };
            const delta = evaluateSwap(current, swap, playersById, history, currentScore);
            iterations++;
            if (delta < bestDelta - 1e-9) {
              bestDelta = delta;
              bestSwap = swap;
            }
          }
          if (iterations >= maxIterations) break;
        }
        if (iterations >= maxIterations) break;
      }
      if (iterations >= maxIterations) break;
    }

    // Team-reserve swaps
    if (iterations < maxIterations) {
      for (let t = 0; t < current.teams.length; t++) {
        const team = current.teams[t];
        if (!team) continue;
        for (let i = 0; i < team.length; i++) {
          const p1 = team[i];
          if (p1 === undefined) continue;
          if (!canMovePlayer(lockedMap, p1, t)) continue;
          for (let r = 0; r < current.reserves.length; r++) {
            const p2 = current.reserves[r];
            if (p2 === undefined) continue;
            // Reserves can't be locked to a team - if locked, they shouldn't be in reserve.
            if (lockedMap.has(p2)) continue;
            if (iterations >= maxIterations) break;
            const swap: SwapCandidate = {
              kind: "team-reserve",
              teamA: t,
              indexA: i,
              teamB: -1,
              indexB: r,
            };
            const delta = evaluateSwap(current, swap, playersById, history, currentScore);
            iterations++;
            if (delta < bestDelta - 1e-9) {
              bestDelta = delta;
              bestSwap = swap;
            }
          }
          if (iterations >= maxIterations) break;
        }
        if (iterations >= maxIterations) break;
      }
    }

    if (!bestSwap || bestDelta >= -1e-9) {
      break;
    }

    applySwap(current, bestSwap);
    currentScore = scoreSolution(current, playersById, history);
  }

  return current;
}

export function optimizeDraw(
  players: DrawPlayer[],
  config: DrawTeamConfig,
  historyPairs: DrawHistoryPair[],
  seed: string,
  maxIterations: number,
  lockedMap: LockedMap,
): BuildResult {
  const { teamSizes } = computeTeamSizes(players.length, config);
  const playersById = buildPlayersById(players);
  const history = buildHistoryLookup(historyPairs);

  const allConflicts: string[] = [];
  let bestSolution: InternalSolution | null = null;
  let bestScore = Infinity;
  const seenKeys = new Set<string>();

  const iterationsPerRun = Math.max(1, Math.floor(maxIterations / INITIAL_SOLUTIONS));
  const runs = maxIterations === 0 ? 1 : INITIAL_SOLUTIONS;

  for (let i = 0; i < runs; i++) {
    const rng = createRng(`${seed}:init:${i}`);
    const built = makeInitialSolution(players, teamSizes, lockedMap, rng);
    for (const c of built.lockedConflicts) {
      if (!allConflicts.includes(c)) allConflicts.push(c);
    }

    const repairedConflicts = repairLocks(built.solution, lockedMap, teamSizes);
    for (const c of repairedConflicts) {
      if (!allConflicts.includes(c)) allConflicts.push(c);
    }

    const key = solutionKey(built.solution);
    // Allow duplicate keys to be searched? No, skip to save budget.
    if (seenKeys.has(key) && i > 0) continue;
    seenKeys.add(key);

    const improved = localSearch(
      built.solution,
      playersById,
      historyPairs,
      lockedMap,
      maxIterations === 0 ? 0 : iterationsPerRun,
    );

    // Final repair pass to guarantee locks.
    const postConflicts = repairLocks(improved, lockedMap, teamSizes);
    for (const c of postConflicts) {
      if (!allConflicts.includes(c)) allConflicts.push(c);
    }

    const score = scoreSolution(improved, playersById, history);
    if (score.totalCost < bestScore) {
      bestScore = score.totalCost;
      bestSolution = improved;
    }
  }

  // Fallback: should not happen, but be safe.
  if (!bestSolution) {
    const rng = createRng(`${seed}:fallback`);
    const built = makeInitialSolution(players, teamSizes, lockedMap, rng);
    bestSolution = built.solution;
  }

  // Ensure deterministic ordering within teams for stable output (doesn't affect cost).
  for (const team of bestSolution.teams) {
    team.sort();
  }
  bestSolution.reserves.sort();

  return { solution: bestSolution, lockedConflicts: allConflicts };
}
