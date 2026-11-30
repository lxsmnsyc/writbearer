// Gives every Fight, Elite and Ambush room an encounter (doc 17 "Choosing an area's encounter").
import type RNG from '../../core/rng';
import { ENCOUNTERS } from '../encounters';
import type { EncounterDef, EncounterId } from '../encounters/types';
import {
  ALARMABLE,
  CHALLENGES,
  type LayerMap,
  MUTATORS,
  type MapNode,
  type Mutator,
  type Objective,
  objectivesFor,
} from '../graph';
import { repeatOf } from '../layers';
import type { MapRollContext } from './index';

// Encounters met on the roads into a room, each with the column it was last seen in.
type Seen = Map<EncounterId, number>;

// An encounter listing at most column 2 as its opening is open from column 1.
const OPEN_FROM_START = 2;

const isOpen = (def: EncounterDef, column: number): boolean =>
  def.opens <= OPEN_FROM_START || column + 1 >= def.opens;

// The mutators an objective allows: a Labyrinth has no monsters for any but Darkness to work on.
const allowedMutators = (objective: Objective): Mutator[] =>
  MUTATORS.filter(
    (m) =>
      (m !== 'alarmed' || ALARMABLE.has(objective)) && (objective !== 'maze' || m === 'darkness'),
  );

const encounterIn = (phase: readonly EncounterDef[], id: EncounterId): EncounterDef =>
  phase.find((d) => d.id === id)!;

// What lies on every road into a room: each encounter met, with the column it was last seen in.
function roadsInto(map: LayerMap, through: readonly Seen[][], column: number, row: number): Seen {
  const into: Seen = new Map();
  if (column === 0) {
    return into;
  }
  for (const [j, before] of map.columns[column - 1].entries()) {
    if (before.next.includes(row)) {
      mergeSeen(into, through[column - 1][j]);
    }
  }
  return into;
}

function mergeSeen(into: Seen, from: ReadonlyMap<EncounterId, number>): void {
  for (const [id, at] of from) {
    into.set(id, Math.max(at, into.get(id) ?? -1));
  }
}

/**
 * Rolls one encounter for each fight room, column by column, rooms in row
 * order, from the phase's pool:
 * 1. the pool: open at the column; an Ambush room takes only encounters that
 *    list Ambush;
 * 2. drop those on any road into the room;
 * 3. drop those already in the column;
 * 4. pick one of the rest, each as likely as the others;
 * 5. if none is left, put back step 3's drops, then step 2's, the one seen
 *    longest ago first;
 * 6. fit the objective to the encounter (see `fitObjective`).
 * The roll never reads the pool's size.
 */
export default function rollEncounters(
  rng: RNG,
  map: LayerMap,
  ctx: MapRollContext,
  pools: readonly (readonly EncounterDef[])[] = ENCOUNTERS,
): void {
  // An endless phase rolls from the pool of the phase it repeats
  const depth = repeatOf(ctx.phase);
  const phase = pools[Math.min(depth, pools.length - 1)];
  // What lies on the roads into each room, its own encounter included once rolled
  const through: Seen[][] = [];
  for (const [c, column] of map.columns.entries()) {
    through.push([]);
    const inColumn = new Set<EncounterId>();
    for (const [row, node] of column.entries()) {
      const into = roadsInto(map, through, c, row);
      const seen: Seen = new Map(into);
      if (node.objective) {
        const chosen = pickFor(rng, phase, node, c, into, inColumn);
        node.encounter = chosen;
        fitObjective(rng, node, encounterIn(phase, chosen), depth);
        inColumn.add(chosen);
        seen.set(chosen, c);
      }
      through[c].push(seen);
    }
  }
}

function pickFor(
  rng: RNG,
  phase: readonly EncounterDef[],
  node: MapNode,
  column: number,
  into: Seen,
  inColumn: ReadonlySet<EncounterId>,
): EncounterId {
  let pool = phase.filter(
    (d) => isOpen(d, column) && (node.objective !== 'ambush' || d.objectives.includes('ambush')),
  );
  if (pool.length === 0) {
    // Unreachable while the data test holds: every column an Ambush can lie in has an Ambush encounter.
    pool = phase.filter((d) => isOpen(d, column));
  }
  if (pool.length === 0) {
    pool = [...phase];
  }
  const fresh = pool.filter((d) => !into.has(d.id));
  const first = fresh.filter((d) => !inColumn.has(d.id));
  if (first.length > 0) {
    return rng.pick(first).id;
  }
  if (fresh.length > 0) {
    return rng.pick(fresh).id;
  }
  // Every one has been met on the way: the one seen longest ago goes first.
  let oldest = Number.POSITIVE_INFINITY;
  for (const d of pool) {
    oldest = Math.min(oldest, into.get(d.id)!);
  }
  return rng.pick(pool.filter((d) => into.get(d.id) === oldest)).id;
}

/**
 * An area's objective follows its encounter's theme. A room keeps its
 * objective when the encounter lists it, and a Silence room always does.
 * Otherwise it takes one of the encounter's objectives that the depth
 * allows, each as likely as the others, rolls its challenge again and swaps
 * the mutators the new objective does not allow for ones it does, keeping the
 * count where the pool has enough.
 */
function fitObjective(rng: RNG, node: MapNode, def: EncounterDef, depth: number): void {
  const was = node.objective!;
  if (was === 'silence' || def.objectives.includes(was)) {
    return;
  }
  const allowed = objectivesFor(depth);
  const options = def.objectives.filter((o) => allowed.includes(o));
  // Every encounter lists Hunt, which every depth allows
  const objective = rng.pick(options.length > 0 ? options : (['hunt'] as const));
  node.objective = objective;
  node.challenge = rng.pick(CHALLENGES[objective]);
  const pool = allowedMutators(objective);
  const kept = (node.mutators ?? []).filter((m) => pool.includes(m));
  const count = node.mutators?.length ?? 0;
  const rest = pool.filter((m) => !kept.includes(m));
  while (kept.length < count && rest.length > 0) {
    kept.push(rest.splice(rng.int(0, rest.length - 1), 1)[0]);
  }
  node.mutators = kept;
}
