// Deterministic seeded random: the same seed deals the same run, so a
// screenshot pose and a shared run are reproducible.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

export function shuffle(rng, list) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const pick = (rng, list) => list[Math.floor(rng() * list.length)];
