import type { DrawHistoryPair } from "./types";

export type PairKey = string;

export function makePairKey(a: string, b: string): PairKey {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

export type HistoryLookup = {
  get: (a: string, b: string) => DrawHistoryPair | undefined;
  getPairPenalty: (a: string, b: string) => number;
};

const RECENCY_WEIGHT = 1.5;
const BASE_WEIGHT = 1.0;

function penaltyFor(pair: DrawHistoryPair | undefined): number {
  if (!pair) return 0;
  const base = pair.gamesTogether * BASE_WEIGHT;
  const recency = pair.lastPlayedRoundIndex <= 1 ? RECENCY_WEIGHT : pair.lastPlayedRoundIndex <= 3 ? 0.75 : 0.25;
  const raw = base * (1 + recency);
  return raw;
}

export function buildHistoryLookup(pairs: DrawHistoryPair[]): HistoryLookup {
  const map = new Map<PairKey, DrawHistoryPair>();
  for (const pair of pairs) {
    const key = makePairKey(pair.playerA, pair.playerB);
    const existing = map.get(key);
    if (!existing || pair.gamesTogether > existing.gamesTogether) {
      map.set(key, pair);
    }
  }
  return {
    get: (a, b) => map.get(makePairKey(a, b)),
    getPairPenalty: (a, b) => penaltyFor(map.get(makePairKey(a, b))),
  };
}

export function pairRepetitionPenalty(a: string, b: string, history: HistoryLookup): number {
  return history.getPairPenalty(a, b);
}
