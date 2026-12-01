// Marks the Labyrinth areas of a phase's map (doc 17, "Labyrinth areas").
import type RNG from '../../core/rng';
import {
  CHALLENGES,
  type Cell,
  type LayerMap,
  type MapNode,
  REWARDS,
  objectivesFor,
} from '../graph';
import type { MapRollContext } from './index';

/**
 * The columns each phase offers a Labyrinth in, counting from 0: phase 1's
 * columns 2 to 4, phase 2's 1 to 4 and phase 3's 1 to 3. Never phase 1's
 * first column, the run's first depth.
 */
export const LABYRINTH_COLUMNS: readonly (readonly number[])[] = [
  [1, 2, 3],
  [0, 1, 2, 3],
  [0, 1, 2],
];

/** The two choices of a Labyrinth column: the rows of the Labyrinth and of the fight beside it. */
export interface Pair {
  column: number;
  labyrinth: number;
  fight: number;
}

const isFight = (node: MapNode | undefined): boolean =>
  node !== undefined &&
  (node.kind === 'combat' || node.kind === 'elite') &&
  node.objective !== undefined;

// The rows of a column holding a fight area of a kind
function rowsOf(nodes: readonly MapNode[], kind: 'combat' | 'elite'): number[] {
  const rows: number[] = [];
  for (const [row, node] of nodes.entries()) {
    if (node.kind === kind && node.objective) {
      rows.push(row);
    }
  }
  return rows;
}

// The pairs a column can make: two rooms in neighbouring rows, both fights
function pairsIn(nodes: readonly MapNode[]): [number, number][] {
  const pairs: [number, number][] = [];
  for (let row = 0; row + 1 < nodes.length; row++) {
    if (isFight(nodes[row]) && isFight(nodes[row + 1])) {
      pairs.push([row, row + 1]);
    }
  }
  return pairs;
}

// How far from a room a fight added beside it may stand, in steps on the plan
const FREE_REACH = 3;

// The cells a map's rooms and its start already hold
function takenCells(map: LayerMap): Set<string> {
  const taken = new Set<string>([`${map.start.x},${map.start.y}`, '-1,0']);
  for (const node of map.columns.flat()) {
    taken.add(`${node.cell.x},${node.cell.y}`);
  }
  return taken;
}

// A free cell beside a room on the plan, drawn from those that are, or none
function freeBeside(rng: RNG, map: LayerMap, cell: Cell): Cell | null {
  const taken = takenCells(map);
  // The nearest free cells: beside the room, else within 2 or 3 steps of it
  for (let reach = 1; reach <= FREE_REACH; reach++) {
    const around: Cell[] = [];
    for (let dx = -reach; dx <= reach; dx++) {
      for (let dy = -reach; dy <= reach; dy++) {
        const next = { x: cell.x + dx, y: cell.y + dy };
        if (Math.abs(dx) + Math.abs(dy) === reach && !taken.has(`${next.x},${next.y}`)) {
          around.push(next);
        }
      }
    }
    if (around.length > 0) {
      return around[rng.int(0, around.length - 1)];
    }
  }
  return null;
}

/**
 * Adds a plain Fight area just after a room in its column, for a Labyrinth
 * with no fight beside it. It takes a free cell beside the room and the same
 * exits, draws its objective, challenge and reward as a fight of the phase
 * does, and gets its encounter from the roll that follows. Returns its row,
 * or null where the plan has no free cell or the column has no room for it.
 */
function addFightAfter(
  rng: RNG,
  map: LayerMap,
  column: number,
  row: number,
  phase: number,
): number | null {
  const nodes = map.columns[column];
  // Three rooms is the most a column holds, and the first column's roads
  // come from one Waystation
  if (nodes.length >= 3 || column === 0) {
    return null;
  }
  const cell = freeBeside(rng, map, nodes[row].cell);
  if (!cell) {
    return null;
  }
  const at = row + 1;
  for (const [i, node] of nodes.entries()) {
    if (i >= at) {
      node.row = i + 1;
    }
  }
  for (const before of map.columns[column - 1]) {
    before.next = before.next.map((r) => (r >= at ? r + 1 : r));
  }
  const objective = rng.pick(objectivesFor(phase));
  nodes.splice(at, 0, {
    row: at,
    kind: 'combat',
    objective,
    reward: rng.pick(REWARDS),
    challenge: rng.pick(CHALLENGES[objective]),
    mutators: [],
    next: [...nodes[row].next],
    cell,
  });
  return at;
}

// With no two fights side by side, a Fight area is added beside the room that
// turns: a plain Fight area, else an Elite area, else an Event, which the map
// still lays and event-nodes removes. Null where none can turn or none fits.
function pairWithAddedFight(rng: RNG, map: LayerMap, column: number, phase: number): Pair | null {
  const nodes = map.columns[column];
  const events = [...nodes.entries()].filter(([, n]) => n.kind === 'event').map(([row]) => row);
  // An Event beside a fight turns and pairs with it, with nothing added
  const beside = events.filter((row) => isFight(nodes[row - 1]) || isFight(nodes[row + 1]));
  if (beside.length > 0) {
    const labyrinth = beside[rng.int(0, beside.length - 1)];
    return {
      column,
      labyrinth,
      fight: isFight(nodes[labyrinth - 1]) ? labyrinth - 1 : labyrinth + 1,
    };
  }
  let rows = rowsOf(nodes, 'combat');
  if (rows.length === 0) {
    rows = rowsOf(nodes, 'elite');
  }
  if (rows.length === 0) {
    rows = events;
  }
  if (rows.length === 0) {
    return null;
  }
  const labyrinth = rows[rng.int(0, rows.length - 1)];
  const fight = addFightAfter(rng, map, column, labyrinth, phase);
  return fight === null ? null : { column, labyrinth, fight };
}

// Gives every area before the column an exit to both rooms of the pair, in row order
function joinRoads(map: LayerMap, pair: Pair): void {
  if (pair.column === 0) {
    // The Waystation or Guild House leads to every area of the first column
    return;
  }
  for (const before of map.columns[pair.column - 1]) {
    for (const row of [pair.labyrinth, pair.fight]) {
      if (!before.next.includes(row)) {
        before.next.push(row);
      }
    }
    before.next.sort((a, b) => a - b);
  }
}

/**
 * Marks one pair in each Labyrinth column. The choice is Aghanim's: a
 * Labyrinth area stands beside a fight area, in neighbouring rows of the same
 * column, and every road into either one enters both. Every area before the
 * column gets an exit to both, so a path always meets the choice and can take
 * the fight instead. A room with one exit on the plan gets a second, which may
 * lead to a room that is not beside it on the plan.
 *
 * The pair is drawn from the neighbouring fights of the column, and the
 * Labyrinth is the plain Fight area of the two (a coin decides when both are
 * plain, or both Elite). The Labyrinth drops its objective, challenge and
 * mutators and keeps the road reward. It gets its encounter, and so its look,
 * from the encounter roll that follows. A column with no two fights in
 * neighbouring rows, which the Camps, Events and Towns of the map still make,
 * gets a plain Fight area added beside a room that can turn (`addFightAfter`):
 * a Fight, Elite or Event area. With none to turn, or no room for one more, it
 * gets none.
 */
export function markLabyrinths(rng: RNG, map: LayerMap, phase: number): Pair[] {
  const marked: Pair[] = [];
  const columns = LABYRINTH_COLUMNS[Math.min(phase, LABYRINTH_COLUMNS.length - 1)];
  for (const c of columns) {
    const nodes = map.columns[c];
    if (c >= map.columns.length - 1 || nodes.at(0)?.kind === 'boss') {
      continue;
    }
    // Step 1: the pairs the column can make. With none, a fight is added
    // beside a room that can turn: a plain Fight area, else an Elite area.
    const pairs = pairsIn(nodes);
    let pair: Pair;
    if (pairs.length > 0) {
      // Step 2: draw the pair and which of the two is the Labyrinth
      const [a, b] = pairs[rng.int(0, pairs.length - 1)];
      const coin = rng.chance(0.5);
      let labyrinth = coin ? a : b;
      // A plain Fight area turns before an Elite area
      if (nodes[a].kind !== nodes[b].kind) {
        labyrinth = nodes[a].kind === 'combat' ? a : b;
      }
      pair = { column: c, labyrinth, fight: labyrinth === a ? b : a };
    } else {
      const made = pairWithAddedFight(rng, map, c, phase);
      if (!made) {
        continue;
      }
      pair = made;
    }
    // Step 3: the Labyrinth turns, and every road enters both rooms
    const node = nodes[pair.labyrinth];
    node.reward ??= rng.pick(REWARDS);
    node.kind = 'labyrinth';
    delete node.objective;
    delete node.challenge;
    delete node.mutators;
    joinRoads(map, pair);
    marked.push(pair);
  }
  return marked;
}

/** The map roll: the Labyrinth marks, before the encounter roll that gives them their look. */
export default function rollLabyrinth(rng: RNG, map: LayerMap, ctx: MapRollContext): void {
  markLabyrinths(rng, map, ctx.phase);
}
