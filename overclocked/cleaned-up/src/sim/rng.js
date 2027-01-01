/**
 * Deterministic seeded PRNG (Mulberry32) for reproducible runs and headless Node balance sims.
 * PURE JS — ZERO DOM/Three.js imports.
 */

export function createRng(seed = 1337) {
  let state = (seed >>> 0) || 1;

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  return {
    next,
    range(min, max) {
      return min + next() * (max - min);
    },
    int(min, maxInclusive) {
      return Math.floor(min + next() * (maxInclusive - min + 1));
    },
    chance(prob) {
      return next() < prob;
    },
    pick(arr) {
      if (!arr || arr.length === 0) return undefined;
      return arr[Math.floor(next() * arr.length)];
    },
    getSeed() {
      return state;
    },
    setSeed(newSeed) {
      state = (newSeed >>> 0) || 1;
    },
  };
}

export class SeededRNG {
  constructor(seed = 1337) {
    this._rng = createRng(seed);
  }
  next() { return this._rng.next(); }
  range(min, max) { return this._rng.range(min, max); }
  int(min, maxInclusive) { return this._rng.int(min, maxInclusive); }
  chance(prob) { return this._rng.chance(prob); }
  pick(arr) { return this._rng.pick(arr); }
  getSeed() { return this._rng.getSeed(); }
  setSeed(s) { this._rng.setSeed(s); }
}

export default SeededRNG;
