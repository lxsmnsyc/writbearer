// Places the Events between a phase's columns (doc 17, "Events").
import type RNG from '../../core/rng';
import type { EventKind, LayerMap } from '../graph';
import type { MapRollContext } from './index';

/** The columns an area may lead into a random Event from, counted from 0: columns 1 to 3. */
export const EVENT_SOURCE_COLUMNS: readonly number[] = [0, 1, 2];

/** The chance that an area of a source column leads into an Event, by phase. First guesses. */
export const EVENT_CHANCE: readonly number[] = [0.25, 0.3, 0.25];

/** What a random Event is, and how often: a story Event 1, a Camp 2, a Town 2. */
const KIND_WEIGHT: Record<EventKind, number> = { event: 1, camp: 2, town: 2 };

// Towns stand in the first two phases only, where people still live
const TOWN_PHASES = 2;

/** The kinds a phase's random Events may be. */
export function eventKindsOf(phase: number): EventKind[] {
  return phase < TOWN_PHASES ? ['event', 'camp', 'town'] : ['event', 'camp'];
}

// One kind drawn by weight from the kinds the phase allows
function pickKind(rng: RNG, phase: number): EventKind {
  const kinds = eventKindsOf(phase);
  let total = 0;
  for (const kind of kinds) {
    total += KIND_WEIGHT[kind];
  }
  let at = rng.int(0, total - 1);
  for (const kind of kinds) {
    if (at < KIND_WEIGHT[kind]) {
      return kind;
    }
    at -= KIND_WEIGHT[kind];
  }
  return kinds[0];
}

/**
 * Rolls a phase's Events, after the Labyrinth marks, from the `map` stream.
 * Step 1: each area of the source columns 1 to 3 leads into an Event by the
 * phase's chance, and the Event is a story Event, a Camp or a Town by weight.
 * An area may be a Labyrinth. Column 4 never leads into a random Event.
 * Step 2: in the last phase, whose map ends on the way down to the tomb, every
 * area of the last column leads into a Camp. That Camp is not rolled.
 * The Event holds the area's exits (`next`); the area shows one exit, to it.
 */
export function placeEvents(rng: RNG, map: LayerMap, phase: number): void {
  const chance = EVENT_CHANCE[Math.min(phase, EVENT_CHANCE.length - 1)];
  // Step 1: the random Events
  for (const column of EVENT_SOURCE_COLUMNS) {
    for (const node of map.columns[column] ?? []) {
      if (node.kind !== 'boss' && rng.chance(chance)) {
        node.event = pickKind(rng, phase);
      }
    }
  }
  // Step 2: the Camp before the tomb
  if (map.columns.at(-1)?.[0]?.kind !== 'boss') {
    for (const node of map.columns.at(-1) ?? []) {
      node.event = 'camp';
    }
  }
}

/** The map roll: Events between columns, and the Camp before the tomb. */
export default function rollEvents(rng: RNG, map: LayerMap, ctx: MapRollContext): void {
  placeEvents(rng, map, ctx.phase);
}
