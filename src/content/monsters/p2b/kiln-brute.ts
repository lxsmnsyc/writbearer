import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { strike } from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import { DamageFlags, Element, Race, Range, Side } from '../../../sim/types';
import { warn } from '../../../sim/warning';
import { aimAt } from '../aim';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';
import { FIRE_R, FIRE_TIME, lightGround } from './fire';

// First numbers. fit-story tunes them.
const POT_REACH = 9;
const POT_WARN = 1.2;
const POT_RATIO = 130;
const POT_COOLDOWN = 9;

/**
 * Kiln Brute. Hurls a pot of slag at a 2 tile circle, shown first. Whoever
 * stands in it when it fills is struck, and the circle burns for 5 seconds.
 */
export const SLAG_POT: Skill = {
  id: 'slagPot',
  name: 'Slag Pot',
  describe: () =>
    `Hurls a pot of slag at a ${FIRE_R} tile circle, shown ${POT_WARN} seconds first. The circle burns for ${FIRE_TIME} seconds.`,
  cost: 0,
  cooldown: POT_COOLDOWN,
  windup: 0.4,
  recovery: 0.5,
  targeting: Targeting.Enemy,
  wants(u, target) {
    const at = aimAt(u, target);
    return at !== null && at.alive && u.distanceTo(at) <= POT_REACH;
  },
  elite() {
    return false;
  },
  release(u, target, sim) {
    // Step 1: aim at the bearer while it lives, else the current target
    const at = aimAt(u, target);
    if (!at) {
      return;
    }
    u.face(at);
    const spot = { x: at.x, z: at.z };
    // Step 2: show the circle, then strike whoever stays in it
    warn(sim, {
      x: spot.x,
      z: spot.z,
      shape: { kind: 'circle', r: FIRE_R },
      windup: POT_WARN,
      spare: Side.Monster,
      source: u,
      strike: (v) => {
        strike(u, v, {
          ratio: POT_RATIO,
          element: Element.Fire,
          flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
        });
      },
      // Step 3: the slag stays and burns
      done: () => {
        lightGround(sim, u, 'slagFire', spot.x, spot.z);
      },
    });
  },
};

// A kiln hand of the Old King's works in a leather apron, with a pot of slag.
// Phase 2, large: the Ember Kilns.
const KILN_BRUTE: MonsterDef = {
  kind: 'kilnBrute',
  name: 'Kiln Brute',
  phase: 1,
  size: 'large',
  faction: 'guard',
  template: fixedStats(
    { hp: 1350, attack: [78, 90], armor: 68, accuracy: 26, evasion: 15 },
    {
      name: 'Kiln Brute',
      range: Range.Melee,
      kit: { reach: 1.4, interval: 1.9, hitAt: 0.6, moveSpeed: 1.7, notice: 6 },
      race: Race.Undead,
      hunt: Hunt.Bearer,
      skills: [SLAG_POT],
    },
  ),
  threat: 8,
  card: monsterCard('kilnBrute', 'Kiln Brute', 2, {
    fits: [ItemType.Body],
    describe: '+8% max health.',
    modifiers: [{ stat: 'maxHp', percent: 8 }],
  }),
  bestiary: {
    who: 'A hollow kiln hand in a scorched apron, still feeding fires that went out long ago.',
    how: 'Hurls a pot of slag at the bearer, a 2 tile circle shown 1.2 seconds first. The slag burns the ground for 5 seconds. Step off the circle, and keep out of the fire.',
  },
  icon: 'hollowSoldier',
};

export default KILN_BRUTE;
