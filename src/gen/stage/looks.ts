// An area's look from its encounter: cover, scattered scenery, burial pits and
// ground patch counts (doc 17). Areas with no encounter keep their layer's look.
import type RNG from '../../core/rng';
import type { Spot } from '../../sim/nav';
import { BOSS_LOOK, ENCOUNTERS, encounterById } from '../encounters';
import type { EncounterId, EncounterLook, Layout } from '../encounters/types';
import { type Add, type PropKind, tallFor } from './props';
import type { Stage } from './types';

// Props the ground plan already lays, by plan; the rest are scattered
const FROM_LAYOUT: Record<Layout, readonly PropKind[]> = {
  grove: ['tree'],
  cavern: ['wall', 'rubble'],
  bridges: [],
  halls: ['wall', 'pillar'],
  ruins: ['wall'],
};
// Props that stand as cover, in the order a look prefers them
const COVER: readonly PropKind[] = ['tree', 'pillar', 'wall', 'rubble'];
// Big objects stand in fewer places than small ones
const BIG: readonly PropKind[] = ['altar', 'sarcophagus', 'post'];
const SCATTER = 5;
const SCATTER_BIG = 3;
const PITS: [number, number] = [3, 4];

/** The look of an encounter, or none. */
export function lookOf(id: EncounterId | undefined): EncounterLook | undefined {
  return id ? encounterById(id).look : undefined;
}

/** The look of a phase's first encounter, which Camps, Events and Towns take. */
export function phaseLook(biome: number): EncounterLook | undefined {
  return ENCOUNTERS[biome]?.[0]?.look;
}

/** The look of the encounter a boss fights in. */
export function bossLook(bossId: string | undefined): EncounterLook | undefined {
  return lookOf(bossId === undefined ? undefined : BOSS_LOOK[bossId]);
}

/** What stands tall about a field: the look's own cover, else the layer's. */
export function coverOf(look: EncounterLook | undefined, biome: number): PropKind {
  return COVER.find((k) => look?.props.includes(k)) ?? tallFor(biome);
}

/** The look's props that no ground plan lays, to scatter about. */
export function decorOf(look: EncounterLook, layout?: Layout): PropKind[] {
  const laid = layout ? FROM_LAYOUT[layout] : [];
  const out: PropKind[] = [];
  for (const kind of look.props) {
    // Pits are chasm cells, laid by layPits
    if (kind !== 'pit' && !laid.includes(kind)) {
      out.push(kind);
    }
  }
  return out;
}

/** Scatters each kind in a few places, each from `place` (null: no room found). */
export function scatter(add: Add, kinds: readonly PropKind[], place: () => Spot | null): void {
  for (const kind of kinds) {
    const n = BIG.includes(kind) ? SCATTER_BIG : SCATTER;
    for (let i = 0; i < n; i++) {
      const at = place();
      if (at) {
        add(kind, at.x, at.z);
      }
    }
  }
}

/**
 * Burial pits as chasm cells: a few blocks of two by two tiles, on open
 * ground from `place`. They block bodies but not sight, as the bridges' chasm.
 */
export function layPits(stage: Stage, rng: RNG, place: () => Spot): void {
  const chasm = stage.chasm ?? [];
  for (let i = rng.int(...PITS); i > 0; i--) {
    const at = place();
    const x = Math.floor(at.x);
    const z = Math.floor(at.z);
    for (const [dx, dz] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      chasm.push({ x: x + dx + 0.5, z: z + dz + 0.5 });
    }
  }
  stage.chasm = chasm;
}
