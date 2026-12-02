import { EventPriority } from '../../../core/event-emitter';
import { Hunt } from '../../../sim/ai';
import { SimEvents } from '../../../sim/events';
import { ItemType } from '../../../sim/item';
import type Sim from '../../../sim/sim';
import type { StatusDef } from '../../../sim/status';
import { DamagePriority, Element, Race, Range, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import type { SpawnStep } from '../spawn-steps';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
const RELIC_REACH = 6;

const WATCHED = new WeakSet<Sim>();

/**
 * Held by a relic: the monster cannot fall below 1 health. The Bearer gives
 * it to the other monsters within 6 tiles, bosses excepted. It ends when the
 * Bearer dies or the monster leaves the 6 tiles.
 */
export const RELIC_HELD: StatusDef = {
  id: 'relicHeld',
  name: 'Relic-held',
  duration: 0.5,
  immunity: 0,
  endsWithSource: true,
  tick: (s) => {
    if (s.unit.distanceTo(s.source) > RELIC_REACH) {
      s.unit.removeStatus(RELIC_HELD.id);
    }
  },
};

// A monster the relic can hold: a written monster, not the Bearer, a boss or the Creditor
function holdable(m: Unit): boolean {
  return m.kind !== 'reliquaryBearer' && m.phase !== null;
}

// The relic's hold: a monster near a living Bearer cannot fall below 1 health, from any damage
function watch(sim: Sim): void {
  if (WATCHED.has(sim)) {
    return;
  }
  WATCHED.add(sim);
  // Step 1: each tick, every holdable monster within 6 tiles of a Bearer is held
  sim.on(SimEvents.Tick, EventPriority.Pre, () => {
    for (const bearer of sim.living(Side.Monster)) {
      if (bearer.kind !== 'reliquaryBearer') {
        continue;
      }
      for (const m of sim.living(Side.Monster)) {
        if (holdable(m) && bearer.distanceTo(m) <= RELIC_REACH) {
          m.addStatus(RELIC_HELD, bearer, RELIC_HELD.duration);
        }
      }
    }
  });
  // Step 2: before the blow is taken off health, leave 1 behind
  sim.on(SimEvents.UnitDamage, DamagePriority.Pre, (event) => {
    const { target } = event;
    if (target.alive && target.statuses.has(RELIC_HELD.id)) {
      event.value = Math.min(event.value, Math.max(0, target.hp - 1));
    }
  });
}

// Sets the hold up in the sim the first Bearer spawns in
const relicSteps: SpawnStep = (unit, _template, sim) => {
  if (unit.kind === 'reliquaryBearer') {
    watch(sim);
  }
};

// A Church relic carrier, a reliquary box strapped to its back.
// Phase 3, large: the Reliquary.
const RELIQUARY_BEARER: MonsterDef = {
  kind: 'reliquaryBearer',
  name: 'Reliquary Bearer',
  phase: 2,
  size: 'large',
  faction: 'church',
  template: fixedStats(
    { hp: 2200, attack: [96, 110], armor: 82, accuracy: 36, evasion: 27 },
    {
      name: 'Reliquary Bearer',
      range: Range.Melee,
      kit: { reach: 1.4, interval: 2.1, hitAt: 0.6, moveSpeed: 1.6, notice: 6 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 8,
  card: monsterCard('reliquaryBearer', 'Reliquary Bearer', 3, {
    fits: [ItemType.Accessory],
    describe: '+10 resistance.',
    modifiers: [{ stat: 'resistance', add: 10 }],
  }),
  bestiary: {
    who: 'A bearer of the Church’s relics, carrying them to the seal in a box of gold and bone.',
    how: 'While it lives, monsters within 6 tiles of it cannot fall below 1 health. Kill it first, or pull the monsters away from it.',
  },
  icon: 'cantor',
  steps: [relicSteps],
};

export default RELIQUARY_BEARER;
