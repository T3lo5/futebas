import { PLAYER_POSITIONS, type PlayerPosition } from "@/domain/players/types";
import type { DrawPlayer, DrawTeamConfig, DrawTeamMetrics } from "./types";

export const ALL_POSITIONS: readonly PlayerPosition[] = PLAYER_POSITIONS;

export function createEmptyPositionCounts(): Record<PlayerPosition, number> {
  return {
    goleiro: 0,
    zagueiro: 0,
    lateral: 0,
    meia: 0,
    atacante: 0,
  };
}

export function computeTeamSizes(
  playerCount: number,
  config: DrawTeamConfig,
): { teamSizes: number[]; reserveCount: number } {
  const { teamCount, playersPerTeam, maxTeamSizeDifference } = config;
  const totalCapacity = teamCount * playersPerTeam;
  let assignable = Math.min(playerCount, totalCapacity);

  // Distribute assignable as evenly as possible across teams.
  const base = Math.floor(assignable / teamCount);
  let remainder = assignable % teamCount;
  const sizes = Array.from({ length: teamCount }, (_, i) => base + (i < remainder ? 1 : 0));

  // Cap each team at playersPerTeam (shouldn't happen given totalCapacity, but defensive).
  for (let i = 0; i < sizes.length; i++) {
    const size = sizes[i] ?? 0;
    if (size > playersPerTeam) {
      assignable -= size - playersPerTeam;
      sizes[i] = playersPerTeam;
    }
  }

  // Enforce maxTeamSizeDifference. If impossible with current assignable, move
  // players from the largest teams to reserves until the constraint holds.
  let changed = true;
  while (changed) {
    changed = false;
    let minSize = Infinity;
    let maxSize = -Infinity;
    let maxIdx = 0;
    for (let i = 0; i < sizes.length; i++) {
      const s = sizes[i] ?? 0;
      if (s < minSize) minSize = s;
      if (s > maxSize) {
        maxSize = s;
        maxIdx = i;
      }
    }
    if (maxSize - minSize > maxTeamSizeDifference) {
      // Remove one player from the largest team to reserves.
      if (maxSize > 0) {
        sizes[maxIdx] = maxSize - 1;
        assignable -= 1;
        changed = true;
      }
    }
  }

  const reserveCount = playerCount - assignable;
  return { teamSizes: sizes, reserveCount };
}

export function teamSizeDifference(teamSizes: number[]): number {
  if (teamSizes.length === 0) return 0;
  let min = Infinity;
  let max = -Infinity;
  for (const s of teamSizes) {
    if (s < min) min = s;
    if (s > max) max = s;
  }
  return max - min;
}

export function buildTeamMetrics(
  teamIndex: number,
  playerIds: string[],
  playersById: Map<string, DrawPlayer>,
): DrawTeamMetrics {
  const positionCounts = createEmptyPositionCounts();
  let skillTotal = 0;
  let goalkeeperCount = 0;

  for (const id of playerIds) {
    const player = playersById.get(id);
    if (!player) continue;
    skillTotal += player.skillRating;
    if (player.isGoalkeeper) goalkeeperCount++;
    positionCounts[player.primaryPosition] += 1;
  }

  const size = playerIds.length;
  return {
    teamIndex,
    playerIds: [...playerIds],
    size,
    skillTotal,
    skillAverage: size > 0 ? skillTotal / size : 0,
    goalkeeperCount,
    positionCounts,
  };
}

export function sum(values: number[]): number {
  let total = 0;
  for (const v of values) total += v;
  return total;
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  return sum(values) / values.length;
}

export function variance(values: number[]): number {
  if (values.length === 0) return 0;
  const avg = mean(values);
  let acc = 0;
  for (const v of values) {
    const d = v - avg;
    acc += d * d;
  }
  return acc / values.length;
}
