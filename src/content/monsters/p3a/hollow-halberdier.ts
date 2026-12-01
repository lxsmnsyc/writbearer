import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import knockback from '../../../sim/knockback';
import { strike } from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import { DamageFlags, Race, Range, Side } from '../../../sim/types';
import { warn } from '../../../sim/warning';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
const SWEEP_DEPTH = 2.5;
// A half circle
const SWEEP_SPREAD = Math.PI;
const SWEEP_WARN = 0.9;
const SWEEP_RATIO = 140;
const SWEEP_COOLDOWN = 6;
const SWEEP_PUSH = 2.5;

/**
 * Hollow Halberdier. Its halberd sweeps a half circle 2.5 tiles deep, shown
 * on the ground first, and knocks back whoever it hits. A wall stops the push.
 */
export const SWEEP: Skill = {
  id: 'halberdSweep',
  name: 'Halberd Sweep',
  describe: () =>
    `Sweeps a half circle ${SWEEP_DEPTH} tiles deep, shown ${SWEEP_WARN} second first, and knocks back whoever it hits.`,
  cost: 0,
  cooldown: SWEEP_COOLDOWN,
  windup: 0.1,
  recovery: SWEEP_WARN + 0.3,
  targeting: Targeting.Enemy,
  wants(u, target) {
    return target !== null && u.distanceTo(target) <= SWEEP_DEPTH;
  },
  elite() {
    return false;
  },
  release(u, target, sim) {
    if (!target) {
      return;
    }
    // Step 1: show the half circle, aimed at the target as it stands now
    u.face(target);
    const angle = Math.atan2(target.z - u.z, target.x - u.x);
    const from = { x: u.x, z: u.z };
    warn(sim, {
      x: from.x,
      z: from.z,
      shape: { kind: 'cone', angle, spread: SWEEP_SPREAD, r: SWEEP_DEPTH },
      windup: SWEEP_WARN,
      spare: Side.Monster,
      source: u,
      // Step 2: whoever is still inside is hit, then pushed away from the halberd
      strike: (v) => {
        strike(u, v, {
          ratio: SWEEP_RATIO,
          flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
        });
        if (v.alive) {
          knockback(u, v, from, SWEEP_PUSH);
        }
      },
    });
  },
};

// A tall soldier of the Old King's drill hall, with a halberd taller than it.
// Phase 3, large: the Barracks.
const HOLLOW_HALBERDIER: MonsterDef = {
  kind: 'hollowHalberdier',
  name: 'Hollow Halberdier',
  phase: 2,
  size: 'large',
  faction: 'guard',
  template: fixedStats(
    { hp: 1750, attack: [102, 112], armor: 88, accuracy: 38, evasion: 26 },
    {
      name: 'Hollow Halberdier',
      range: Range.Melee,
      kit: { reach: 1.6, interval: 1.8, hitAt: 0.6, moveSpeed: 1.9, notice: 6 },
      race: Race.Undead,
      hunt: Hunt.Nearest,
      skills: [SWEEP],
    },
  ),
  threat: 8,
  card: monsterCard('hollowHalberdier', 'Hollow Halberdier', 3, {
    fits: [ItemType.Weapon],
    describe: '+6 STR.',
    modifiers: [{ base: 'str', add: 6 }],
  }),
  bestiary: {
    who: 'A halberdier of the Old King’s guard, still drilling in a hall no one has entered in years.',
    how: 'Sweeps a half circle 2.5 tiles deep, shown on the ground first, and knocks back whoever it hits, though the bearer is hit and never pushed. Step out of the half circle, or fight it from the flanks and at range. A wall behind a merc stops the push, and Fall back clears the arc.',
  },
  icon: 'hollowSoldier',
};

export default HOLLOW_HALBERDIER;
