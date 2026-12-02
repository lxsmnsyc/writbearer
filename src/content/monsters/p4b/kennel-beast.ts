import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { strike } from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import { DamageFlags, Element, Race, Range, Side } from '../../../sim/types';
import { warn } from '../../../sim/warning';
import { aimAt, seesAcross } from '../aim';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
const LEAP_REACH = 6;
// Never leaps from point blank
const LEAP_MIN = 2;
const LEAP_RADIUS = 1.5;
const LEAP_WARN = 1;
const LEAP_RATIO = 130;
const LEAP_COOLDOWN = 8;

/**
 * Kennel Beast. It leaps at the bearer from up to 6 tiles. A 1.5 tile circle
 * shows where it will land. Whoever stays in the circle is hit, and the beast
 * lands in the middle of it.
 */
export const LEAP: Skill = {
  id: 'kennelLeap',
  name: 'Leap',
  describe: () =>
    `Leaps at the bearer from up to ${LEAP_REACH} tiles, landing in a ${LEAP_RADIUS} tile circle shown ${LEAP_WARN} second first.`,
  cost: 0,
  cooldown: LEAP_COOLDOWN,
  windup: 0.1,
  recovery: LEAP_WARN + 0.3,
  targeting: Targeting.Enemy,
  wants(u, target) {
    const aim = aimAt(u, target, LEAP_REACH);
    return (
      aim !== null &&
      u.distanceTo(aim) <= LEAP_REACH &&
      u.distanceTo(aim) >= LEAP_MIN &&
      seesAcross(u, aim)
    );
  },
  elite() {
    return false;
  },
  release(u, target, sim) {
    // Step 1: mark the ground under the bearer
    const aim = aimAt(u, target, LEAP_REACH);
    if (!aim) {
      return;
    }
    const at = { x: aim.x, z: aim.z };
    u.face(aim);
    warn(sim, {
      x: at.x,
      z: at.z,
      shape: { kind: 'circle', r: LEAP_RADIUS },
      windup: LEAP_WARN,
      spare: Side.Monster,
      source: u,
      // Step 2: whoever stays on the mark is struck
      strike: (v) => {
        strike(u, v, {
          ratio: LEAP_RATIO,
          flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
        });
      },
      // Step 3: the beast lands on the mark, or on the nearest free ground
      done: () => {
        if (!u.alive) {
          return;
        }
        const blocked = sim.nav !== null && !sim.nav.walkable(at.x, at.z);
        const spot = blocked && sim.nav ? sim.nav.free(at.x, at.z) : at;
        u.x = spot.x;
        u.z = spot.z;
        u.route = null;
      },
    });
  },
};

// One of the Old King's hunting beasts, grown huge in the kennels.
// Phase 3, large: the Royal Kennels.
const KENNEL_BEAST: MonsterDef = {
  kind: 'kennelBeast',
  name: 'Kennel Beast',
  phase: 2,
  size: 'large',
  faction: 'hollowed',
  template: fixedStats(
    { hp: 1900, attack: [106, 124], armor: 76, accuracy: 38, evasion: 29 },
    {
      name: 'Kennel Beast',
      range: Range.Melee,
      kit: { reach: 1.4, interval: 1.7, hitAt: 0.5, moveSpeed: 2.4, notice: 8 },
      race: Race.Beast,
      element: Element.Occult,
      hunt: Hunt.Bearer,
      skills: [LEAP],
    },
  ),
  threat: 8,
  card: monsterCard('kennelBeast', 'Kennel Beast', 3, {
    fits: [ItemType.Body],
    describe: '+9% max health.',
    modifiers: [{ stat: 'maxHp', percent: 9 }],
  }),
  bestiary: {
    who: 'A hound of the Old King’s kennels, Hollowed with its keepers and grown to the size of an ox.',
    how: 'Leaps at the bearer from up to 6 tiles and lands in a 1.5 tile circle, shown 1 second first. Move the bearer off the circle. Guard stance and Intercept take the blow for the bearer.',
  },
  icon: 'crawler',
};

export default KENNEL_BEAST;
