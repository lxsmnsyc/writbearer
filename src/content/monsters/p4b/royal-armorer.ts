import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { type Skill, Targeting } from '../../../sim/skill';
import type { StatusDef } from '../../../sim/status';
import { Race, Range, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
const TEMPER_COOLDOWN = 8;
const TEMPER_ARMOR = 20;
// A monster holds at most 3 gifts, so 60 armor
const TEMPER_MAX = 3;
const TEMPER_REACH = 10;
// Long enough to last the fight: it ends when the Armorer dies
const TEMPER_TIME = 3600;

/** Plate the Armorer tempered: 20 armor a gift, up to 60. It ends when the Armorer dies. */
export const TEMPERED: StatusDef = {
  id: 'tempered',
  name: 'Tempered',
  duration: TEMPER_TIME,
  immunity: 0,
  maxStacks: TEMPER_MAX,
  endsWithSource: true,
  modifiers: (s) => [{ stat: 'armor', add: s.power * s.stacks }],
};

// The nearest other monster in reach that has room for another gift
function pickMonster(u: Unit): Unit | null {
  let best: Unit | null = null;
  let bestD = TEMPER_REACH;
  for (const m of u.sim.living(Side.Monster)) {
    const d = u.distanceTo(m);
    const have = m.statuses.get(TEMPERED.id)?.stacks ?? 0;
    if (m !== u && have < TEMPER_MAX && d <= bestD) {
      best = m;
      bestD = d;
    }
  }
  return best;
}

/**
 * Royal Armorer. Every 8 seconds it tempers the plate of the nearest other
 * monster: 20 more armor, up to 60 for each monster.
 */
export const TEMPER: Skill = {
  id: 'armorerTemper',
  name: 'Temper',
  describe: () =>
    `Every ${TEMPER_COOLDOWN} seconds gives the nearest monster ${TEMPER_ARMOR} more armor, up to ${TEMPER_ARMOR * TEMPER_MAX} a monster.`,
  cost: 0,
  cooldown: TEMPER_COOLDOWN,
  windup: 0.4,
  recovery: 0.3,
  targeting: Targeting.Self,
  wants(u) {
    return pickMonster(u) !== null;
  },
  elite() {
    return false;
  },
  release(u) {
    // Step 1: pick the nearest monster that can take more
    const m = pickMonster(u);
    if (!m) {
      return;
    }
    // Step 2: one more gift of armor
    m.addStatus(TEMPERED, u, TEMPER_TIME, TEMPER_ARMOR);
  },
};

// The Old King's armorer, still at his forge, with a hammer and an anvil on his back.
// Phase 3, large: the Armory.
const ROYAL_ARMORER: MonsterDef = {
  kind: 'royalArmorer',
  name: 'Royal Armorer',
  phase: 2,
  size: 'large',
  faction: 'guard',
  template: fixedStats(
    { hp: 1950, attack: [98, 114], armor: 90, accuracy: 36, evasion: 25 },
    {
      name: 'Royal Armorer',
      range: Range.Melee,
      kit: { reach: 1.4, interval: 2, hitAt: 0.6, moveSpeed: 1.6, notice: 6 },
      race: Race.Undead,
      hunt: Hunt.Nearest,
      skills: [TEMPER],
    },
  ),
  threat: 8,
  card: monsterCard('royalArmorer', 'Royal Armorer', 3, {
    fits: [ItemType.Body],
    describe: '+20 armor.',
    modifiers: [{ stat: 'armor', add: 20 }],
  }),
  bestiary: {
    who: 'The armorer who tempered the Old King’s guard, and still tempers it.',
    how: 'Every 8 seconds it gives the nearest monster 20 more armor, up to 60 a monster. The armor ends when the Armorer dies. Kill it first. Spells ignore plate, and Sunder strips it.',
  },
  icon: 'hollowSoldier',
};

export default ROYAL_ARMORER;
