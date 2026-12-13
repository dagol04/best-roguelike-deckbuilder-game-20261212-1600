// map.js — the branching chart of the drowned vault: rows of rooms the
// diver picks a path through, ending at the boss chamber that ends the run.

export const NODE_TYPES = {
  fight: { glyph: '⚔️', label: 'Fight', blurb: 'A tenant of the vault objects to your salvage.' },
  elite: { glyph: '☠️', label: 'Elite', blurb: 'Something old and armed. Drops a relic.' },
  rest: { glyph: '🔥', label: 'Air Pocket', blurb: 'Rest to heal, or tinker to upgrade a card.' },
  shop: { glyph: '⬢', label: 'Salvage Shop', blurb: 'A crab with a till. Spend gold on cards.' },
  event: { glyph: '❓', label: 'Strange Current', blurb: 'The water here remembers things.' },
  treasure: { glyph: '🎁', label: 'Sunken Cache', blurb: 'A chest nobody came back for.' },
  boss: { glyph: '🐙', label: 'BOSS', blurb: 'The Mother of Anchors keeps the final ledger.' },
};

export const MAP_ROWS = 8; // fight rows before the boss chamber

// Builds rows bottom-to-top in data; render flips them so the diver
// starts at the bottom of the chart and descends toward the boss on top.
export function generateMap(randInt, weightedPick) {
  const rows = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    const width = r === 0 ? 3 : randInt(3, 4);
    const row = [];
    for (let c = 0; c < width; c++) {
      row.push({ row: r, col: c, type: rollNodeType(r, weightedPick), next: [], visited: false });
    }
    rows.push(row);
  }
  // Wire each room to 1-2 rooms in the row above, near its own column,
  // then repair any orphan so every room is reachable from below.
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    const above = rows[r + 1];
    for (const node of rows[r]) {
      const centre = Math.round((node.col / Math.max(1, rows[r].length - 1)) * (above.length - 1));
      const targets = new Set([centre]);
      if (randInt(1, 10) <= 6) {
        const drift = randInt(-1, 1);
        const t = Math.min(above.length - 1, Math.max(0, centre + drift));
        targets.add(t);
      }
      node.next = [...targets].sort((a, b) => a - b);
    }
    for (let c = 0; c < above.length; c++) {
      if (!rows[r].some((n) => n.next.includes(c))) {
        const nearest = rows[r].reduce((best, n) =>
          Math.abs(n.col - c) < Math.abs(best.col - c) ? n : best, rows[r][0]);
        nearest.next = [...new Set([...nearest.next, c])].sort((a, b) => a - b);
      }
    }
  }
  const boss = { row: MAP_ROWS, col: 0, type: 'boss', next: [], visited: false };
  for (const node of rows[MAP_ROWS - 1]) node.next = [0];
  return { rows, boss };
}

function rollNodeType(row, weightedPick) {
  if (row === 0) return 'fight';
  if (row === MAP_ROWS - 1) {
    // One last breath before the boss — mostly rest, never forced.
    return weightedPick([['rest', 55], ['shop', 25], ['fight', 20]]);
  }
  if (row === 3) return weightedPick([['treasure', 4], ['event', 3], ['fight', 3]]);
  return weightedPick([
    ['fight', 50], ['event', 16], ['rest', 10], ['shop', 10], ['elite', 14],
  ]);
}

// Rooms the diver may enter right now: the whole first row at the start,
// otherwise the outgoing edges of the room they are standing in.
export function availableNodes(map, current) {
  if (!current) return map.rows[0].slice();
  if (current.row === MAP_ROWS) return [];
  const nextRow = current.row + 1 === MAP_ROWS ? [map.boss] : map.rows[current.row + 1];
  return current.next.map((c) => nextRow[c]).filter(Boolean);
}

export function nodePosition(map, node) {
  // Percent coordinates inside the map board; boss centred at the top.
  if (node.type === 'boss') return { x: 50, y: 6 };
  const width = map.rows[node.row].length;
  const x = width === 1 ? 50 : 10 + (node.col / (width - 1)) * 80;
  const y = 94 - (node.row / MAP_ROWS) * 81;
  return { x, y };
}
