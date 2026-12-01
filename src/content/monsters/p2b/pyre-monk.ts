import { Hunt } from '../../../sim/ai';
import { corpsesNear, isCorpse } from '../../../sim/corpse';
import { ItemType } from '../../../sim/item';
import type Sim from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import { Element, Race, Range, Side } from '../../../sim/types';
import { warn } from '../../../sim/warning';
import type Unit from '../../../sim/unit';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';
import { FIRE_R, FIRE_TIME, lightGround } from './fire';

// First numbers. fit-story tunes them.
const LIGHT_REACH = 6;
const LIGHT_COOLDOWN = 6;
const LIGHT_WARN = 0.8;

// Posts and banners are not bodies of the dead
const OBJECTS = new Set(['hornPost', 'drownedBell', 'warBanner', 'beacon']);

// The bodies already lit, by sim. A body burns once.
const LIT = new WeakMap<Sim, WeakSet<Unit>>();

// The nearest monster body within reach that is not yet lit. Monster bodies
// only: a fallen merc is never touched, so it can always stand up.
function bodyToLight(u: Unit): Unit | null {
  const lit = LIT.get(u.sim);
  let best: Unit | null = null;
  let bestD = Infinity;
  for (const body of corpsesNear(u.sim, Side.Monster, u, LIGHT_REACH)) {
    const d = u.distanceTo(body);
    if (isCorpse(body) && !OBJECTS.has(body.kind) && !lit?.has(body) && d < bestD) {
      best = body;
      bestD = d;
    }
  }
  return best;
}

/**
 * Pyre Monk. Every 6 seconds it lights a body within 6 tiles. The body burns
 * in a 2 tile circle for 5 seconds.
 */
export const LIGHT_PYRE: Skill = {
  id: 'lightPyre',
  name: 'Light Pyre',
  describe: () =>
    `Every ${LIGHT_COOLDOWN} seconds lights a fallen monster within ${LIGHT_REACH} tiles. It burns in a ${FIRE_R} tile circle for ${FIRE_TIME} seconds.`,
  cost: 0,
  cooldown: LIGHT_COOLDOWN,
  windup: 0.5,
  recovery: 0.4,
  targeting: Targeting.Self,
  wants(u) {
    return bodyToLight(u) !== null;
  },
  elite() {
    return false;
  },
  release(u, _target, sim) {
    // Step 1: pick the body again, since it may be gone after the windup
    const body = bodyToLight(u);
    if (!body) {
      return;
    }
    // Step 2: claim it now, so it burns once and no second monk picks it
    let lit = LIT.get(sim);
    if (!lit) {
      lit = new WeakSet();
      LIT.set(sim, lit);
    }
    lit.add(body);
    // Step 3: show the circle, then it burns where the body lies
    warn(sim, {
      x: body.x,
      z: body.z,
      shape: { kind: 'circle', r: FIRE_R },
      windup: LIGHT_WARN,
      spare: Side.Monster,
      source: u,
      strike: () => undefined,
      done: () => {
        lightGround(sim, u, 'pyreFire', body.x, body.z);
      },
    });
  },
};

// A hooded monk of the plague pits who burns what the sickness left.
// Phase 2, large: the Plague Pits.
const PYRE_MONK: MonsterDef = {
  kind: 'pyreMonk',
  name: 'Pyre Monk',
  phase: 1,
  size: 'large',
  faction: 'church',
  template: fixedStats(
    { hp: 1250, attack: [72, 84], armor: 58, accuracy: 26, evasion: 15 },
    {
      name: 'Pyre Monk',
      range: Range.Melee,
      kit: { reach: 1.2, interval: 1.7, hitAt: 0.6, moveSpeed: 1.8, notice: 6 },
      race: Race.Human,
      element: Element.Fire,
      hunt: Hunt.Nearest,
      skills: [LIGHT_PYRE],
    },
  ),
  threat: 8,
  card: monsterCard('pyreMonk', 'Pyre Monk', 2, {
    fits: [ItemType.Body],
    describe: '+8% max health.',
    modifiers: [{ stat: 'maxHp', percent: 8 }],
  }),
  bestiary: {
    who: 'A monk who tends the pyres of the plague pits, and burns whatever falls near them.',
    how: 'Every 6 seconds it lights a fallen monster within 6 tiles. The circle shows 0.8 seconds first. Step off it, or fight where nothing has fallen, or kill the monk first.',
  },
  icon: 'penitent',
};

export default PYRE_MONK;
