/**
 * Deterministic PRNG utilities for the draw algorithm.
 * Uses xmur3 for string hashing and mulberry32 for generation.
 * No Math.random — same seed always produces the same sequence.
 */

export type Rng = () => number; // returns float in [0, 1)

function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return h >>> 0;
  };
}

function mulberry32(a: number): Rng {
  let state = a >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRng(seed: string): Rng {
  const seedFn = xmur3(seed);
  // Mix a few words from the hash for better seed quality.
  const a = seedFn();
  const b = seedFn();
  const c = seedFn();
  const d = seedFn();
  const mixed = (a ^ b ^ c ^ d) >>> 0;
  return mulberry32(mixed);
}

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j] as T;
    arr[j] = tmp as T;
  }
  return arr;
}

export function pickIndex(length: number, rng: Rng): number {
  if (length <= 0) {
    throw new Error("pickIndex: length must be > 0");
  }
  return Math.floor(rng() * length);
}
