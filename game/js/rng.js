// rng.js — one seedable random source for the whole run, so ?seed= replays a run.
let state = 1;

export function seedRng(seed) {
  state = (seed >>> 0) || 1;
}

export function nextRandom() {
  // mulberry32: tiny, fast, good enough for shuffling a deck.
  state = (state + 0x6d2b79f5) >>> 0;
  let t = state;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randInt(lo, hi) {
  return lo + Math.floor(nextRandom() * (hi - lo + 1));
}

export function pick(list) {
  return list[Math.floor(nextRandom() * list.length)];
}

export function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(nextRandom() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function weightedPick(entries) {
  // entries: [[value, weight], ...]
  let total = 0;
  for (const [, w] of entries) total += w;
  let roll = nextRandom() * total;
  for (const [value, w] of entries) {
    roll -= w;
    if (roll <= 0) return value;
  }
  return entries[entries.length - 1][0];
}
