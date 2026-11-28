// A tiny deterministic generator (mulberry32). The same seed builds the same run on
// every machine, so a screenshot query and a real playthrough share one layout, and a
// run can be replayed exactly by naming its seed.

export function makeRng(seed) {
  let state = (seed >>> 0) || 0x9e3779b9;
  return function random() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Parse ?seed= from a query string; fall back to 1 when it is missing or not a number. */
export function seedFromQuery(search) {
  const value = Number(new URLSearchParams(search).get('seed'));
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 1;
}
