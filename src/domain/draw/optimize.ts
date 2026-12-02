import type { DrawPlayer, DrawTeamConfig } from "./types";
import { createRng, shuffle, type Rng } from "./random";
import { buildHistoryLookup } from "./history";
import {
  buildPlayersById,
  scoreSolution,
  type InternalSolution,
  type ScoreResult,
} from "./scoring";

export const DEFAULT_MAX_ITERATIONS = 2000;
const INITIAL_SOLUTIONS = 8;

export type LockedMap = Map<string, number>;

export function buildLockedMap(
  lockedAssignments: Array<{ playerId: string; teamIndex: number }> | undefined,
  playerIds: Set<string>,
  teamCount: number,
): { lockedMap: LockedMap; conflicts: string[] } {
  const lockedMap: LockedMap = new Map();
  const conflicts: string[] = [];
  for (const lock of lockedAssignments ?? []) {
    if (!playerIds.has(lock.playerId)) {
      conflicts.push(`Jogador travado ${lock.playerId} não está na lista da rodada.`);
      continue;
    }
    if (lock.teamIndex < 0 || lock.teamIndex >= teamCount) {
      conflicts.push(
        `Jogador travado ${lock.playerId} aponta para time inexistente (${lock.teamIndex}).`,
      );
      continue;
    }
    if (lockedMap.has(lock.playerId)) {
      conflicts.push(`Jogador travado ${lock.playerId} duplicado; usando a primeira trava.`);
      continue;
    }
    lockedMap.set(lock.playerId, lock.teamIndex);
  }
  return { lockedMap, conflicts };
}

export function isLocked(lockedMap: LockedMap, playerId: string): boolean {
  return lockedMap.has(playerId);
}

// (reserved for future use)

export function buildInitialSolution(
  playerIds: string[],
  teamCount: number,
  teamSizes: number[],
  lockedMap: LockedMap,
  rng: Rng,
): { solution: InternalSolution; conflicts: string[] } {
  const conflicts: string[] = [];
  const teams: string[][] = Array.from({ length: teamCount }, () => []);
  const reserves: string[] = [];
  const placed = new Set<string>();

  const lockedPerTeam = Array.from({ length: teamCount }, () => 0);
  for (const [, teamIndex] of lockedMap.entries()) {
    lockedPerTeam[teamIndex] = (lockedPerTeam[teamIndex] ?? 0) + 1;
  }
  for (let i = 0; i < teamCount; i++) {
    const cap = teamSizes[i] ?? 0;
    if ((lockedPerTeam[i] ?? 0) > cap) {
      conflicts.push(
        `Time ${i + 1} tem mais travados do que a capacidade configurada; excesso irá para reservas.`,
      );
    }
  }

  for (const [pid, teamIndex] of lockedMap.entries()) {
    const cap = teamSizes[teamIndex] ?? 0;
    const team = teams[teamIndex];
    if (!team) continue;
    if (team.length < cap) {
      team.push(pid);
      placed.add(pid);
    } else {
      reserves.push(pid);
      placed.add(pid);
    }
  }

  const unlocked = playerIds.filter((id) => !placed.has(id));
  shuffle(unlocked, rng);

  const teamOrder = Array.from({ length: teamCount }, (_, i) => i);
  shuffle(teamOrder, rng);
  let ti = 0;
  for (const pid of unlocked) {
    let placedNow = false;
    for (let attempt = 0; attempt < teamCount; attempt++) {
      const idx = teamOrder[(ti + attempt) % teamCount] ?? 0;
      const team = teams[idx];
      const cap = teamSizes[idx] ?? 0;
      if (team && team.length < cap) {
        team.push(pid);
        placedNow = true;
        ti = (idx + 1) % teamCount;
        break;
      }
    }
    if (!placedNow) reserves.push(pid);
  }

  // Ensure deterministic order inside teams? no, keep as placed
  return { solution: { teams, reserves }, conflicts };
}

function cloneSolution(s: InternalSolution): InternalSolution {
  return { teams: s.teams.map((t) => [...t]), reserves: [...s.reserves] };
}

function randomInt(rng: Rng, maxExclusive: number): number {
  return Math.floor(rng() * maxExclusive);
}

function moveReserveToTeam(
  solution: InternalSolution,
  lockedMap: LockedMap,
  teamSizes: number[],
  rng: Rng,
): InternalSolution | null {
  if (solution.reserves.length === 0) return null;
  const reserveIdx = randomInt(rng, solution.reserves.length);
  const playerId = solution.reserves[reserveIdx];
  if (!playerId || isLocked(lockedMap, playerId)) return null;
  const teamCount = solution.teams.length;
  const candidates = Array.from({ length: teamCount }, (_, i) => i).filter(
    (i) => (solution.teams[i]?.length ?? 0) < (teamSizes[i] ?? 0),
  );
  if (candidates.length === 0) return null;
  const teamIndex = candidates[randomInt(rng, candidates.length)] ?? 0;
  const next = cloneSolution(solution);
  next.reserves.splice(reserveIdx, 1);
  next.teams[teamIndex]?.push(playerId);
  return next;
}

function swapBetweenTeams(
  solution: InternalSolution,
  lockedMap: LockedMap,
  rng: Rng,
): InternalSolution | null {
  const teamCount = solution.teams.length;
  if (teamCount < 2) return null;
  const tA = randomInt(rng, teamCount);
  let tB = randomInt(rng, teamCount);
  if (tA === tB) tB = (tB + 1) % teamCount;
  const teamA = solution.teams[tA];
  const teamB = solution.teams[tB];
  if (!teamA || !teamB || teamA.length === 0 || teamB.length === 0) return null;
  const iA = randomInt(rng, teamA.length);
  const iB = randomInt(rng, teamB.length);
  const pA = teamA[iA];
  const pB = teamB[iB];
  if (!pA || !pB) return null;
  if (isLocked(lockedMap, pA) || isLocked(lockedMap, pB)) return null;
  const next = cloneSolution(solution);
  const nA = next.teams[tA];
  const nB = next.teams[tB];
  if (!nA || !nB) return null;
  nA[iA] = pB;
  nB[iB] = pA;
  return next;
}

function moveTeamToReserve(
  solution: InternalSolution,
  lockedMap: LockedMap,
  rng: Rng,
): InternalSolution | null {
  const teamCount = solution.teams.length;
  if (teamCount === 0) return null;
  const t = randomInt(rng, teamCount);
  const team = solution.teams[t];
  if (!team || team.length === 0) return null;
  const idx = randomInt(rng, team.length);
  const pid = team[idx];
  if (!pid || isLocked(lockedMap, pid)) return null;
  const next = cloneSolution(solution);
  next.teams[t]?.splice(idx, 1);
  next.reserves.push(pid);
  return next;
}

function generateNeighbor(
  solution: InternalSolution,
  lockedMap: LockedMap,
  teamSizes: number[],
  rng: Rng,
): InternalSolution | null {
  const roll = rng();
  if (roll < 0.4) return swapBetweenTeams(solution, lockedMap, rng);
  if (roll < 0.7) return moveReserveToTeam(solution, lockedMap, teamSizes, rng) ?? swapBetweenTeams(solution, lockedMap, rng);
  return moveTeamToReserve(solution, lockedMap, rng) ?? swapBetweenTeams(solution, lockedMap, rng);
}

export function optimizeDraw(input: {
  players: DrawPlayer[];
  teamCount: number;
  teamSizes: number[];
  lockedMap: LockedMap;
  history: ReturnType<typeof buildHistoryLookup> | undefined;
  maxIterations: number;
  seed: string;
  config: DrawTeamConfig;
}): { solution: InternalSolution; score: ScoreResult; lockConflicts: string[] } {
  const { players, teamCount, teamSizes, lockedMap, history, maxIterations, seed, config } = input;
  const rng = createRng(seed);
  const playerIds = players.map((p) => p.id);
  const playersById = buildPlayersById(players);

  let bestSolution: InternalSolution | null = null;
  let bestScore: ScoreResult | null = null;
  let allConflicts: string[] = [];

  for (let s = 0; s < INITIAL_SOLUTIONS; s++) {
    const { solution: initial, conflicts } = buildInitialSolution(
      playerIds,
      teamCount,
      teamSizes,
      lockedMap,
      rng,
    );
    if (s === 0) allConflicts = conflicts;
    let current = initial;
    let currentScore = scoreSolution(current, playersById, history, config);

    for (let i = 0; i < maxIterations; i++) {
      const neighbor = generateNeighbor(current, lockedMap, teamSizes, rng);
      if (!neighbor) continue;
      const neighborScore = scoreSolution(neighbor, playersById, history, config);
      if (neighborScore.totalCost <= currentScore.totalCost) {
        current = neighbor;
        currentScore = neighborScore;
      }
    }

    if (!bestScore || currentScore.totalCost < bestScore.totalCost) {
      bestSolution = current;
      bestScore = currentScore;
    }
  }

  if (!bestSolution || !bestScore) {
    const { solution, conflicts } = buildInitialSolution(playerIds, teamCount, teamSizes, lockedMap, rng);
    return { solution, score: scoreSolution(solution, playersById, history, config), lockConflicts: conflicts };
  }

  return { solution: bestSolution, score: bestScore, lockConflicts: allConflicts };
}
