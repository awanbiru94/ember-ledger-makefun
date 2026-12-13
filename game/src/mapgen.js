// The burning library as a branching map of rooms: eight rows of choices
// that end at the Archivist. Every route is a different run.
import { MAP_ROWS } from './config.js';
import { pick } from './random.js';

export function generateMap(rng) {
  const rows = [];
  for (let row = 0; row < MAP_ROWS; row++) {
    if (row === MAP_ROWS - 1) {
      rows.push([{ row, col: 1.5, kind: 'boss', next: [], visited: false }]);
      continue;
    }
    const count = row === 0 ? 3 : 3 + Math.floor(rng() * 2);
    const nodes = [];
    for (let col = 0; col < count; col++) {
      let kind = 'battle';
      if (row === MAP_ROWS - 2) kind = 'rest';
      else if (row > 0) {
        const roll = rng();
        kind = roll < 0.52 ? 'battle' : roll < 0.66 ? 'elite' : roll < 0.78 ? 'rest'
          : roll < 0.9 ? 'shop' : 'treasure';
      }
      nodes.push({ row, col, kind, next: [], visited: false });
    }
    rows.push(nodes);
  }
  // Wire each node to one or two nodes in the next row (nearest columns),
  // then guarantee every next-row node has at least one way in.
  for (let row = 0; row < MAP_ROWS - 1; row++) {
    const here = rows[row], next = rows[row + 1];
    for (const node of here) {
      const sorted = [...next].sort((a, b) =>
        Math.abs(a.col / Math.max(1, next.length - 1) - node.col / Math.max(1, here.length - 1)) -
        Math.abs(b.col / Math.max(1, next.length - 1) - node.col / Math.max(1, here.length - 1)));
      node.next = [sorted[0]];
      if (sorted[1] && rng() < 0.55) node.next.push(sorted[1]);
    }
    for (const target of next) {
      if (!here.some((n) => n.next.includes(target))) {
        pick(rng, here).next.push(target);
      }
    }
  }
  return rows;
}

export function reachableNodes(map, current) {
  if (!current) return map[0];
  return current.next;
}
