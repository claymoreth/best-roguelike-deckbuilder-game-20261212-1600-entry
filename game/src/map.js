// Branching cathedral map: 3 acts, each 5 columns of choices + a boss landing.
// Nodes link forward to the same row ±1, so every path is a real decision.
export const NODE_META = {
  battle: { icon: '⚔', label: 'Battle' },
  elite: { icon: '♞', label: 'Elite' },
  rest: { icon: '♨', label: 'Rest' },
  shop: { icon: '◎', label: 'Shop' },
  event: { icon: '?', label: 'Event' },
  treasure: { icon: '♛', label: 'Treasure' },
  boss: { icon: '♛', label: 'Boss' },
};
export const ACT_NAMES = ['', 'Act I — The Nave of Embers', 'Act II — The Choir Loft', 'Act III — The Morning Star'];

export function generateActMap(act, rng) {
  const COLS = 5, ROWS = 3;
  const cols = [];
  for (let c = 0; c < COLS; c++) {
    const col = [];
    for (let r = 0; r < ROWS; r++) {
      let type;
      if (c === 0) type = 'battle';
      else if (c === COLS - 1 && r === 1) type = 'rest'; // breather before the boss
      else type = rng.weighted([
        ['battle', 42], ['elite', 13], ['event', 16], ['rest', 11], ['shop', 10], ['treasure', 8],
      ]);
      col.push({ id: `a${act}c${c}r${r}`, act, col: c, row: r, type, next: [], visited: false });
    }
    cols.push(col);
  }
  // Guarantee at least one shop and one elite per act.
  const flat = cols.slice(1, COLS - 1).flat();
  if (!flat.some((n) => n.type === 'shop')) {
    const pool = flat.filter((n) => n.type !== 'elite');
    if (pool.length) rng.pick(pool).type = 'shop';
  }
  if (!flat.some((n) => n.type === 'elite')) {
    const pool = flat.filter((n) => n.type === 'battle' || n.type === 'event');
    if (pool.length) rng.pick(pool).type = 'elite';
  }
  for (let c = 0; c < COLS - 1; c++) {
    for (const node of cols[c]) {
      for (const dr of [-1, 0, 1]) {
        const r2 = node.row + dr;
        if (r2 >= 0 && r2 < ROWS && rng.chance(dr === 0 ? 0.95 : 0.55)) node.next.push(cols[c + 1][r2].id);
      }
      if (!node.next.length) node.next.push(cols[c + 1][node.row].id);
    }
    // Ensure every next-column node is reachable from somewhere.
    for (const nxt of cols[c + 1]) {
      if (!cols[c].some((n) => n.next.includes(nxt.id))) {
        const src = cols[c][Math.max(0, Math.min(ROWS - 1, nxt.row))];
        src.next.push(nxt.id);
      }
    }
  }
  const boss = { id: `a${act}boss`, act, col: COLS, row: 1, type: 'boss', next: [], visited: false };
  for (const node of cols[COLS - 1]) node.next = [boss.id];
  return { cols, boss, nodes: [...cols.flat(), boss] };
}

export function nodeById(map, id) { return map.nodes.find((n) => n.id === id) || null; }

// Nodes the player may enter next: act start = column 0; else current.next.
export function availableNodes(map, currentId) {
  if (!currentId) return map.cols[0];
  const cur = nodeById(map, currentId);
  if (!cur) return map.cols[0];
  return cur.next.map((id) => nodeById(map, id)).filter(Boolean);
}
