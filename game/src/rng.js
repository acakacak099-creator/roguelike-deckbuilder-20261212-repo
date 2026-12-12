// Seeded random number generator: one stream drives map, rewards and combat,
// so a seed always produces the same run.
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    chance: (p) => next() < p,
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    shuffle(arr) {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    weighted(entries) { // [[weight, value], ...]
      const total = entries.reduce((s, e) => s + e[0], 0);
      let roll = next() * total;
      for (const [w, v] of entries) { roll -= w; if (roll <= 0) return v; }
      return entries[entries.length - 1][1];
    },
  };
}

export function seedFromQuery() {
  const q = new URLSearchParams(location.search);
  const s = Number(q.get('seed'));
  return Number.isFinite(s) && s > 0 ? Math.floor(s) : Math.floor(Math.random() * 900000) + 100000;
}
