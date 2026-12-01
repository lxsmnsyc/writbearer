import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { type Skill, Targeting } from '../../../sim/skill';
import { Element, Race, Range } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';
import { summon } from '../summon';

// First numbers. fit-story tunes them.
const BUD_COOLDOWN = 4;
// The most grubs it keeps alive at once
const BUD_CAP = 6;

// The grubs this mound budded, by mound
const BROOD = new WeakMap<Unit, Set<Unit>>();

function grubsOf(mound: Unit): Unit[] {
  const out: Unit[] = [];
  for (const g of BROOD.get(mound) ?? []) {
    if (g.alive && g.sim.units.has(g)) {
      out.push(g);
    }
  }
  return out;
}

/** Blight Mound. Buds a Seam Grub beside itself every 4 seconds, up to 6 alive. */
export const BUD: Skill = {
  id: 'moundBud',
  name: 'Bud',
  describe: () => `Buds a Seam Grub every ${BUD_COOLDOWN} seconds, up to ${BUD_CAP} alive.`,
  cost: 0,
  cooldown: BUD_COOLDOWN,
  windup: 0.4,
  recovery: 0.3,
  targeting: Targeting.Self,
  wants(u) {
    return grubsOf(u).length < BUD_CAP;
  },
  elite() {
    return false;
  },
  release(u, _target, sim) {
    // Step 1: the cap holds even if the cast started before a bud landed
    const brood = grubsOf(u);
    if (brood.length >= BUD_CAP) {
      return;
    }
    // Step 2: the grub comes through spawnMonster so the area's steps apply
    const grub = summon(sim, 'seamGrub', u.x + 1.2, u.z + 0.6);
    grub.aware = true;
    let set = BROOD.get(u);
    if (!set) {
      set = new Set();
      BROOD.set(u, set);
    }
    set.add(grub);
  },
};

// A heap of Blight grown into the rock. It does not move: it spits Venom at
// anyone within 6 tiles and buds grubs.
// Phase 2, large: the Blight Seam.
const BLIGHT_MOUND: MonsterDef = {
  kind: 'blightMound',
  name: 'Blight Mound',
  phase: 1,
  size: 'large',
  faction: 'blight',
  template: fixedStats(
    { hp: 1300, attack: [70, 80], armor: 55, accuracy: 26, evasion: 14 },
    {
      name: 'Blight Mound',
      range: Range.Ranged,
      kit: { reach: 6, interval: 2, hitAt: 0.55, moveSpeed: 0, notice: 7 },
      race: Race.Insect,
      element: Element.Venom,
      attackElement: Element.Venom,
      hunt: Hunt.Nearest,
      skills: [BUD],
    },
  ),
  threat: 8,
  card: monsterCard('blightMound', 'Blight Mound', 2, {
    fits: [ItemType.Body],
    describe: '+8% max health.',
    modifiers: [{ stat: 'maxHp', percent: 8 }],
  }),
  bestiary: {
    who: 'A heap of Blight grown into the rock of the seam. It has no legs and has never needed them.',
    how: 'Does not move. Spits Venom at 6 tiles and buds a Seam Grub every 4 seconds, up to 6 alive. Break it first, and use area damage on the grubs.',
  },
  icon: 'crawler',
};

export default BLIGHT_MOUND;
