import type { DrawHistoryPair } from "./types";

export type PairKey = string;

export function makePairKey(a: string, b: string): PairKey {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export type HistoryLookup = {
  get: (a: string, b: string) => DrawHistoryPair | undefined;
};

export function buildHistoryLookup(pairs: DrawHistoryPair[]): HistoryLookup {
  const map = new Map<PairKey, DrawHistoryPair>();
  for (const pair of pairs) {
    const key = makePairKey(pair.playerAId, pair.playerBId);
    // If duplicate keys exist, keep the one with more information (higher opportunities).
    const existing = map.get(key);
    if (!existing || pair.opportunitiesTogether > existing.opportunitiesTogether) {
      map.set(key, pair);
    }
  }
  return {
    get: (a: string, b: string) => map.get(makePairKey(a, b)),
  };
}

/**
 * Penalty for placing two players on the same team given their history.
 *
 * - If no history pair exists, penalty is 0.
 * - timesTogether contributes as a base repetition signal.
 * - timesTogetherRecent is weighted more heavily to prioritize recency.
 * - Normalized by opportunitiesTogether when > 0 so pairs that were rarely
 *   eligible together are not over-penalized compared to frequent pairs.
 */
export const HISTORY_RECENCY_WEIGHT = 1.5;
export const HISTORY_BASE_WEIGHT = 1.0;

export function pairRepetitionPenalty(a: string, b: string, history: HistoryLookup): number {
  const pair = history.get(a, b);
  if (!pair) return 0;

  const base = pair.timesTogether * HISTORY_BASE_WEIGHT;
  const recent = pair.timesTogetherRecent * HISTORY_RECENCY_WEIGHT;
  const raw = base + recent;

  if (raw <= 0) return 0;
  if (pair.opportunitiesTogether > 0) {
    return raw / pair.opportunitiesTogether;
  }
  // Missing/zero opportunities: degrade safely by using a dampened raw value.
  // We cap the denominator at 1 to avoid inflation while still reflecting repetition.
  return raw / Math.max(1, pair.timesTogether);
}
