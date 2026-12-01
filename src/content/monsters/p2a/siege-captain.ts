import { EventPriority } from '../../../core/event-emitter';
import { Hunt } from '../../../sim/ai';
import { SimEvents } from '../../../sim/events';
import { ItemType } from '../../../sim/item';
import type Sim from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import { DamagePriority, Race, Range, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';
import { summon } from '../summon';

// First numbers. fit-story tunes them.
// 0.2 is 20% more damage
const BANNER_BONUS = 0.2;
const BANNER_REACH = 5;

// Fight state: not saved mid-fight. Each banner and the captain that planted it
const BANNERS = new WeakMap<Sim, Map<Unit, Unit>>();
// The captains that have planted a banner already
const PLANTED = new WeakMap<Sim, Set<Unit>>();

function bannersOf(sim: Sim): Map<Unit, Unit> {
  let banners = BANNERS.get(sim);
  if (!banners) {
    banners = new Map();
    BANNERS.set(sim, banners);
  }
  return banners;
}

/** Whether a unit is a captain's war banner. */
export function isBanner(unit: Unit): boolean {
  return bannersOf(unit.sim).has(unit);
}

/** Whether a unit stands within 5 tiles of a standing banner. */
export function nearBanner(unit: Unit): boolean {
  for (const banner of bannersOf(unit.sim).keys()) {
    if (banner.alive && unit.distanceTo(banner) <= BANNER_REACH) {
      return true;
    }
  }
  return false;
}

const WATCHED = new WeakSet<Sim>();

// A monster near a banner hits harder, and a captain's death takes its banner down
function watch(sim: Sim): void {
  if (WATCHED.has(sim)) {
    return;
  }
  WATCHED.add(sim);
  sim.on(SimEvents.UnitDamage, DamagePriority.Pre, (event) => {
    // It counts once, however many banners stand near
    if (
      event.source.side === Side.Monster &&
      event.target.side !== Side.Monster &&
      !isBanner(event.source) &&
      nearBanner(event.source)
    ) {
      event.value *= 1 + BANNER_BONUS;
    }
  });
  sim.on(SimEvents.UnitDies, EventPriority.Post, (event) => {
    // The banner falls with the captain who carried it
    for (const [banner, captain] of bannersOf(sim)) {
      if (captain === event.source) {
        bannersOf(sim).delete(banner);
        banner.hp = 0;
        banner.die(null);
      }
    }
  });
}

/**
 * Siege Captain. Plants a war banner as it wakes. Monsters within 5 tiles of
 * it deal 20% more damage. Mercs break the banner as they break a horn post.
 */
export const PLANT_BANNER: Skill = {
  id: 'siegeBanner',
  name: 'War Banner',
  describe: () =>
    `Plants a war banner when it wakes. Monsters within ${BANNER_REACH} tiles of it deal ${BANNER_BONUS * 100}% more damage.`,
  cost: 0,
  cooldown: 1,
  windup: 0.4,
  recovery: 0.3,
  targeting: Targeting.Self,
  wants(u) {
    return !(PLANTED.get(u.sim)?.has(u) ?? false);
  },
  elite() {
    return false;
  },
  release(u, _target, sim) {
    // Step 1: one banner per captain
    let planted = PLANTED.get(sim);
    if (!planted) {
      planted = new Set();
      PLANTED.set(sim, planted);
    }
    if (planted.has(u)) {
      return;
    }
    planted.add(u);
    // Step 2: it stands where the captain does
    const banner = summon(sim, 'warBanner', u.x, u.z);
    bannersOf(sim).set(banner, u);
    watch(sim);
  },
};

// A captain of the Old King's siege line, with a banner on a tall pole.
// Phase 2, large: the Siege Lines.
const SIEGE_CAPTAIN: MonsterDef = {
  kind: 'siegeCaptain',
  name: 'Siege Captain',
  phase: 1,
  size: 'large',
  faction: 'guard',
  template: fixedStats(
    { hp: 1250, attack: [80, 92], armor: 66, accuracy: 26, evasion: 15 },
    {
      name: 'Siege Captain',
      range: Range.Melee,
      kit: { reach: 1.4, interval: 1.8, hitAt: 0.6, moveSpeed: 1.8, notice: 6 },
      race: Race.Undead,
      hunt: Hunt.Nearest,
      skills: [PLANT_BANNER],
    },
  ),
  threat: 8,
  card: monsterCard('siegeCaptain', 'Siege Captain', 2, {
    fits: [ItemType.Body],
    describe: '+8% max health.',
    modifiers: [{ stat: 'maxHp', percent: 8 }],
  }),
  bestiary: {
    who: 'The officer of a siege line, still holding the field for a king who is long dead.',
    how: 'Plants a war banner as it wakes. Monsters within 5 tiles of the banner deal 20% more damage. Break the banner as you break a horn post, or pull the Pikemen away from it. The banner falls when the captain dies.',
  },
  icon: 'hollowSoldier',
};

export default SIEGE_CAPTAIN;
