import { Hunt } from '../../../sim/ai';
import { reveal } from '../../../sim/concealment';
import { ItemType } from '../../../sim/item';
import { strike } from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import type { StatusDef } from '../../../sim/status';
import { STUN } from '../../../sim/statuses';
import { DamageFlags, Race, Range, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import { warn } from '../../../sim/warning';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
const DIVE_REACH = 12;
// Seconds under water: the ring shows for this long
const DIVE_TIME = 2;
const DIVE_RADIUS = 1.6;
const DIVE_RATIO = 110;
const DIVE_COOLDOWN = 12;
// Seconds a merc stays knocked down
const KNOCK_TIME = 1.5;
// Seconds it cannot act after it rises
const RISE_TIME = 0.4;

/** Under the water: it cannot act, and the other side cannot pick it as a target. */
export const SUBMERGED: StatusDef = {
  id: 'submerged',
  name: 'Submerged',
  duration: DIVE_TIME + RISE_TIME,
  immunity: 0,
  disables: true,
};

interface Spot {
  x: number;
  z: number;
}

// The nearest merc within reach. The bearer is not a merc.
function pickMerc(u: Unit): Unit | null {
  let best: Unit | null = null;
  let bestD = DIVE_REACH;
  for (const m of u.sim.living(Side.Party)) {
    const d = u.distanceTo(m);
    if (m !== u.sim.bearer && d <= bestD) {
      best = m;
      bestD = d;
    }
  }
  return best;
}

// Moves the diver to the spot it rises at, and shows it again. If the spot
// was blocked meanwhile, it rises where it sank.
function rise(u: Unit, spot: Spot, start: Spot): void {
  if (!u.hidden) {
    return;
  }
  const to = u.sim.nav && !u.sim.nav.walkable(spot.x, spot.z) ? start : spot;
  u.x = to.x;
  u.z = to.z;
  reveal(u, null);
}

/**
 * Drowned Diver. It sinks into the water and rises under a merc 2 seconds
 * later. A ring shows where, and whoever stays in it is hit and knocked down.
 */
export const DIVE: Skill = {
  id: 'diverDive',
  name: 'Dive',
  describe: () =>
    `Sinks, then rises ${DIVE_TIME} seconds later under a merc, shown as a ${DIVE_RADIUS} tile ring first. It knocks down whoever stays in the ring.`,
  cost: 0,
  cooldown: DIVE_COOLDOWN,
  windup: 0.4,
  recovery: 0.2,
  targeting: Targeting.Self,
  wants(u) {
    return pickMerc(u) !== null;
  },
  elite() {
    return false;
  },
  release(u, _target, sim) {
    // Step 1: pick the merc and sink
    const merc = pickMerc(u);
    if (!merc) {
      return;
    }
    const spot = { x: merc.x, z: merc.z };
    const start = { x: u.x, z: u.z };
    u.hidden = true;
    u.addStatus(SUBMERGED, u, DIVE_TIME + RISE_TIME);
    // Step 2: show the ring, then rise and strike whoever stays in it
    warn(sim, {
      x: spot.x,
      z: spot.z,
      shape: { kind: 'circle', r: DIVE_RADIUS },
      windup: DIVE_TIME,
      spare: Side.Monster,
      source: u,
      strike: (v) => {
        rise(u, spot, start);
        strike(u, v, {
          ratio: DIVE_RATIO,
          flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
        });
        // Step 3: knock the merc down
        v.addStatus(STUN, u, KNOCK_TIME);
      },
      // It rises even when nobody stayed in the ring
      done: () => {
        rise(u, spot, start);
      },
    });
  },
};

// A drowned hand in a brass diving helm, still walking the cistern floor.
// Phase 3, large: the Cistern.
const DROWNED_DIVER: MonsterDef = {
  kind: 'drownedDiver',
  name: 'Drowned Diver',
  phase: 2,
  size: 'large',
  faction: 'drowned',
  template: fixedStats(
    { hp: 1700, attack: [100, 118], armor: 78, accuracy: 37, evasion: 28 },
    {
      name: 'Drowned Diver',
      range: Range.Melee,
      kit: { reach: 1.4, interval: 1.9, hitAt: 0.6, moveSpeed: 1.7, notice: 6 },
      race: Race.Undead,
      hunt: Hunt.Nearest,
      skills: [DIVE],
    },
  ),
  threat: 8,
  card: monsterCard('drownedDiver', 'Drowned Diver', 3, {
    fits: [ItemType.Body],
    describe: '+9% max health.',
    modifiers: [{ stat: 'maxHp', percent: 9 }],
  }),
  bestiary: {
    who: 'A diver of the old cistern in a brass helm. The water never let it go.',
    how: 'Sinks into the water and rises under a merc 2 seconds later, a ring shown first. It knocks down whoever stays in the ring. Step out of the ring.',
  },
  icon: 'husk',
};

export default DROWNED_DIVER;
