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

export function normalizeDrawTeamConfig(config: DrawTeamConfig): DrawTeamConfig {
  const teams = config.teams.map((t, i) => ({
    name: t.name?.trim() || `Time ${i + 1}`,
    targetSize: Math.max(0, Math.floor(t.targetSize)),
  }));
  return {
    teams,
    maxTeamSizeDifference: Math.max(0, Math.floor(config.maxTeamSizeDifference ?? 1)),
    goalkeeperMode: config.goalkeeperMode ?? "line",
  };
}

export function computeTeamSizes(playerCount: number, config: DrawTeamConfig): number[] {
  const normalized = normalizeDrawTeamConfig(config);
  const sizes = normalized.teams.map((t) => t.targetSize);
  const totalCapacity = sizes.reduce((a, b) => a + b, 0);
  if (totalCapacity === 0) return sizes.map(() => 0);
  if (totalCapacity >= playerCount) {
    // Shrink proportionally if over capacity, but keep at least 0 and respect relative targets
    let remaining = playerCount;
    const result = sizes.map(() => 0);
    // first pass: give floor of proportion
    const shares = sizes.map((s) => (s / totalCapacity) * playerCount);
    for (let i = 0; i < sizes.length; i++) {
      result[i] = Math.min(sizes[i]!, Math.floor(shares[i]!));
    }
    remaining = playerCount - result.reduce((a, b) => a + b, 0);
    // distribute remainder to teams with most fractional share and capacity left
    const order = shares
      .map((s, i) => ({ i, frac: s - Math.floor(s), cap: sizes[i]! - result[i]! }))
      .filter((x) => x.cap > 0)
      .sort((a, b) => b.frac - a.frac || a.i - b.i);
    for (const o of order) {
      if (remaining <= 0) break;
      result[o.i]! += 1;
      remaining--;
    }
    // if still remaining (all at cap), distribute to any with cap
    for (let i = 0; i < result.length && remaining > 0; i++) {
      while (remaining > 0 && result[i]! < sizes[i]!) {
        result[i]! += 1;
        remaining--;
      }
    }
    return result;
  }
  // Under capacity: fill targets, extras become reserves (handled by caller)
  return sizes;
}

export function mean(values: number[]): number {
  if (values.length === 0) return 0;
  let s = 0;
  for (const v of values) s += v;
  return s / values.length;
}

export function variance(values: number[]): number {
  if (values.length === 0) return 0;
  const m = mean(values);
  let acc = 0;
  for (const v of values) {
    const d = v - m;
    acc += d * d;
  }
  return acc / values.length;
}

export function buildTeamMetrics(
  teamIndex: number,
  playerIds: string[],
  playersById: Map<string, DrawPlayer>,
  teamName?: string,
): DrawTeamMetrics {
  const positionCount = createEmptyPositionCounts();
  let goalkeeperCount = 0;
  let skillSum = 0;
  let ratingCount = 0;

  for (const pid of playerIds) {
    const p = playersById.get(pid);
    if (!p) continue;
    if (p.primaryPosition) positionCount[p.primaryPosition] += 1;
    if (p.isGoalkeeper) goalkeeperCount += 1;
    const rating = p.skillRating;
    if (typeof rating === "number" && !Number.isNaN(rating)) {
      skillSum += rating;
      ratingCount += 1;
    }
  }

  const skillAverage = ratingCount > 0 ? skillSum / ratingCount : 0;
  return {
    teamIndex,
    name: teamName ?? `Time ${teamIndex + 1}`,
    size: playerIds.length,
    skillTotal: skillSum,
    skillAverage,
    skillSum,
    avgSkill: skillAverage,
    goalkeeperCount,
    positionCount,
  };
}

export function buildPlayersById(players: DrawPlayer[]): Map<string, DrawPlayer> {
  return new Map(players.map((p) => [p.id, p]));
}

export function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}
