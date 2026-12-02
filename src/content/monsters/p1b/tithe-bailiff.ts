import { EventPriority } from '../../../core/event-emitter';
import { Hunt } from '../../../sim/ai';
import { SimEvents } from '../../../sim/events';
import { ItemType } from '../../../sim/item';
import type Sim from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import type { StatusDef } from '../../../sim/status';
import { DamagePriority, Element, Race, Range, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
const MARK_COOLDOWN = 10;
// The longest a mark stays if the merc never hits the Bailiff
const MARK_TIME = 30;
// 0.3 is 30% less damage
const MARK_CUT = 0.3;
const MARK_REACH = 10;

/** A merc the Bailiff has written down: it deals less damage until it hits the Bailiff. */
export const TITHED: StatusDef = {
  id: 'tithed',
  name: 'Tithed',
  duration: MARK_TIME,
  immunity: 0,
  hostile: true,
};

const WATCHED = new WeakSet<Sim>();

// The mark cuts damage out, and a hit on its Bailiff lifts it
function watch(sim: Sim): void {
  if (WATCHED.has(sim)) {
    return;
  }
  WATCHED.add(sim);
  // The marks end with their Bailiff
  sim.on(SimEvents.UnitDies, EventPriority.Post, (event) => {
    if (event.source.kind !== 'titheBailiff') {
      return;
    }
    for (const m of sim.units) {
      if (m.statuses.get(TITHED.id)?.source === event.source) {
        m.removeStatus(TITHED.id);
      }
    }
  });
  sim.on(SimEvents.UnitDamage, DamagePriority.Pre, (event) => {
    const mark = event.source.statuses.get(TITHED.id);
    if (!mark || event.source.side === event.target.side) {
      return;
    }
    if (event.target === mark.source) {
      // The hit that reaches the Bailiff lands in full and ends the mark
      event.source.removeStatus(TITHED.id);
      return;
    }
    event.value *= 1 - MARK_CUT;
  });
}

// The nearest merc within reach that carries no mark yet. The bearer is not a merc.
function pickMerc(u: Unit): Unit | null {
  let best: Unit | null = null;
  let bestD = MARK_REACH;
  for (const m of u.sim.living(Side.Party)) {
    const d = u.distanceTo(m);
    if (m !== u.sim.bearer && !m.statuses.has(TITHED.id) && d <= bestD) {
      best = m;
      bestD = d;
    }
  }
  return best;
}

/**
 * Tithe Bailiff. Every 10 seconds it marks a merc. The marked merc deals 30%
 * less damage until it hits the Bailiff.
 */
export const MARK: Skill = {
  id: 'bailiffMark',
  name: 'Write Down',
  describe: () =>
    `Marks a merc every ${MARK_COOLDOWN} seconds. The marked merc deals ${MARK_CUT * 100}% less damage until it hits the Bailiff.`,
  cost: 0,
  cooldown: MARK_COOLDOWN,
  windup: 0.5,
  recovery: 0.4,
  targeting: Targeting.Self,
  wants(u) {
    return pickMerc(u) !== null;
  },
  elite() {
    return false;
  },
  release(u, _target, sim) {
    const merc = pickMerc(u);
    if (!merc) {
      return;
    }
    watch(sim);
    merc.addStatus(TITHED, u, MARK_TIME);
  },
};

// The Church's bailiff, a ledger in one hand and a cudgel in the other.
// Phase 1, large: the Tithe Barn.
const TITHE_BAILIFF: MonsterDef = {
  kind: 'titheBailiff',
  name: 'Tithe Bailiff',
  phase: 0,
  size: 'large',
  faction: 'church',
  template: fixedStats(
    { hp: 680, attack: [44, 52], armor: 38, accuracy: 16, evasion: 5 },
    {
      name: 'Tithe Bailiff',
      range: Range.Melee,
      kit: { reach: 1.3, interval: 1.8, hitAt: 0.55, moveSpeed: 1.8, notice: 6 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Nearest,
      skills: [MARK],
    },
  ),
  threat: 8,
  card: monsterCard('titheBailiff', 'Tithe Bailiff', 1, {
    fits: [ItemType.Weapon],
    describe: '+4 DEX.',
    modifiers: [{ base: 'dex', add: 4 }],
  }),
  bestiary: {
    who: 'The Church’s bailiff of the tithe barn. What he writes in the ledger, he collects.',
    how: 'Every 10 seconds it marks a merc, shown over it. The marked merc deals 30% less damage until it hits the Bailiff. Send the marked merc at it, or use ranged mercs.',
  },
  icon: 'confessor',
};

export default TITHE_BAILIFF;
