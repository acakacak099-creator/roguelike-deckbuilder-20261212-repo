// Branching room map: FLOORS rows, each row 2-4 rooms, edges to the row above.
// Room kinds: battle, elite, rest, shop, event, treasure, boss.
import { FLOORS } from './config.js';

const KIND_ICON = { battle: '⚔️', elite: '💀', rest: '🔥', shop: '🛒', event: '❓', treasure: '🎁', boss: '🐉' };
const KIND_LABEL = { battle: 'Battle', elite: 'Elite', rest: 'Rest', shop: 'Shop', event: 'Mystery', treasure: 'Treasure', boss: 'BOSS' };
export const kindIcon = (k) => KIND_ICON[k];
export const kindLabel = (k) => KIND_LABEL[k];

function rollKind(rng, floor) {
  if (floor === 1) return 'battle';
  if (floor === FLOORS - 1) return 'rest'; // breather before the boss
  return rng.weighted([[46, 'battle'], [12, 'elite'], [14, 'event'], [10, 'rest'], [9, 'shop'], [9, 'treasure']]);
}

export function generateMap(rng) {
  const rows = [];
  for (let floor = 1; floor <= FLOORS; floor++) {
    const count = floor === FLOORS ? 1 : rng.int(2, 4);
    const row = [];
    for (let i = 0; i < count; i++) {
      row.push({
        id: `${floor}-${i}`, floor, index: i,
        kind: floor === FLOORS ? 'boss' : rollKind(rng, floor),
        x: count === 1 ? 0.5 : 0.14 + (0.72 * i) / (count - 1) + rng.next() * 0.04 - 0.02,
        next: [], done: false,
      });
    }
    rows.push(row);
  }
  // Connect each room to 1-2 rooms above; guarantee every upper room is reachable.
  for (let f = 0; f < rows.length - 1; f++) {
    const lower = rows[f], upper = rows[f + 1];
    for (const node of lower) {
      const sorted = [...upper].sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.45)) node.next.push(sorted[1].id);
    }
    for (const up of upper) {
      if (!lower.some((n) => n.next.includes(up.id))) {
        const nearest = [...lower].sort((a, b) => Math.abs(a.x - up.x) - Math.abs(b.x - up.x))[0];
        nearest.next.push(up.id);
      }
    }
    for (const node of lower) node.next = [...new Set(node.next)];
  }
  return rows;
}

export function nodeById(rows, id) {
  for (const row of rows) for (const n of row) if (n.id === id) return n;
  return null;
}
