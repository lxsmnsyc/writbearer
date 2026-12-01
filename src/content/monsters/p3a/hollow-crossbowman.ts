import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { strike } from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import { DamageFlags, Race, Range, Side } from '../../../sim/types';
import { warn } from '../../../sim/warning';
import { aimAt, lineEndAtWall, seesAcross } from '../aim';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
const BOLT_LENGTH = 9;
// Never fired point blank
const BOLT_MIN = 2;
const BOLT_WIDTH = 0.9;
const BOLT_WARN = 1;
const BOLT_RATIO = 130;
const BOLT_COOLDOWN = 6;

/**
 * Hollow Crossbowman. Its bolt flies along a line shown on the ground first
 * and hits every merc on the line. A merc that steps off the line is spared.
 */
export const BOLT: Skill = {
  id: 'crossbowBolt',
  name: 'Crossbow Bolt',
  describe: () =>
    `Looses a bolt along a ${BOLT_LENGTH} tile line, shown ${BOLT_WARN} second first, hitting everyone on it.`,
  cost: 0,
  cooldown: BOLT_COOLDOWN,
  windup: 0.1,
  recovery: BOLT_WARN + 0.3,
  targeting: Targeting.Enemy,
  wants(u, target) {
    const aim = aimAt(u, target, BOLT_LENGTH);
    return (
      aim !== null &&
      u.distanceTo(aim) <= BOLT_LENGTH &&
      u.distanceTo(aim) >= BOLT_MIN &&
      seesAcross(u, aim)
    );
  },
  elite() {
    return false;
  },
  release(u, target, sim) {
    const aim = aimAt(u, target, BOLT_LENGTH);
    if (!aim) {
      return;
    }
    // Step 1: show the line from the crossbowman toward its mark
    u.face(aim);
    warn(sim, {
      x: u.x,
      z: u.z,
      shape: { kind: 'line', ...lineEndAtWall(u, aim, BOLT_LENGTH), width: BOLT_WIDTH },
      windup: BOLT_WARN,
      spare: Side.Monster,
      source: u,
      // Step 2: everyone still on the line is hit
      strike: (v) => {
        strike(u, v, {
          ratio: BOLT_RATIO,
          flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
        });
      },
    });
  },
};

// A soldier of the guard's rear rank with a crossbow. It stays back and looses
// bolts down the line.
// Phase 3, small: the Barracks.
const HOLLOW_CROSSBOWMAN: MonsterDef = {
  kind: 'hollowCrossbowman',
  name: 'Hollow Crossbowman',
  phase: 2,
  size: 'small',
  faction: 'guard',
  template: fixedStats(
    { hp: 240, attack: [50, 58], armor: 28, accuracy: 36, evasion: 28 },
    {
      name: 'Hollow Crossbowman',
      range: Range.Ranged,
      kit: { reach: 7, interval: 2.0, hitAt: 0.6, moveSpeed: 2.0, notice: 8 },
      race: Race.Undead,
      hunt: Hunt.Nearest,
      skills: [BOLT],
    },
  ),
  threat: 3,
  card: monsterCard('hollowCrossbowman', 'Hollow Crossbowman', 3, {
    fits: [ItemType.Weapon],
    describe: '+6 DEX.',
    modifiers: [{ base: 'dex', add: 6 }],
  }),
  bestiary: {
    who: 'A crossbowman of the Old King’s guard, hollow under the helm, in the rear rank of the drill hall.',
    how: 'Looses a bolt along a line shown on the ground first, hitting every merc on it. Step off the line, or put Rampart in front.',
  },
  icon: 'hollowSoldier',
};

export default HOLLOW_CROSSBOWMAN;
