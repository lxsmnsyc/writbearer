// The fork room: the one exit of every Fight, Elite and Labyrinth area.
import type RNG from '../../core/rng';
import type { Ahead, ExitSide } from './exits';
import { edgeTrees, smallField } from './havens';
import { phaseLook } from './looks';
import type { Stage } from './types';

/**
 * A small safe room in the phase's ground and plainest look: no monsters,
 * no props but the trees round its edge. A signpost stands on each road on,
 * one per area of the next column.
 */
export default function generateFork(
  rng: RNG,
  index: number,
  ahead: Ahead[],
  biome: number,
  sides?: readonly ExitSide[],
): Stage {
  const { stage, add } = smallField(rng, index, 'fork', ahead, biome, sides);
  edgeTrees(stage, add, rng, { x: stage.width / 2, z: stage.depth / 2 }, phaseLook(biome));
  return stage;
}
