import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { strike } from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import { ROOTED } from '../../../sim/statuses';
import { DamageFlags, Race, Range, Rank, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import { warn } from '../../../sim/warning';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';
import { aimAt, lineEnd } from '../aim';

// First numbers. fit-story tunes them.
const HOOK_LENGTH = 7;
const HOOK_MIN = 3;
const HOOK_WIDTH = 1;
const HOOK_WARN = 1;
const HOOK_RATIO = 60;
const HOOK_COOLDOWN = 9;
// How long the hooked unit is held after it lands, how near its pack it is
// dragged, and how far from the Warden a pack still counts
const HOOK_HOLD = 1.5;
const DRAG_STOP = 1.5;
const PACK_REACH = 6;
const STEP = 0.25;

// The spot the Warden drags to: the middle of the monsters around it, else itself
function packSpot(warden: Unit): { x: number; z: number } {
  let x = warden.x;
  let z = warden.z;
  let n = 1;
  for (const m of warden.sim.living(Side.Monster)) {
    if (m !== warden && warden.distanceTo(m) <= PACK_REACH) {
      x += m.x;
      z += m.z;
      n++;
    }
  }
  return { x: x / n, z: z / n };
}

// Moves a unit toward a spot in small steps, stopping at a wall or `stop` tiles short
function drag(victim: Unit, to: { x: number; z: number }, stop: number): void {
  const { nav } = victim.sim;
  while (Math.hypot(to.x - victim.x, to.z - victim.z) > stop) {
    const d = Math.hypot(to.x - victim.x, to.z - victim.z);
    const x = victim.x + ((to.x - victim.x) / d) * STEP;
    const z = victim.z + ((to.z - victim.z) / d) * STEP;
    if (nav && !nav.walkable(x, z)) {
      break;
    }
    victim.x = x;
    victim.z = z;
  }
  // The old route no longer starts where the unit stands
  victim.route = null;
}

/**
 * Chain Warden. Throws a hook at the bearer along a line shown on the ground
 * first. Whoever it catches is dragged toward the Warden's pack and held a
 * moment.
 */
export const HOOK: Skill = {
  id: 'wardenHook',
  name: 'Hook',
  describe: () =>
    `Throws a hook along a ${HOOK_LENGTH} tile line, shown ${HOOK_WARN} second first, and drags whoever it catches toward its pack.`,
  cost: 0,
  cooldown: HOOK_COOLDOWN,
  windup: 0.1,
  recovery: HOOK_WARN + 0.3,
  targeting: Targeting.Enemy,
  wants(u, target) {
    const aim = aimAt(u, target);
    return aim !== null && u.distanceTo(aim) <= HOOK_LENGTH && u.distanceTo(aim) >= HOOK_MIN;
  },
  elite() {
    return false;
  },
  release(u, target, sim) {
    const aim = aimAt(u, target);
    if (!aim) {
      return;
    }
    u.face(aim);
    warn(sim, {
      x: u.x,
      z: u.z,
      shape: { kind: 'line', ...lineEnd(u, aim, HOOK_LENGTH), width: HOOK_WIDTH },
      windup: HOOK_WARN,
      spare: Side.Monster,
      source: u,
      strike: (v) => {
        strike(u, v, {
          ratio: HOOK_RATIO,
          flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
        });
        if (v.alive && v.rank !== Rank.Boss) {
          drag(v, packSpot(u), DRAG_STOP);
          v.addStatus(ROOTED, u, HOOK_HOLD);
        }
      },
    });
  },
};

// A guard of the Rim with a hook on a long chain. It hooks the bearer from
// afar and hauls it back to the squad.
// Phase 1, large: the Rim.
const CHAIN_WARDEN: MonsterDef = {
  kind: 'chainWarden',
  name: 'Chain Warden',
  phase: 0,
  size: 'large',
  faction: 'guard',
  template: fixedStats(
    { hp: 760, attack: [48, 56], armor: 45, accuracy: 17, evasion: 5 },
    {
      name: 'Chain Warden',
      range: Range.Melee,
      kit: { reach: 1.3, interval: 1.8, hitAt: 0.6, moveSpeed: 1.7, notice: 6 },
      race: Race.Undead,
      hunt: Hunt.Bearer,
      skills: [HOOK],
    },
  ),
  threat: 8,
  card: monsterCard('chainWarden', 'Chain Warden', 1, {
    fits: [ItemType.Shield],
    describe: '+12 resistance.',
    modifiers: [{ stat: 'resistance', add: 12 }],
  }),
  bestiary: {
    who: 'A warden of the Old King’s guard, set at the edge of the chasm so that no one leaves the road.',
    how: 'Throws a hook at the bearer along a line shown on the ground first, and drags it toward its pack. Keep the bearer behind a merc, and stun it to break the throw.',
  },
  icon: 'confessor',
};

export default CHAIN_WARDEN;
