/** What a layer's ground is made of. */
export type Ground = 'earth' | 'rock' | 'flagstone';

/** One phase of the run: its name for the HUD, its ground and its elite affixes. */
export interface Phase {
  name: string;
  ground: Ground;
  affixes: number;
}

/** The four phases of the story run, in order (doc 17). */
export const PHASES: readonly Phase[] = [
  // The surface, up to the rim of the Hollow
  { name: 'The outskirts and the approach', ground: 'earth', affixes: 1 },
  // The chasm walls and the ground outside the city walls
  { name: 'The exterior of the capital', ground: 'rock', affixes: 2 },
  // The streets and cellars inside the walls
  { name: 'The interior of the capital', ground: 'flagstone', affixes: 2 },
  // The palace and the cathedral over the tomb
  { name: 'The palace and the tomb', ground: 'flagstone', affixes: 3 },
];

/** The old name of a phase, kept for callers that have not moved. */
export type Layer = Phase;
export const LAYERS: readonly Layer[] = PHASES;

/** The phase that ends at the Creditor's tomb and has no boss. */
export const TOMB_PHASE = 3;

/**
 * Areas in a layer, one per layer of the phase's stage graph. Areas in a
 * layer join side by side, by road. Only the last one leads down.
 */
export const AREAS_PER_LAYER = 8;

/** The layer an area is in, by its index in the run. */
export const layerOf = (index: number): Layer =>
  LAYERS[Math.min(LAYERS.length - 1, Math.floor(index / AREAS_PER_LAYER))];

/** The index of the layer an area is in: 0 for the Marches. */
export const layerIndexOf = (index: number): number =>
  Math.min(LAYERS.length - 1, Math.floor(index / AREAS_PER_LAYER));

/** An area's number within its layer, from 1. */
export const areaOf = (index: number): number => (index % AREAS_PER_LAYER) + 1;

/** Whether an area's exit goes down to the next layer, instead of on by road. */
export const leadsDown = (index: number): boolean =>
  index % AREAS_PER_LAYER === AREAS_PER_LAYER - 1;

/** The phase an area is in, from 0. An endless run counts on past 3. */
export const phaseOf = (index: number): number => Math.floor(index / AREAS_PER_LAYER);

/** An area's column within its phase, from 1. */
export const columnOf = (index: number): number => (index % AREAS_PER_LAYER) + 1;

/** The phase an endless phase plays the ground, encounters and pairs of. */
export const repeatOf = (phase: number): number => phase % PHASES.length;

/** The level loot, the smith and Events use: 2 plus the area's index in the run. */
export const itemLevel = (index: number): number => 2 + index;

// Fights a typical path has cleared before a column: phase 4 starts its
// count a column late, since its column 1 is the Waystation.
const FIGHTS_BEFORE = 5;

/**
 * The level of the party a typical path has by this area (doc 18, "Levels
 * over a run"): 5, plus 6 for each phase, plus the fights cleared before it.
 */
export function typicalLevel(index: number): number {
  const phase = phaseOf(index);
  const column = columnOf(index);
  const fights = phase === TOMB_PHASE ? Math.max(column - 2, 0) : column - 1;
  return 5 + 6 * phase + Math.min(fights, FIGHTS_BEFORE);
}

// Doc 18, "Endless": the level the story reaches at the end of phase p
const endlessLevel = (p: number): number => 4 + 6 * p;
// The level offset that keeps a phase's monsters apart from the party's
const ENDLESS_BASE = 9;

/**
 * How much an endless phase's monsters are multiplied over the phase it
 * repeats. 1 in the four story phases.
 */
export function endlessScale(phase: number): number {
  if (phase < PHASES.length) {
    return 1;
  }
  // Doc 18 counts phases from 1
  const p = phase + 1;
  const r = repeatOf(phase) + 1;
  return (endlessLevel(p) + ENDLESS_BASE) / (endlessLevel(r) + ENDLESS_BASE);
}
