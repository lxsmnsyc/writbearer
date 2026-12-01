import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import knockback from '../../../sim/knockback';
import { strike } from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import { DamageFlags, Element, Race, Range, Side } from '../../../sim/types';
import { warn } from '../../../sim/warning';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';
import { lineEnd } from '../aim';

// First numbers. fit-story tunes them.
const ROLL_LENGTH = 6;
const ROLL_MIN = 2;
const ROLL_WIDTH = 1.4;
const ROLL_WARN = 1.2;
const ROLL_RATIO = 90;
const ROLL_COOLDOWN = 8;
const ROLL_PUSH = 3;

/**
 * Drowned Miller. Rolls its millstone along a 6 tile line, shown on the
 * ground first. The stone hits whoever it reaches and knocks them back. It
 * rolls at the merc it fights: the bearer cannot be knocked back.
 */
export const MILLSTONE: Skill = {
  id: 'millerStone',
  name: 'Millstone',
  describe: () =>
    `Rolls a millstone along a ${ROLL_LENGTH} tile line, shown ${ROLL_WARN} seconds first. It hits and knocks back whoever it reaches.`,
  cost: 0,
  cooldown: ROLL_COOLDOWN,
  windup: 0.1,
  recovery: ROLL_WARN + 0.3,
  targeting: Targeting.Enemy,
  wants(u, target) {
    return (
      target !== null &&
      target.alive &&
      u.distanceTo(target) <= ROLL_LENGTH &&
      u.distanceTo(target) >= ROLL_MIN
    );
  },
  elite() {
    return false;
  },
  release(u, target, sim) {
    if (!target) {
      return;
    }
    u.face(target);
    // The stone starts where the Miller stands, so a push goes away from it
    const origin = { x: u.x, z: u.z };
    warn(sim, {
      x: u.x,
      z: u.z,
      shape: { kind: 'line', ...lineEnd(u, target, ROLL_LENGTH), width: ROLL_WIDTH },
      windup: ROLL_WARN,
      spare: Side.Monster,
      source: u,
      strike: (v) => {
        strike(u, v, {
          ratio: ROLL_RATIO,
          flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
        });
        if (v.alive) {
          knockback(u, v, origin, ROLL_PUSH);
        }
      },
    });
  },
};

// A drowned miller who still hauls his stone. It goes for the nearest merc.
// Phase 1, large: the Mill Weir.
const DROWNED_MILLER: MonsterDef = {
  kind: 'drownedMiller',
  name: 'Drowned Miller',
  phase: 0,
  size: 'large',
  faction: 'drowned',
  template: fixedStats(
    { hp: 700, attack: [44, 52], armor: 36, accuracy: 15, evasion: 5 },
    {
      name: 'Drowned Miller',
      range: Range.Melee,
      kit: { reach: 1.3, interval: 2, hitAt: 0.6, moveSpeed: 1.5, notice: 5 },
      race: Race.Spirit,
      element: Element.Spectral,
      hunt: Hunt.Nearest,
      skills: [MILLSTONE],
    },
  ),
  threat: 8,
  card: monsterCard('drownedMiller', 'Drowned Miller', 1, {
    fits: [ItemType.Shield],
    describe: '+10 resistance.',
    modifiers: [{ stat: 'resistance', add: 10 }],
  }),
  bestiary: {
    who: 'A miller drowned in his own race. He still carries the stone, and the water still turns it.',
    how: 'Rolls a millstone along a 6 tile line, shown on the ground first. The stone knocks back whoever it hits: step off the line. Spectral, so elemental gear answers it.',
  },
  icon: 'husk',
};

export default DROWNED_MILLER;
