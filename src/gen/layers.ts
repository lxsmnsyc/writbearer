/** What a layer's ground is made of. */
export type Ground = 'earth' | 'rock' | 'flagstone';

/** One phase of the run: its name for the HUD, its ground and its elite affixes. */
export interface Phase {
  name: string;
  ground: Ground;
  affixes: number;
}

/** The three phases of the story run, in order (doc 17). */
export const PHASES: readonly Phase[] = [
  // The surface, up to the rim of the Hollow
  { name: 'The outskirts and the approach', ground: 'earth', affixes: 1 },
  // The chasm walls and the ground outside the city walls
  { name: 'The exterior of the capital', ground: 'rock', affixes: 2 },
  // The interior of the capital and the palace, over the tomb
  { name: 'The interior of the capital', ground: 'flagstone', affixes: 3 },
];

/** The old name of a phase, kept for callers that have not moved. */
export type Layer = Phase;
export const LAYERS: readonly Layer[] = PHASES;

/** The phase that ends at the Creditor's tomb and has no boss. */
export const TOMB_PHASE = 2;

/**
 * Areas in a layer, one per layer of the phase's stage graph. Areas in a
 * layer join side by side, by road. Only the last one leads down.
 */
export const AREAS_PER_LAYER = 5;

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

/** The phase an area is in, from 0. */
export const phaseOf = (index: number): number => Math.floor(index / AREAS_PER_LAYER);

/** An area's column within its phase, from 1. */
export const columnOf = (index: number): number => (index % AREAS_PER_LAYER) + 1;

/** The level loot, the smith and Events use: 2 plus the area's index in the run. */
export const itemLevel = (index: number): number => 2 + index;

/**
 * The level of the party at the end of each phase (doc 18, "Levels over a
 * run"): 9, 19 and 29. A party gains 2 levels in every column and for every
 * boss, and the tomb gives none.
 */
export function typicalLevel(index: number): number {
  const phase = phaseOf(index);
  const column = columnOf(index);
  // Fights cleared before this column, 2 levels each, from 1 at the start
  return 1 + 10 * phase + 2 * (column - 1);
}
