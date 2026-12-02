import { Hunt } from '../../../sim/ai';
import { isAloft, land } from '../../../sim/flight';
import { ItemType } from '../../../sim/item';
import { strike } from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import { DamageFlags, Element, Race, Range, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import { warn } from '../../../sim/warning';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
const DIVE_REACH = 14;
const DIVE_RADIUS = 1.3;
const DIVE_WARN = 1.1;
const DIVE_RATIO = 170;
const DIVE_COOLDOWN = 8;

// The party member with the least health left within reach
function weakestInReach(u: Unit): Unit | null {
  let best: Unit | null = null;
  for (const m of u.sim.living(Side.Party)) {
    if (u.distanceTo(m) <= DIVE_REACH && (best === null || m.hp < best.hp)) {
      best = m;
    }
  }
  return best;
}

/**
 * Rift Vulture. Aloft, it picks the weakest of the party and marks a circle
 * under it. When the circle fills it drops there, hits all inside and lands.
 */
export const DIVE: Skill = {
  id: 'vultureDive',
  name: 'Dive',
  describe: () =>
    `Dives at the weakest of the party, a circle shown ${DIVE_WARN} seconds first, then lands where it struck.`,
  cost: 0,
  cooldown: DIVE_COOLDOWN,
  windup: 0.1,
  recovery: 0.4,
  targeting: Targeting.Self,
  wants(u) {
    return isAloft(u) && weakestInReach(u) !== null;
  },
  elite() {
    return false;
  },
  release(u, _target, sim) {
    // Step 1: pick the prey and mark the ground under it
    const prey = weakestInReach(u);
    if (!prey) {
      return;
    }
    const at = { x: prey.x, z: prey.z };
    u.face(prey);
    warn(sim, {
      x: at.x,
      z: at.z,
      shape: { kind: 'circle', r: DIVE_RADIUS },
      windup: DIVE_WARN,
      spare: Side.Monster,
      source: u,
      // Step 2: whoever stays on the mark is struck
      strike: (v) => {
        strike(u, v, {
          ratio: DIVE_RATIO,
          flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
        });
      },
      // Step 3: the vulture comes down on the mark
      done: () => {
        if (!u.alive) {
          return;
        }
        const spot = sim.nav?.free(at.x, at.z) ?? at;
        u.x = spot.x;
        u.z = spot.z;
        u.route = null;
        land(u);
      },
    });
  },
};

// A Blight scavenger of the chasm, wings spread over the bridges. It circles
// out of melee reach, then drops on whoever is weakest.
// Phase 2, large: the Chasm Bridges.
const RIFT_VULTURE: MonsterDef = {
  kind: 'riftVulture',
  name: 'Rift Vulture',
  phase: 1,
  size: 'large',
  faction: 'blight',
  template: fixedStats(
    { hp: 950, attack: [70, 80], armor: 52, accuracy: 26, evasion: 18 },
    {
      name: 'Rift Vulture',
      range: Range.Melee,
      kit: { reach: 1.4, interval: 1.7, hitAt: 0.5, moveSpeed: 2.6, notice: 8 },
      race: Race.Beast,
      element: Element.Storm,
      hunt: Hunt.Nearest,
      flies: 'dive',
      skills: [DIVE],
    },
  ),
  threat: 8,
  card: monsterCard('riftVulture', 'Rift Vulture', 2, {
    fits: [ItemType.Accessory],
    describe: '+5% evasion.',
    modifiers: [{ stat: 'evasion', percent: 5 }],
  }),
  bestiary: {
    who: 'A great scavenger of the Blight that nests under the bridges and feeds on whatever falls.',
    how: 'Circles out of melee reach, then marks a circle under the weakest of the party and drops on it a moment later: step off the circle. It lands after the dive. Rangers, Pin Down and area spells reach it aloft.',
  },
  icon: 'crawler',
};

export default RIFT_VULTURE;
