// Rating 3 and up: one more Elite area in each phase's map (doc 18, "Extra Elite").
import type RNG from '../../core/rng';
import { DEFAULT_RATING, parseRating, rulesFor } from '../../game/rating';
import { ALARMABLE, type LayerMap, MUTATORS, type MapNode, type Mutator } from '../graph';
import type { MapRollContext } from './index';

// Columns the extra Elite may stand in, counted from 0: columns 2 to 4
const FIRST_COLUMN = 1;
const LAST_COLUMN = 3;

type Room = { column: number; row: number; node: MapNode };

// Whether any road into or out of a room meets an Elite
function nearElite(map: LayerMap, column: number, row: number): boolean {
  const node = map.columns[column][row];
  // Step 1: the rooms it leads to
  for (const next of node.next) {
    if (map.columns[column + 1][next].kind === 'elite') {
      return true;
    }
  }
  // Step 2: the rooms that lead to it
  if (column > 0) {
    for (const before of map.columns[column - 1]) {
      if (before.kind === 'elite' && before.next.includes(row)) {
        return true;
      }
    }
  }
  return false;
}

// The Fight areas that may turn into the extra Elite: those clear of an Elite,
// or with none clear, any Fight area of the columns
function candidates(map: LayerMap): Room[] {
  const clear: Room[] = [];
  const any: Room[] = [];
  for (
    let column = FIRST_COLUMN;
    column <= Math.min(LAST_COLUMN, map.columns.length - 1);
    column++
  ) {
    for (const [row, node] of map.columns[column].entries()) {
      if (node.kind !== 'combat') {
        continue;
      }
      any.push({ column, row, node });
      if (!nearElite(map, column, row)) {
        clear.push({ column, row, node });
      }
    }
  }
  return clear.length > 0 ? clear : any;
}

// An Elite always holds a mutator: the one it lacks is drawn from those its objective allows
function giveMutator(rng: RNG, node: MapNode): void {
  if (node.mutators && node.mutators.length > 0) {
    return;
  }
  const pool: Mutator[] = [];
  for (const m of MUTATORS) {
    if (m !== 'alarmed' || ALARMABLE.has(node.objective!)) {
      pool.push(m);
    }
  }
  node.mutators = [pool[rng.int(0, pool.length - 1)]];
}

/**
 * From rating 3, turns one Fight area of columns 2 to 4 into an Elite, off the
 * roads to and from another Elite when one is free, else beside one so every
 * map gets it. The area keeps its encounter and
 * objective. Below rating 3 it draws nothing.
 */
export default function addRatingElite(rng: RNG, map: LayerMap, ctx: MapRollContext): void {
  // Step 1: ratings below 3 draw nothing
  if (!rulesFor(parseRating(String(ctx.rating)) ?? DEFAULT_RATING).extraElite) {
    return;
  }
  // Step 2: pick one room and make it an Elite
  const rooms = candidates(map);
  if (rooms.length === 0) {
    return;
  }
  const { node } = rng.pick(rooms);
  node.kind = 'elite';
  giveMutator(rng, node);
}
