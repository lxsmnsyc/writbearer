import { Hunt } from '../../../sim/ai';
import { canRaise, corpsesNear, layToRest } from '../../../sim/corpse';
import { ItemType } from '../../../sim/item';
import { type Skill, Targeting } from '../../../sim/skill';
import { Element, Race, Range, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
const EAT_REACH = 3;
const EAT_COOLDOWN = 8;
const EAT_HEAL = 0.15;

// The nearest monster body it can eat, not yet raised, torn or rested
function bodyNear(u: Unit): Unit | null {
  let best: Unit | null = null;
  let bestD = Infinity;
  // Monster bodies only: a fallen merc must always be able to stand up
  for (const body of corpsesNear(u.sim, Side.Monster, u, EAT_REACH)) {
    const d = u.distanceTo(body);
    if (canRaise(body) && d < bestD) {
      best = body;
      bestD = d;
    }
  }
  return best;
}

/**
 * Grave Gorger. Eats a monster body within 3 tiles and heals 15% of its health. The
 * body is laid to rest, so nothing can raise it afterward.
 */
export const GORGE: Skill = {
  id: 'graveGorge',
  name: 'Gorge',
  describe: () =>
    `Eats a fallen monster within ${EAT_REACH} tiles every ${EAT_COOLDOWN} seconds and heals ${EAT_HEAL * 100}% of its health.`,
  cost: 0,
  cooldown: EAT_COOLDOWN,
  windup: 0.5,
  recovery: 0.4,
  targeting: Targeting.Self,
  wants(u) {
    return bodyNear(u) !== null;
  },
  elite() {
    return false;
  },
  release(u) {
    // Step 1: pick the body again, since it may be gone after the windup
    const body = bodyNear(u);
    if (!body) {
      return;
    }
    // Step 2: eat it and heal
    layToRest(body, u);
    u.heal(u, u.derived.maxHp * EAT_HEAL);
  },
};

// A Blight beast swollen on the war dead. It goes for whoever is nearest.
// Phase 1, large: the Carrion Field.
const GRAVE_GORGER: MonsterDef = {
  kind: 'graveGorger',
  name: 'Grave Gorger',
  phase: 0,
  size: 'large',
  faction: 'blight',
  template: fixedStats(
    { hp: 780, attack: [46, 54], armor: 40, accuracy: 15, evasion: 4 },
    {
      name: 'Grave Gorger',
      range: Range.Melee,
      kit: { reach: 1.3, interval: 1.9, hitAt: 0.55, moveSpeed: 1.8, notice: 5 },
      race: Race.Beast,
      element: Element.Venom,
      hunt: Hunt.Nearest,
      skills: [GORGE],
    },
  ),
  threat: 8,
  card: monsterCard('graveGorger', 'Grave Gorger', 1, {
    fits: [ItemType.Body],
    describe: '+6% max health.',
    modifiers: [{ stat: 'maxHp', percent: 6 }],
  }),
  bestiary: {
    who: 'A Blight beast swollen on the dead of the old war. The field feeds it, and it has not stopped.',
    how: 'Eats a fallen monster within 3 tiles every 8 seconds and heals 15% of its health. Tear the bodies apart or consecrate them first, and burst it down.',
  },
  icon: 'crawler',
};

export default GRAVE_GORGER;
