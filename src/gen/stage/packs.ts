// The packs placed on a field.
import type { Affix } from '../../content/affixes';
import type { MiniBossId } from '../../content/minibosses';
import { type MonsterKind, templateOf } from '../../content/roster';
import type RNG from '../../core/rng';
import type { Spot } from '../../sim/nav';
import { Range } from '../../sim/types';
import { AREAS_PER_LAYER, columnOf } from '../layers';
import { rollAffixes } from './affix-roll';
import { ELITE_THREAT, areaBudget, leadsElite } from './budget';
import {
  factionPool,
  isCrowded,
  lairPack,
  largeFaction,
  packOf,
  pairFor,
  siteKeepers,
  swarmFaction,
} from './factions';
import { navFor } from './reach';
import { threatOf } from './threat';
import type { Stage } from './types';

/** A pack to spawn: its monsters, where it stands, and which one is an elite. */
export interface Pack {
  kinds: MonsterKind[];
  x: number;
  z: number;
  // Index into `kinds` of the elite, or -1
  elite: number;
  // Index into `kinds` of a Labyrinth's key-bearer, if the pack has one
  key?: number;
  // Index into `kinds` of a Hunt's marked monster, if the pack has one
  marked?: number;
  // Index into `kinds` of its captain, who calls more of the pack while it lives
  captain?: number;
  // Its elite's affixes, the first shared by the pack
  affixes?: Affix[];
  // A mini-boss and its escort, standing in place of its kinds
  mini?: MiniBossId;
  // Index into `kinds` of the pack's large monster, in an area with an encounter
  large?: number;
}

// The moved modules stay reachable from here, so importers keep their paths.
export { AFFIX_COUNT, rollAffixes } from './affix-roll';
export {
  BUDGET_BASE,
  BUDGET_STEP,
  ELITE_BUDGET,
  ELITE_FROM,
  ELITE_THREAT,
  areaBudget,
} from './budget';
export {
  FACTIONS,
  type Faction,
  MIXED,
  approachPack,
  factionPool,
  lairPack,
  packOf,
  siteKeepers,
} from './factions';
export { THREAT } from './threat';

// Whether a kind of monster shoots
export const shoots = (kind: MonsterKind): boolean => templateOf(kind)?.job.range === Range.Ranged;

// Packs never stand this close to the entrance, so a stage does not open in a fight.
export const PACK_DISTANCE = 13;

// Large monsters an area holds by its column: 2, then 3, then 4. An Elite area holds one more.
export function largeCount(column: number, elite: boolean): number {
  let count = 4;
  if (column <= 2) {
    count = 2;
  } else if (column <= 5) {
    count = 3;
  }
  return count + (elite ? 1 : 0);
}

export function placePacks(
  stage: Stage,
  rng: RNG,
  places: { site: Spot; lair: Spot; breach: Spot },
  eliteArea = false,
): void {
  // An Elite area holds more, and its lair always has an elite.
  let budget = areaBudget(stage.index, eliteArea, stage.scale);
  const pair = pairFor(stage.encounter);
  const pool = factionPool(stage);
  const crowded = isCrowded(stage.effects);
  const cost = (kinds: MonsterKind[], elite: number): number =>
    kinds.reduce((sum, k) => sum + threatOf(k, pair?.large), 0) + (elite >= 0 ? ELITE_THREAT : 0);
  const push = (pack: Pack): void => {
    stage.packs.push(pack);
    budget -= cost(pack.kinds, pack.elite);
  };
  // A swarm of the small monster, or for an area with no encounter a pack of its layer
  const roaming = (): MonsterKind[] =>
    pair ? packOf(rng, swarmFaction(pair, stage.biome, crowded)) : packOf(rng, rng.pick(pool));
  const largePack = (at: Spot, elite: number): Pack =>
    pair
      ? { kinds: packOf(rng, largeFaction(pair, stage.biome)), ...at, elite, large: 0 }
      : { kinds: lairPack(stage.index, stage.biome), ...at, elite };

  // The Church keeps its site, with a swarm of the small monster.
  push({
    kinds: pair ? roaming() : siteKeepers(stage.index),
    x: places.site.x,
    z: places.site.z,
    elite: -1,
  });
  // The lair holds the farthest large pack, led by an elite once deep enough.
  push(largePack(places.lair, leadsElite(stage.index, eliteArea) ? 0 : -1));
  // A pack watches the narrowest point of the way, from a little past it,
  // on open ground.
  const nav = navFor(stage);
  const watch = nav.free(places.breach.x + 2.5, places.breach.z);
  push({ kinds: roaming(), ...watch, elite: -1 });

  // Somewhere a pack can stand: apart from the others, the wanderer's fire and the entrance.
  const spotFor = (tries: number): Spot | undefined => {
    for (let i = 0; i < tries; i++) {
      const x = rng.range(PACK_DISTANCE, stage.width - 3);
      const z = rng.range(3, stage.depth - 3);
      const tooNear =
        stage.packs.some((p) => Math.hypot(p.x - x, p.z - z) < 7) ||
        (stage.recruit !== undefined && Math.hypot(stage.recruit.x - x, stage.recruit.z - z) < 9);
      if (
        !tooNear &&
        nav.roomy(x, z) &&
        Math.hypot(x - stage.entrance.x, z - stage.entrance.z) >= PACK_DISTANCE
      ) {
        return { x, z };
      }
    }
    return undefined;
  };

  // The rest of the large monsters stand where they fit, whatever the budget.
  if (pair) {
    const rest = largeCount(columnOf(stage.index), eliteArea) - 1;
    for (let i = 0; i < rest; i++) {
      const at =
        spotFor(200) ?? nav.free(rng.range(PACK_DISTANCE, stage.width - 3), stage.depth / 2);
      push(largePack(at, -1));
    }
  }
  for (let i = 0; i < 40; i++) {
    if (budget <= 0) {
      break;
    }
    const kinds = roaming();
    if (cost(kinds, -1) > budget) {
      break;
    }
    const at = spotFor(1);
    if (at) {
      push({ kinds, ...at, elite: -1 });
    }
  }
  appointCaptains(stage, rng, eliteArea);
  for (const p of stage.packs) {
    if (p.elite >= 0) {
      p.affixes = rollAffixes(rng, stage.biome, p.kinds.length, shoots(p.kinds[p.elite]));
    }
  }
}

// The lair's leader is a captain from this area on, or in an Elite area;
// below the Marches, another pack's leader may be one too.
const CAPTAIN_FROM = 2;
const SECOND_CAPTAIN = 0.5;

// Makes the leaders of some packs captains: the lair's, and below the
// Marches, sometimes one of the packs roaming the field.
export function appointCaptains(stage: Stage, rng: RNG, eliteArea: boolean): void {
  // The lair's pack is the second placed, after the Church's site.
  if (stage.packs.length > 1 && (stage.index >= CAPTAIN_FROM || eliteArea)) {
    stage.packs[1].captain = 0;
  }
  const roaming = stage.packs.slice(3).filter((p) => p.kinds.length >= 4);
  if (stage.index >= AREAS_PER_LAYER && roaming.length > 0 && rng.chance(SECOND_CAPTAIN)) {
    rng.pick(roaming).captain = 0;
  }
}
