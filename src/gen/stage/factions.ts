// The factions that field packs, and what keeps a site, a lair and the way to a boss.
import { type MonsterKind, isBuilt } from '../../content/roster';
import type RNG from '../../core/rng';
import { BOSS_LOOK, encounterById, pairOf } from '../encounters';
import type { EncounterId } from '../encounters';
import { AREAS_PER_LAYER } from '../layers';
import { THREAT } from './threat';
import type { Stage } from './types';

// The packs a stage can field, by how deep it is: weak things near the
// surface, the Church's mad and the Old King's guard further down.
// Each layer's packs, as the lore lays the Hollow out. `from` is the first
// area of the layer, from 0, a pack can appear in. A pack is its kinds over
// and over until it is `size` strong: swarms of the weak, fewer of the
// strong.
export interface Faction {
  layer: number;
  from: number;
  kinds: MonsterKind[];
  size: [number, number];
}

// Swarms of fodder, mixed packs, and packs of the strong
const SWARM: [number, number] = [6, 12];
export const MIXED: [number, number] = [4, 8];
const STRONG: [number, number] = [3, 5];

// `from` counts the 8 areas of the old layers. A phase has 5, so a later row opens in the last one.
const LAST_COLUMN = AREAS_PER_LAYER - 1;

export const FACTIONS: Faction[] = [
  // The Marches: the Blight at the rim, the drowned, and the Church's first keepers
  { layer: 0, from: 0, kinds: ['mite'], size: SWARM },
  { layer: 0, from: 0, kinds: ['husk'], size: SWARM },
  { layer: 0, from: 0, kinds: ['husk', 'mite', 'mite'], size: MIXED },
  { layer: 0, from: 2, kinds: ['crawler', 'mite', 'mite'], size: MIXED },
  { layer: 0, from: 2, kinds: ['hollowSoldier', 'husk', 'husk', 'husk'], size: MIXED },
  { layer: 0, from: 2, kinds: ['husk', 'bloat', 'husk', 'husk'], size: MIXED },
  { layer: 0, from: 4, kinds: ['penitent', 'penitent', 'husk'], size: MIXED },
  { layer: 0, from: 4, kinds: ['crawler'], size: MIXED },
  { layer: 0, from: 4, kinds: ['hollowSoldier'], size: STRONG },
  { layer: 0, from: 3, kinds: ['penitent', 'penitentSlinger', 'penitent'], size: MIXED },
  { layer: 0, from: 5, kinds: ['hollowed', 'penitent', 'penitent'], size: MIXED },
  { layer: 0, from: 6, kinds: ['hollowed'], size: STRONG },
  // The Rift Road: the Old King's guard holds the road down
  { layer: 1, from: 0, kinds: ['hollowSoldier', 'hollowSoldier', 'husk'], size: MIXED },
  { layer: 1, from: 0, kinds: ['hollowSoldier', 'husk', 'husk', 'husk'], size: MIXED },
  { layer: 1, from: 0, kinds: ['crawler', 'mite', 'mite'], size: SWARM },
  {
    layer: 1,
    from: 1,
    kinds: ['hollowSoldier', 'hollowSoldier', 'hollowArcher', 'hollowArcher'],
    size: MIXED,
  },
  {
    layer: 1,
    from: 1,
    kinds: ['hollowShieldbearer', 'hollowArcher', 'hollowSoldier'],
    size: MIXED,
  },
  { layer: 1, from: 2, kinds: ['hollowSoldier'], size: STRONG },
  { layer: 1, from: 3, kinds: ['crawler', 'mite', 'bloat', 'mite'], size: MIXED },
  { layer: 1, from: 4, kinds: ['penitent', 'hollowSoldier', 'hollowSoldier'], size: MIXED },
  // The Drowned Undercroft: the Church's keepers and the drowned
  { layer: 2, from: 0, kinds: ['penitent', 'penitent', 'husk'], size: MIXED },
  { layer: 2, from: 0, kinds: ['husk'], size: SWARM },
  { layer: 2, from: 0, kinds: ['cantor', 'penitent', 'penitent', 'penitent'], size: MIXED },
  {
    layer: 2,
    from: 1,
    kinds: ['penitent', 'penitent', 'penitentSlinger', 'penitentSlinger'],
    size: MIXED,
  },
  { layer: 2, from: 3, kinds: ['penitent'], size: MIXED },
  { layer: 2, from: 4, kinds: ['hollowed', 'penitent'], size: STRONG },
  { layer: 2, from: 1, kinds: ['ossuaryPriest', 'penitent', 'penitent', 'husk'], size: MIXED },
  { layer: 2, from: 2, kinds: ['titheTaker', 'penitent', 'penitent'], size: MIXED },
  { layer: 2, from: 2, kinds: ['confessor', 'penitent', 'penitentSlinger'], size: MIXED },
  { layer: 2, from: 3, kinds: ['flagellant', 'penitent', 'penitent'], size: MIXED },
  // One bell to a pack: its kinds list is as long as the largest size
  {
    layer: 2,
    from: 2,
    kinds: ['drownedBell', 'husk', 'penitent', 'husk', 'penitent', 'husk', 'husk', 'penitent'],
    size: [4, 8],
  },
  // The Sunken Crown: the mad, and the last of the guard
  { layer: 3, from: 0, kinds: ['hollowed'], size: STRONG },
  { layer: 3, from: 0, kinds: ['hollowed', 'penitent', 'penitent'], size: MIXED },
  { layer: 3, from: 0, kinds: ['cantor', 'hollowSoldier', 'hollowSoldier'], size: MIXED },
  { layer: 3, from: 1, kinds: ['hollowSoldier', 'hollowArcher', 'hollowArcher'], size: MIXED },
  {
    layer: 3,
    from: 2,
    kinds: ['hollowShieldbearer', 'hollowSoldier', 'hollowArcher'],
    size: MIXED,
  },
  { layer: 3, from: 3, kinds: ['hollowed', 'hollowed', 'husk', 'husk'], size: MIXED },
  { layer: 3, from: 2, kinds: ['revenantKnight', 'hollowSoldier', 'hollowSoldier'], size: MIXED },
  { layer: 3, from: 3, kinds: ['gildedEffigy', 'hollowArcher', 'hollowArcher'], size: MIXED },
  { layer: 3, from: 2, kinds: ['hollowed', 'whisperer', 'hollowed', 'hollowed'], size: MIXED },
  { layer: 3, from: 3, kinds: ['skulker', 'hollowed', 'hollowed'], size: MIXED },
];

/** A pack of a faction: its kinds over and over, as many as its size rolls, at most `cap`. */
export function packOf(rng: RNG, f: Faction, cap = Infinity): MonsterKind[] {
  const n = Math.min(cap, rng.int(f.size[0], f.size[1]));
  return Array.from({ length: n }, (_, i) => f.kinds[i % f.kinds.length]);
}

// A pack straying on the way to a boss: the Brood Mother's mites in
// the Marches, the layer's own packs below.
export function approachPack(
  rng: RNG,
  layer: number,
  bossId?: string,
  crowded = false,
): MonsterKind[] {
  // A boss field's strays are swarms of the small monster of its look's encounter.
  const pair = pairFor(bossId ? BOSS_LOOK[bossId] : undefined);
  if (pair) {
    return packOf(rng, swarmFaction(pair, layer, crowded));
  }
  if (layer === 0) {
    return packOf(rng, FACTIONS[0]);
  }
  return packOf(rng, rng.pick(FACTIONS.filter((f) => f.layer === layer && f.from === 0)));
}

// What keeps the Church's site, by depth: one Penitent near the surface,
// then more, then a Cantor to sing for them.
export function siteKeepers(index: number): MonsterKind[] {
  if (index < 2) {
    return ['penitent', 'penitent', 'penitent'];
  }
  return index < 4
    ? ['penitent', 'penitent', 'penitent', 'penitent']
    : ['cantor', 'penitent', 'penitent', 'penitent', 'penitent'];
}

// What holds the lair, by depth, and below the Marches by layer.
export function lairPack(index: number, layer: number): MonsterKind[] {
  // The leader first: an elite leads the lair from deep enough.
  if (layer === 2) {
    return ['cantor', 'penitent', 'penitent', 'penitent', 'penitent', 'husk', 'husk'];
  }
  if (index < 2) {
    return ['husk', 'husk', 'husk', 'husk', 'husk', 'husk'];
  }
  return index < 4
    ? ['hollowSoldier', 'husk', 'husk', 'husk', 'husk', 'husk']
    : ['hollowSoldier', 'hollowSoldier', 'hollowSoldier', 'husk', 'husk', 'husk', 'husk'];
}

/** The two monsters an encounter's area fields, built or stood in for. */
export interface Pair {
  large: MonsterKind;
  small: MonsterKind;
}

/** The pair of an encounter, or none for an area that has no encounter. */
export function pairFor(id: EncounterId | undefined): Pair | undefined {
  if (!id) {
    return undefined;
  }
  const { large, small } = pairOf(encounterById(id), isBuilt);
  // A stand-in is always built, so these hold; the guard narrows the type.
  return isBuilt(large) && isBuilt(small) ? { large, small } : undefined;
}

// Swarm sizes by the small monster's threat: more of the weak, fewer of the strong
const SWARM_BY_THREAT: readonly [number, number][] = [
  [6, 12],
  [6, 12],
  [4, 8],
  [3, 5],
];
// An area with the Crowded effect holds a quarter more in every swarm
const CROWDED = 1.25;

function sizeOfSwarm(small: MonsterKind, crowded: boolean): [number, number] {
  const [lo, hi] = SWARM_BY_THREAT[Math.min(Math.max(THREAT[small], 1), 3)];
  return crowded ? [Math.round(lo * CROWDED), Math.round(hi * CROWDED)] : [lo, hi];
}

/** A swarm of the small monster, as a faction a pack can be drawn from. */
export function swarmFaction(pair: Pair, biome: number, crowded = false): Faction {
  return { layer: biome, from: 0, kinds: [pair.small], size: sizeOfSwarm(pair.small, crowded) };
}

/** A large pack: 1 large monster and 2 to 4 small, the large first. */
export function largeFaction(pair: Pair, biome: number): Faction {
  return {
    layer: biome,
    from: 0,
    kinds: [pair.large, pair.small, pair.small, pair.small, pair.small],
    size: [3, 5],
  };
}

/** Whether the area's effects make its swarms larger. */
export const isCrowded = (effects?: readonly string[]): boolean =>
  effects?.includes('crowded') ?? false;

// The packs a stage's layer fields at its depth: its encounter's swarm and
// large pack, or for an area with no encounter the layer's table.
export function factionPool(stage: Stage): Faction[] {
  const pair = pairFor(stage.encounter);
  if (pair) {
    const swarm = swarmFaction(pair, stage.biome, isCrowded(stage.effects));
    // Swarms twice: waves and mobs draw from this pool, and mostly want swarms.
    return [swarm, swarm, largeFaction(pair, stage.biome)];
  }
  const column = stage.index % AREAS_PER_LAYER;
  return FACTIONS.filter((f) => f.layer === stage.biome && Math.min(f.from, LAST_COLUMN) <= column);
}
