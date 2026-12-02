import { EventPriority } from '../../../core/event-emitter';
import { Hunt } from '../../../sim/ai';
import { SimEvents } from '../../../sim/events';
import { ItemType } from '../../../sim/item';
import type Sim from '../../../sim/sim';
import type { StatusDef } from '../../../sim/status';
import { DamagePriority, Element, Race, Range } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
// 0.1 is 10% more attack for each Courtier that fell
const GROWTH = 0.1;
const GROWTH_REACH = 6;

/** The Noble's growth: one stack for each Courtier that died near it, kept for the area. */
export const COURTED: StatusDef = {
  id: 'courted',
  name: 'Courted',
  duration: 3600,
  immunity: 0,
  maxStacks: 30,
};

// Fight state: not saved mid-fight. The Nobles of each sim
const NOBLES = new WeakMap<Sim, Set<Unit>>();

function noblesOf(sim: Sim): Set<Unit> {
  let nobles = NOBLES.get(sim);
  if (!nobles) {
    nobles = new Set();
    NOBLES.set(sim, nobles);
  }
  return nobles;
}

/** How many Courtiers have died near a Noble, for the rest of the area. */
export function courtiersFallen(noble: Unit): number {
  return noble.statuses.get(COURTED.id)?.stacks ?? 0;
}

/** The multiplier on a Noble's damage, from the Courtiers that died near it. */
export function nobleGrowth(noble: Unit): number {
  return 1 + GROWTH * courtiersFallen(noble);
}

const WATCHED = new WeakSet<Sim>();

// Counts the Courtiers that die near a Noble, and raises the Noble's damage by it
function watch(sim: Sim): void {
  if (WATCHED.has(sim)) {
    return;
  }
  WATCHED.add(sim);
  sim.on(SimEvents.UnitDies, EventPriority.Post, (event) => {
    // Step 1: only a Courtier counts, not the Hollowed
    if (event.source.kind !== 'hollowedCourtier') {
      return;
    }
    // Step 2: every living Noble within 6 tiles grows
    for (const noble of noblesOf(sim)) {
      if (noble.alive && noble.distanceTo(event.source) <= GROWTH_REACH) {
        noble.addStatus(COURTED, noble);
      }
    }
  });
  sim.on(SimEvents.UnitDamage, DamagePriority.Pre, (event) => {
    if (event.source.kind === 'hollowedNoble') {
      event.value *= nobleGrowth(event.source);
    }
  });
}

/** Sets a Noble up: it listens for Courtiers dying near it. */
export function nobleSteps(unit: Unit, _template: unknown, sim: Sim): void {
  noblesOf(sim).add(unit);
  watch(sim);
}

// A mad courtier in rotten finery. It grows on the deaths of its Courtiers.
// Phase 3, large: the Palace Plazas.
const HOLLOWED_NOBLE: MonsterDef = {
  kind: 'hollowedNoble',
  name: 'Hollowed Noble',
  phase: 2,
  size: 'large',
  faction: 'hollowed',
  template: fixedStats(
    { hp: 1700, attack: [100, 110], armor: 72, accuracy: 38, evasion: 28 },
    {
      name: 'Hollowed Noble',
      range: Range.Melee,
      kit: { reach: 1.2, interval: 1.6, hitAt: 0.55, moveSpeed: 2.0, notice: 6 },
      race: Race.Human,
      element: Element.Occult,
      attackElement: Element.Occult,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 8,
  card: monsterCard('hollowedNoble', 'Hollowed Noble', 3, {
    fits: [ItemType.Accessory],
    describe: '+6 WIL.',
    modifiers: [{ base: 'wil', add: 6 }],
  }),
  bestiary: {
    who: 'A mad courtier in rotten finery, holding court over the Hollowed in the plazas.',
    how: 'Each Courtier that dies within 6 tiles of it gives it 10% more attack for the rest of the area. Kill it first, or pull the Courtiers away from it before they fall.',
  },
  icon: 'hollowed',
  steps: [nobleSteps],
};

export default HOLLOWED_NOBLE;
