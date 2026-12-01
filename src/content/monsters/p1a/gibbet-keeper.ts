import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { strike } from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import { DamageFlags, Race, Range, Side } from '../../../sim/types';
import { warn } from '../../../sim/warning';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';
import { lineEnd } from '../aim';

// First numbers. fit-story tunes them.
const CHOP_LENGTH = 3;
const CHOP_WIDTH = 1.2;
const CHOP_WARN = 1;
const CHOP_RATIO = 180;
const CHOP_COOLDOWN = 5;

/**
 * Gibbet Keeper. Its chop lands along a 3 tile line, shown on the ground
 * first. Whoever is still on the line when it fills is struck.
 */
export const CHOP: Skill = {
  id: 'gibbetChop',
  name: 'Gibbet Chop',
  describe: () =>
    `Chops along a ${CHOP_LENGTH} tile line, shown ${CHOP_WARN} second first, hitting all on it.`,
  cost: 0,
  cooldown: CHOP_COOLDOWN,
  windup: 0.1,
  recovery: CHOP_WARN + 0.3,
  targeting: Targeting.Enemy,
  wants(u, target) {
    return target !== null && target.alive && u.distanceTo(target) <= CHOP_LENGTH - 0.5;
  },
  elite() {
    return false;
  },
  release(u, target, sim) {
    if (!target) {
      return;
    }
    u.face(target);
    warn(sim, {
      x: u.x,
      z: u.z,
      shape: { kind: 'line', ...lineEnd(u, target, CHOP_LENGTH), width: CHOP_WIDTH },
      windup: CHOP_WARN,
      spare: Side.Monster,
      source: u,
      strike: (v) => {
        strike(u, v, {
          ratio: CHOP_RATIO,
          flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
        });
      },
    });
  },
};

// A hooded executioner of the Old King's guard with a great axe. Its Husks
// come from the large monster's call (src/game/captains.ts).
// Phase 1, large: the Burned Village.
const GIBBET_KEEPER: MonsterDef = {
  kind: 'gibbetKeeper',
  name: 'Gibbet Keeper',
  phase: 0,
  size: 'large',
  faction: 'guard',
  template: fixedStats(
    { hp: 720, attack: [50, 58], armor: 40, accuracy: 16, evasion: 4 },
    {
      name: 'Gibbet Keeper',
      range: Range.Melee,
      kit: { reach: 1.4, interval: 2, hitAt: 0.6, moveSpeed: 1.6, notice: 5 },
      race: Race.Undead,
      hunt: Hunt.Bearer,
      skills: [CHOP],
    },
  ),
  threat: 8,
  card: monsterCard('gibbetKeeper', 'Gibbet Keeper', 1, {
    fits: [ItemType.Weapon],
    describe: '+4 STR.',
    modifiers: [{ base: 'str', add: 4 }],
  }),
  bestiary: {
    who: 'The Old King’s executioner. The gallows still stand in the village, and he still keeps them.',
    how: 'Its chop lands along a 3 tile line, shown on the ground first: step off the line. It calls Husks up from the gallows, so kill it before they pile up.',
  },
  icon: 'hollowSoldier',
};

export default GIBBET_KEEPER;
