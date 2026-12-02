import { EventPriority } from '../../../core/event-emitter';
import { Hunt } from '../../../sim/ai';
import { SimEvents } from '../../../sim/events';
import { ItemType } from '../../../sim/item';
import type Sim from '../../../sim/sim';
import { Element, Race, Range, Side, ValuePriority } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import { type Zone, setZone, within } from '../../../sim/zone';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
export const SMOKE_R = 3;
// A zone lasts until its bearer falls
const SMOKE_LIFE = 1e9;

// Fight state: not saved mid-fight. Each living bearer and its smoke
const SMOKES = new WeakMap<Sim, Map<Unit, Zone>>();

function smokesOf(sim: Sim): Map<Unit, Zone> {
  let smokes = SMOKES.get(sim);
  if (!smokes) {
    smokes = new Map();
    SMOKES.set(sim, smokes);
  }
  return smokes;
}

/** Whether a point lies in the smoke of a living Censer-Bearer. */
export function inSmoke(sim: Sim, at: { x: number; z: number }): boolean {
  for (const [bearer, zone] of smokesOf(sim)) {
    if (bearer.alive && within(zone, at)) {
      return true;
    }
  }
  return false;
}

const WATCHED = new WeakSet<Sim>();

// The smoke follows its bearer, and ranged hits from outside cannot pick what stands in it
function watch(sim: Sim): void {
  if (WATCHED.has(sim)) {
    return;
  }
  WATCHED.add(sim);
  sim.on(SimEvents.Tick, EventPriority.Post, () => {
    for (const [bearer, zone] of smokesOf(sim)) {
      if (bearer.alive) {
        zone.x = bearer.x;
        zone.z = bearer.z;
      } else {
        // The smoke lifts when its bearer falls
        zone.life = 0;
        smokesOf(sim).delete(bearer);
      }
    }
  });
  sim.on(SimEvents.CheckTarget, ValuePriority.Post, (event) => {
    // Only a shot or a spell from a ranged merc outside the smoke is refused.
    // A melee merc may pick a target in it, and walks in to reach it. Area
    // damage does not ask.
    if (
      event.source.side === Side.Monster ||
      event.target.side !== Side.Monster ||
      event.source.job.range !== Range.Ranged
    ) {
      return;
    }
    if (inSmoke(sim, event.target) && !inSmoke(sim, event.source)) {
      event.allowed = false;
      event.approach = true;
    }
  });
}

/** Sets a bearer up: its smoke fills 3 tiles around it and moves with it. */
export function censerSteps(unit: Unit, _template: unknown, sim: Sim): void {
  const zone = setZone(sim, {
    kind: 'censerSmoke',
    owner: unit,
    x: unit.x,
    z: unit.z,
    r: SMOKE_R,
    life: SMOKE_LIFE,
    element: Element.Neutral,
  });
  smokesOf(sim).set(unit, zone);
  watch(sim);
}

// A penitent who swings a great censer. Its smoke hides whoever stands in it.
// Phase 3, large: the Cathedral of the Seal.
const CENSER_BEARER: MonsterDef = {
  kind: 'censerBearer',
  name: 'Censer-Bearer',
  phase: 2,
  size: 'large',
  faction: 'church',
  template: fixedStats(
    { hp: 2100, attack: [96, 106], armor: 90, accuracy: 37, evasion: 25 },
    {
      name: 'Censer-Bearer',
      range: Range.Melee,
      kit: { reach: 1.6, interval: 1.9, hitAt: 0.6, moveSpeed: 1.6, notice: 5 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 8,
  card: monsterCard('censerBearer', 'Censer-Bearer', 3, {
    fits: [ItemType.Shield],
    describe: '+12 resistance.',
    modifiers: [{ stat: 'resistance', add: 12 }],
  }),
  bestiary: {
    who: 'A penitent of the Church’s last stand, swinging a great censer on a chain.',
    how: 'Its smoke fills 3 tiles around it and moves with it. Shots and spells from outside the smoke cannot target what stands in it, though area damage still lands. Send melee mercs into the smoke and kill the bearer first: the smoke lifts when it falls.',
  },
  icon: 'penitent',
  steps: [censerSteps],
};

export default CENSER_BEARER;
