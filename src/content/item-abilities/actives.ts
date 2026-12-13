import type { ItemAbility } from '../../sim/item';
import { ROOTED, STAND_FAST, TAUNTED } from '../../sim/statuses';
import { hostiles } from '../../sim/targeting';
import { alliesWithin, fillBar, foesAround } from './near';

type Active = Extract<ItemAbility, { kind: 'active' }>;

const TOLL_SHARE = 0.15;
const STAND_FAST_TAUNT = 3;

/** Sanctuary Bell. Heals every ally within 4 tiles for 15% of its max health. */
export const TOLL: Active = {
  kind: 'active',
  id: 'toll',
  name: 'Toll',
  describe: 'Heals every ally within 4 tiles for 15% of its max health.',
  cooldown: 30,
  radius: 4,
  rule: 'alliesHurt',
  use(unit) {
    for (const ally of alliesWithin(unit, 4)) {
      unit.heal(ally, ally.derived.maxHp * TOLL_SHARE);
    }
  },
};

/** Bastion Shield. Foes within 3 tiles must fight the wearer for 3 s; the wearer takes 25% less damage for 5 s. */
export const STAND_FAST_ABILITY: Active = {
  kind: 'active',
  id: 'standFast',
  name: 'Stand Fast',
  describe:
    'Taunts foes within 3 tiles onto the wearer for 3 seconds. The wearer takes 25% less damage for 5 seconds.',
  cooldown: 30,
  radius: 3,
  rule: 'foesNear',
  use(unit) {
    for (const foe of hostiles(unit)) {
      if (unit.distanceTo(foe) <= 3) {
        foe.aware = true;
        if (foe.addStatus(TAUNTED, unit, STAND_FAST_TAUNT)) {
          foe.target = unit;
        }
      }
    }
    unit.addStatus(STAND_FAST, unit);
  },
};

/** Binding Bolas. Fills the `rooted` bar of the wearer's target and every foe within 2.5 tiles of it. */
export const SNARE: Active = {
  kind: 'active',
  id: 'snare',
  name: 'Snare',
  describe: 'Fills the rooted bar of the target and the foes within 2.5 tiles of it.',
  cooldown: 25,
  radius: 2.5,
  rule: 'targetPack',
  use(unit) {
    const { target } = unit;
    if (!target?.alive) {
      return;
    }
    fillBar(target, ROOTED, unit, 1);
    for (const foe of foesAround(unit, target, 2.5)) {
      fillBar(foe, ROOTED, unit, 1);
    }
  },
};
