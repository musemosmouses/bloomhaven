// A small seeded random number generator (mulberry32): the same seed gives
// the same weather, prices, pests and star harvests, which is what makes the
// screenshot scenes repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh generator that skips `n` draws of `random`, for a fixed offset. */
export function forkRandom(seed, n) {
  const random = createRandom(seed);
  for (let i = 0; i < n; i += 1) random();
  return random;
}
