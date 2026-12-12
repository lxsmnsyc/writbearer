// The fork room: the one exit of every Fight, Elite and Labyrinth area.
import type RNG from '../../core/rng';
import type { Ahead, ExitSide } from './exits';
import { onRoads } from './exits';
import { edgeTrees, smallField } from './havens';
import { phaseLook } from './looks';
import type { PropKind } from './props';
import type { Stage } from './types';

/** What else stands in a fork room: the Camp's fire, or an Event with its scenery. */
export type ForkHaven = { camp: true } | { portal: true } | { scene: readonly PropKind[] };

// Where the area's chest may stand, tried in order: the first off the roads.
const CHEST_SPOTS = [
  { x: 0.4, z: 0.3 },
  { x: 0.4, z: 0.7 },
  { x: 0.55, z: 0.2 },
  { x: 0.55, z: 0.8 },
  { x: 0.25, z: 0.15 },
  { x: 0.25, z: 0.85 },
];

/**
 * A small safe room in the phase's ground and plainest look: no monsters,
 * no props but the trees round its edge. A signpost stands on each road on,
 * one per area of the next column. It holds the area's chest spot, and the
 * Camp's fire or an Event if one stands here.
 */
export default function generateFork(
  rng: RNG,
  index: number,
  ahead: Ahead[],
  biome: number,
  sides?: readonly ExitSide[],
  haven?: ForkHaven,
): Stage {
  const { stage, add } = smallField(rng, index, 'fork', ahead, biome, sides);
  const mid = { x: stage.width / 2, z: stage.depth / 2 };
  if (haven && 'portal' in haven) {
    // The boss reward room: no roads, the Guild's portal in the middle
    add('portal', mid.x, mid.z);
    stage.portal = mid;
    stage.exit = { x: stage.width - 3, z: mid.z };
  } else if (haven && 'camp' in haven) {
    add('campfire', mid.x, mid.z);
    stage.rest = mid;
  } else if (haven) {
    stage.event = mid;
    // An arc behind it, open to the west where the bearer comes from
    const scene = haven.scene;
    scene.forEach((kind, i) => {
      const a = scene.length > 1 ? (-0.7 + (1.4 * i) / (scene.length - 1)) * Math.PI : 0;
      add(kind, mid.x + Math.cos(a) * 2.2, mid.z + Math.sin(a) * 2.2);
    });
  }
  // The chest spot is fixed without drawing, off the roads, so no layout shifts
  const spots = CHEST_SPOTS.map((s) => ({ x: s.x * stage.width, z: s.z * stage.depth }));
  if (!stage.portal) {
    stage.reward = spots.find((s) => !onRoads(stage, s.x, s.z, 2.2)) ?? spots[0];
  }
  edgeTrees(stage, add, rng, mid, phaseLook(biome));
  return stage;
}
