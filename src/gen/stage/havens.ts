// Small safe fields: the Guild House, a Camp and an Event.
import type RNG from '../../core/rng';
import type { Spot } from '../../sim/nav';
import { coverOf, phaseLook } from './looks';
import { type Ahead, type ExitSide, beyond, onRoads, placeExits } from './exits';
import type { EncounterLook } from '../encounters/types';
import { type Add, type PropKind, SOLID, adder, tallFor } from './props';
import type { AreaPlan, Stage } from './types';

// A small safe field: the entrance on the west, the exits on the east and
// a place between the roads, with trees or pillars round the edge.
export function smallField(
  rng: RNG,
  index: number,
  kind: AreaPlan['kind'],
  ahead: Ahead[],
  biome: number,
  sides?: readonly ExitSide[],
): { stage: Stage; add: Add } {
  const width = 28;
  const depth = 24;
  const entrance = { x: 2.5, z: depth / 2 };
  const stage: Stage = {
    index,
    kind,
    biome,
    width,
    depth,
    entrance,
    exit: entrance,
    exits: [],
    props: [],
    sigils: [],
    stains: [],
    packs: [],
    roads: [],
    down: false,
  };
  const add = adder(stage, rng);
  placeExits(stage, add, ahead, depth / 2, sides, width * 0.7);
  stage.roads = stage.exits.map((e) => [entrance, e, beyond(e)]);
  return { stage, add };
}

// Trees or pillars round a small field's edge, off the roads and its place.
export function edgeTrees(
  stage: Stage,
  add: Add,
  rng: RNG,
  place: Spot,
  look?: EncounterLook,
): void {
  // Camps and Events pass their phase's first encounter's look.
  const tall = look ? coverOf(look, stage.biome) : tallFor(stage.biome);
  for (let i = 0; i < 16; i++) {
    const x = rng.range(1.5, stage.width - 1.5);
    const z = rng.chance(0.5) ? rng.range(1, 3.5) : rng.range(stage.depth - 3.5, stage.depth - 1);
    if (Math.hypot(x - place.x, z - place.z) > 4 && !onRoads(stage, x, z)) {
      add(tall, x, z);
    }
  }
}

/**
 * The Guild House, the run's hub: where a run begins and where the party
 * returns after a phase's boss. A small safe field with the quartermaster's
 * stall, the vault's post and strongbox, and three roads east, one per phase.
 * `open` says which roads can be taken; the others are shut.
 *
 * The item merchant's stall stands west of the market stall (`stage.merchant`).
 * The market stall is `stage.town`.
 */
export function generateGuild(rng: RNG, ahead: Ahead[], open: readonly boolean[] = []): Stage {
  const { stage, add } = smallField(rng, 0, 'guild', ahead, 0);
  const mid = { x: stage.width / 2, z: stage.depth / 2 };
  add('banner', mid.x - 8.2, mid.z - 5.5);
  add('banner', mid.x + 8.2, mid.z - 5.5);
  add('torch', mid.x - 7.8, mid.z - 3);
  add('torch', mid.x + 7.8, mid.z - 3);
  add('stall', mid.x, mid.z + 4);
  stage.town = { x: mid.x, z: mid.z + 2.4 };
  // The vault: the paymaster's post and the strongbox, east of the stall
  add('post', mid.x + 5, mid.z + 3.6);
  add('strongbox', mid.x + 6.6, mid.z + 5);
  stage.station = { x: mid.x + 3.4, z: mid.z + 3.6 };
  edgeTrees(stage, add, rng, mid);
  // A road not open is shut: rubble across it, and no way out
  stage.exits.forEach((e, k) => {
    if (open.at(k) === false) {
      e.closed = true;
      const across = { x: -e.out.z, z: e.out.x };
      for (const t of [-1.2, 0, 1.2]) {
        stage.props.push({
          kind: 'rubble',
          x: e.x + across.x * t,
          z: e.z + across.z * t,
          r: 0.6,
          seed: 0.3 + t * 0.1,
        });
      }
    }
  });
  // The item merchant's stall, west of the market. Laid last with a fixed
  // seed, so the draws above are as they were.
  stage.props.push({ kind: 'stall', x: mid.x - 4.5, z: mid.z + 4, r: SOLID.stall, seed: 0.5 });
  stage.merchant = { x: mid.x - 4.5, z: mid.z + 2.4 };
  return stage;
}

/**
 * A Camp: a small safe field with a fire between the roads on. The party
 * rests there once, back to full health and mana.
 */
export function generateCamp(
  rng: RNG,
  index: number,
  ahead: Ahead[],
  biome: number,
  sides?: readonly ExitSide[],
): Stage {
  const { stage, add } = smallField(rng, index, 'camp', ahead, biome, sides);
  const fire = { x: stage.width / 2, z: stage.depth / 2 };
  add('campfire', fire.x, fire.z);
  stage.rest = fire;
  edgeTrees(stage, add, rng, fire, phaseLook(biome));
  return stage;
}

/**
 * An Event: a small safe field with something waiting by the road, between
 * the roads on. Its scenery stands in an arc round where it happens.
 */
export function generateEvent(
  rng: RNG,
  index: number,
  ahead: Ahead[],
  scene: readonly PropKind[],
  biome: number,
  sides?: readonly ExitSide[],
): Stage {
  const { stage, add } = smallField(rng, index, 'event', ahead, biome, sides);
  const at = { x: stage.width / 2, z: stage.depth / 2 };
  stage.event = at;
  // An arc behind it, open to the west where the bearer comes from
  scene.forEach((kind, i) => {
    const a = scene.length > 1 ? (-0.7 + (1.4 * i) / (scene.length - 1)) * Math.PI : 0;
    add(kind, at.x + Math.cos(a) * 2.2, at.z + Math.sin(a) * 2.2);
  });
  edgeTrees(stage, add, rng, at, phaseLook(biome));
  return stage;
}
