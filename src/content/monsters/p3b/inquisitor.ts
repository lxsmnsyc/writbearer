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
const BRAND_COOLDOWN = 10;
const BRAND_TIME = 6;
// 0.3 is 30% more damage taken
const BRAND_MORE = 0.3;
const BRAND_REACH = 10;

/** A merc the Inquisitor has branded: it takes 30% more damage while the brand lasts. */
export const BRANDED: StatusDef = {
  id: 'branded',
  name: 'Branded',
  duration: BRAND_TIME,
  immunity: 0,
  hostile: true,
  endsWithSource: true,
};

const WATCHED = new WeakSet<Sim>();

// The brand adds to the damage the merc takes from the other side
function watch(sim: Sim): void {
  if (WATCHED.has(sim)) {
    return;
  }
  WATCHED.add(sim);
  sim.on(SimEvents.UnitDamage, DamagePriority.Pre, (event) => {
    if (event.source.side === event.target.side || !event.target.statuses.has(BRANDED.id)) {
      return;
    }
    event.value *= 1 + BRAND_MORE;
  });
}

// The nearest merc within reach that carries no brand yet. The bearer is not a merc.
function pickMerc(u: Unit): Unit | null {
  let best: Unit | null = null;
  let bestD = BRAND_REACH;
  for (const m of u.sim.living(Side.Party)) {
    const d = u.distanceTo(m);
    if (m !== u.sim.bearer && !m.statuses.has(BRANDED.id) && d <= bestD) {
      best = m;
      bestD = d;
    }
  }
  return best;
}

/**
 * Inquisitor. Every 10 seconds it brands a merc, shown over it. For 6 seconds
 * the branded merc takes 30% more damage.
 */
export const BRAND: Skill = {
  id: 'inquisitorBrand',
  name: 'Brand',
  describe: () =>
    `Brands a merc every ${BRAND_COOLDOWN} seconds. The branded merc takes ${BRAND_MORE * 100}% more damage for ${BRAND_TIME} seconds.`,
  cost: 0,
  cooldown: BRAND_COOLDOWN,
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
    merc.addStatus(BRANDED, u, BRAND_TIME);
  },
};

// The Church's judge, a tall hat on his head and a hot iron in his hand.
// Phase 3, large: the Scriptorium.
const INQUISITOR: MonsterDef = {
  kind: 'inquisitor',
  name: 'Inquisitor',
  phase: 2,
  size: 'large',
  faction: 'church',
  template: fixedStats(
    { hp: 1800, attack: [104, 122], armor: 84, accuracy: 38, evasion: 26 },
    {
      name: 'Inquisitor',
      range: Range.Melee,
      kit: { reach: 1.3, interval: 1.8, hitAt: 0.55, moveSpeed: 1.8, notice: 6 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Nearest,
      skills: [BRAND],
    },
  ),
  threat: 8,
  card: monsterCard('inquisitor', 'Inquisitor', 3, {
    fits: [ItemType.Weapon],
    describe: '+5 DEX.',
    modifiers: [{ base: 'dex', add: 5 }],
  }),
  bestiary: {
    who: 'The Church’s judge of the scriptorium. What he brands, he has already judged.',
    how: 'Every 10 seconds it brands a merc, shown over it. For 6 seconds the branded merc takes 30% more damage. Guard the branded merc, or kill the Inquisitor: the brand ends with him.',
  },
  icon: 'confessor',
};

export default INQUISITOR;
