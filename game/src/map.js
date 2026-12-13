// The sea-chart: 8 rows of rooms climbing the reef to the Drowned Bell.
// Row 0 is the shore, row 7 is the boss. Edges only ever climb one row.

export const ROWS = 8;

function nodeType(rng, row, col) {
  if (row === 0) return 'battle';
  if (row === ROWS - 1) return 'boss';
  if (row === ROWS - 2) return col === 1 ? 'rest' : (rng() < 0.5 ? 'rest' : 'battle');
  const roll = rng();
  if (row >= 3 && roll < 0.16) return 'elite';
  if (roll < 0.30) return 'rest';
  if (roll < 0.44) return 'treasure';
  return 'battle';
}

export function generateMap(rng) {
  const rows = [];
  for (let row = 0; row < ROWS; row++) {
    const count = row === ROWS - 1 ? 1 : 3;
    const nodes = [];
    for (let col = 0; col < count; col++) {
      nodes.push({
        id: `${row}-${col}`,
        row, col,
        type: nodeType(rng, row, col),
        // Chart coordinates in a 0..1 box; render.js places them.
        x: count === 1 ? 0.5 : 0.18 + col * 0.32 + (rng() - 0.5) * 0.05,
        y: row / (ROWS - 1),
        next: [],
        done: false,
      });
    }
    rows.push(nodes);
  }
  for (let row = 0; row < ROWS - 1; row++) {
    for (const node of rows[row]) {
      const above = rows[row + 1];
      if (above.length === 1) { node.next = [above[0].id]; continue; }
      const targets = new Set([node.col]);
      if (rng() < 0.55) targets.add(Math.max(0, Math.min(2, node.col + (rng() < 0.5 ? -1 : 1))));
      node.next = [...targets].sort().map((c) => above[c].id);
    }
    // Guarantee every node above is reachable from somewhere below.
    for (const target of rows[row + 1]) {
      const reachable = rows[row].some((n) => n.next.includes(target.id));
      if (!reachable) {
        const nearest = rows[row].reduce((best, n) =>
          Math.abs(n.col - target.col) < Math.abs(best.col - target.col) ? n : best);
        nearest.next = [...new Set([...nearest.next, target.id])].sort();
      }
    }
  }
  return { rows, byId: Object.fromEntries(rows.flat().map((n) => [n.id, n])) };
}

export const NODE_LABELS = {
  battle: 'Tide fight',
  elite: 'Elite — Barnacle Knight',
  rest: 'Sheltered cove (rest)',
  treasure: 'Sunken chest',
  boss: 'The Drowned Bell',
};
