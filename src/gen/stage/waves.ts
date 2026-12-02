// A Horde's waves and the director's mobs.
import type { Affix } from '../../content/affixes';
import type { MiniBossId } from '../../content/minibosses';
import { type MonsterKind, isBuilt } from '../../content/roster';
import type RNG from '../../core/rng';
import type { Spot } from '../../sim/nav';
import { encounterById, pairOf } from '../encounters';
import type { EncounterId } from '../encounters';
import { AREAS_PER_LAYER } from '../layers';
import { leadsElite } from './budget';
import { isCrowded } from './factions';
import {
  PACK_DISTANCE,
  type Pack,
  areaBudget,
  factionPool,
  packOf,
  rollAffixes,
  shoots,
} from './packs';
import { navFor } from './reach';
import { threatOf } from './threat';
import type { Stage } from './types';

// Doc 18 "Crowded": every swarm and wave of the area is 25% larger
const CROWDED = 1.25;
// The kinds of an elite large monster's pack at a boss spot: the large one and its small ones
const LARGE_ESCORT = 3;
// How far round a boss spot the wandering packs are cleared
const SPOT_CLEAR = 6;

/** How much larger Crowded makes the area's swarms and waves. */
const crowdOf = (stage: Stage): number => (isCrowded(stage.effects) ? CROWDED : 1);

/** A mob, as Left 4 Dead's: what comes, and how many seconds after the last, or the start. */
export interface Mob {
  kinds: MonsterKind[];
  after: number;
}

/** One wave of a Horde: what comes, from where on the edge, and how long after the last. */
export interface Wave {
  kinds: MonsterKind[];
  from: Spot;
  // Seconds after the wave before it, or after the Horde begins for the first
  delay: number;
  // Index into `kinds` of an elite leading it, or -1
  elite: number;
  // Its elite's affixes, the first shared by the wave
  affixes?: Affix[];
  // A mini-boss leading it, with its escort, ahead of its kinds
  mini?: MiniBossId;
}

// A Horde's waves: 4, one more in an Elite area and one more below the
// Marches, each a little stronger, 20 seconds apart unless beaten sooner.
const HORDE_WAVES = 4;
const WAVE_GAP = 20;
const FIRST_WAVE = 3;
// The most monsters in one wave
const WAVE_MOST = 15;

/**
 * A Horde's waves, from the threat budget a stage's packs would have had,
 * split over them and rising. Each comes from a spot on the north, south or
 * east edge, far from the entrance. The last is led by an elite once deep
 * enough, or always in an Elite area.
 */
export function buildWaves(
  stage: Stage,
  rng: RNG,
  elite: boolean,
  count = HORDE_WAVES + (elite ? 1 : 0) + (stage.index >= AREAS_PER_LAYER ? 1 : 0),
): Wave[] {
  const total = areaBudget(stage.index, elite, stage.scale);
  const pool = factionPool(stage);
  const nav = navFor(stage);
  const edge = (): Spot => {
    for (let i = 0; i < 40; i++) {
      const side = rng.int(0, 2);
      const x = side === 2 ? stage.width - 2 : rng.range(PACK_DISTANCE + 4, stage.width - 3);
      const z = [1.5, stage.depth - 1.5, rng.range(3, stage.depth - 3)][side];
      if (nav.walkable(x, z)) {
        return { x, z };
      }
    }
    return { x: stage.width - 4, z: stage.depth / 2 };
  };
  const pair = stage.encounter ? fieldedPair(stage.encounter) : undefined;
  const crowd = crowdOf(stage);
  const most = Math.ceil(WAVE_MOST * crowd);
  const waves: Wave[] = [];
  for (let w = 0; w < count; w++) {
    // Later waves are stronger: shares rising from 0.6 to 1.4 of the mean
    let budget = (total / count) * (0.6 + (0.8 * w) / Math.max(1, count - 1));
    const last = w === count - 1;
    const kinds: MonsterKind[] = [];
    if (pair) {
      // Doc 18: a swarm of the small monster, every second wave led by the large one
      // (the last of an Elite area's too, so it ends on its hardest fight)
      kinds.push(
        ...swarmOf(
          pair,
          budget * crowd,
          most,
          w % 2 === 1 || (last && leadsElite(stage.index, elite)),
        ),
      );
    } else {
      while (budget > 0 && kinds.length < most) {
        for (const k of packOf(rng, rng.pick(pool), most - kinds.length)) {
          kinds.push(k);
          budget -= threatOf(k);
        }
      }
    }
    const led = last && leadsElite(stage.index, elite);
    waves.push({
      kinds,
      from: edge(),
      delay: w === 0 ? FIRST_WAVE : WAVE_GAP,
      elite: led ? 0 : -1,
      affixes: led ? rollAffixes(rng, stage.biome, kinds.length, shoots(kinds[0])) : undefined,
    });
  }
  return waves;
}

// Mobs in a Hunt or an Escort: how many, how much of an area's threat each
// holds, and how many seconds apart they come, at the least
const MOBS = 3;
const MOB_SHARE = 0.15;
const MOB_EVERY: [number, number] = [60, 120];

/**
 * A Hunt's or an Escort's mobs, as Left 4 Dead's: groups the director sends
 * on a randomized beat while it is building up, each a share of the area's
 * threat, from the layer's packs.
 */
export function buildMobs(stage: Stage, rng: RNG, elite: boolean): Mob[] {
  const pool = factionPool(stage);
  const pair = stage.encounter ? fieldedPair(stage.encounter) : undefined;
  if (pool.length === 0 && !pair) {
    return [];
  }
  const crowd = crowdOf(stage);
  return Array.from({ length: MOBS }, () => {
    let budget = areaBudget(stage.index, elite, stage.scale) * MOB_SHARE;
    // A Hunt's or an Escort's mob holds only the encounter's small monster
    if (pair) {
      const kinds = swarmOf(pair, budget * crowd, Math.ceil(WAVE_MOST * crowd), false);
      return { kinds, after: rng.range(...MOB_EVERY) };
    }
    const kinds: MonsterKind[] = [];
    while (budget > 0 && kinds.length < WAVE_MOST) {
      for (const k of packOf(rng, rng.pick(pool), WAVE_MOST - kinds.length)) {
        kinds.push(k);
        budget -= threatOf(k);
      }
    }
    return { kinds, after: rng.range(...MOB_EVERY) };
  });
}

/** The large and small monsters an encounter fields: its pair, or the built stand-ins. */
export function fieldedPair(id: EncounterId): { large: MonsterKind; small: MonsterKind } {
  const def = encounterById(id);
  const pair = pairOf(def, isBuilt);
  return {
    large: isBuilt(pair.large) ? pair.large : def.standIn.large,
    small: isBuilt(pair.small) ? pair.small : def.standIn.small,
  };
}

// A swarm of the small monster worth `budget` threat, led by the large one when asked
function swarmOf(
  pair: { large: MonsterKind; small: MonsterKind },
  budget: number,
  most: number,
  led: boolean,
): MonsterKind[] {
  const kinds: MonsterKind[] = [];
  let left = budget;
  if (led) {
    kinds.push(pair.large);
    left -= threatOf(pair.large, pair.large);
  }
  const cost = Math.max(1, threatOf(pair.small, pair.large));
  // At least one small monster, so a large one is never alone
  do {
    kinds.push(pair.small);
    left -= cost;
  } while (left > 0 && kinds.length < most);
  return kinds;
}

/**
 * An Elite area's farthest boss spot, where a mini-boss stood: an elite large
 * monster of the encounter with its small ones, so the area ends on its
 * hardest fight. A Hunt's first quarry is that large monster.
 */
export function placeEliteLarge(stage: Stage, rng: RNG): Pack | undefined {
  if (!stage.encounter) {
    return undefined;
  }
  const pair = fieldedPair(stage.encounter);
  const spots = (stage.spots ?? []).filter((s) => s.kind === 'boss');
  const lair = stage.packs.at(1);
  const at: Spot =
    spots.at(-1) ??
    (lair ? { x: lair.x + 4, z: lair.z } : { x: stage.width * 0.7, z: stage.depth / 2 });
  // Wandering packs near it go, so the area holds about the same threat
  stage.packs = stage.packs.filter(
    (p, i) =>
      i < 3 ||
      (p.elite >= 0 && (p.x !== at.x || p.z !== at.z)) ||
      p.marked !== undefined ||
      Math.hypot(p.x - at.x, p.z - at.z) >= SPOT_CLEAR,
  );
  const kinds = [pair.large, ...Array.from({ length: LARGE_ESCORT }, () => pair.small)];
  const pack: Pack = {
    kinds,
    x: at.x,
    z: at.z,
    elite: 0,
    captain: 0,
    large: 0,
    affixes: rollAffixes(rng, stage.biome, kinds.length, shoots(pair.large)),
  };
  if (stage.objective === 'hunt') {
    pack.marked = 0;
  }
  stage.packs.push(pack);
  return pack;
}
