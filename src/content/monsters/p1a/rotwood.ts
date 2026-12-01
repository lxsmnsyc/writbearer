import { Hunt } from '../../../sim/ai';
import { SimEvents } from '../../../sim/events';
import { ItemType } from '../../../sim/item';
import type Sim from '../../../sim/sim';
import { strike } from '../../../sim/sim';
import { type Skill, Targeting } from '../../../sim/skill';
import { ROOTED } from '../../../sim/statuses';
import { DamageFlags, DamagePriority, Element, Race, Range, Side } from '../../../sim/types';
import type { spawnMonster as spawnMonsterType } from '../../spawn';
import type Unit from '../../../sim/unit';
import { warn } from '../../../sim/warning';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';
import { aimAt, lineEnd } from './aim';

// First numbers. fit-story tunes them.
const ROOT_LENGTH = 6;
const ROOT_MIN = 1.8;
const ROOT_WIDTH = 1.4;
const ROOT_WARN = 1.2;
const ROOT_RATIO = 60;
const ROOT_HOLD = 2;
const ROOT_COOLDOWN = 8;
// Seconds between the mites a struck Rotwood drops, and how many of its own may live
const DROP_EVERY = 2;
const DROP_MOST = 4;

/**
 * Rotwood. Roots burst along a line toward the bearer, shown on the ground
 * first. Whoever they catch is held fast for 2 seconds.
 */
export const ROOTS: Skill = {
  id: 'rotwoodRoots',
  name: 'Grasping Roots',
  describe: () =>
    `Roots burst along a ${ROOT_LENGTH} tile line toward the bearer, shown ${ROOT_WARN} seconds first, and hold whoever they catch for ${ROOT_HOLD} seconds.`,
  cost: 0,
  cooldown: ROOT_COOLDOWN,
  windup: 0.1,
  recovery: ROOT_WARN + 0.3,
  targeting: Targeting.Enemy,
  wants(u, target) {
    const aim = aimAt(u, target);
    return aim !== null && u.distanceTo(aim) <= ROOT_LENGTH && u.distanceTo(aim) >= ROOT_MIN;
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
      shape: { kind: 'line', ...lineEnd(u, aim, ROOT_LENGTH), width: ROOT_WIDTH },
      windup: ROOT_WARN,
      spare: Side.Monster,
      source: u,
      strike: (v) => {
        strike(u, v, {
          ratio: ROOT_RATIO,
          element: Element.Venom,
          flags: DamageFlags.Skill | DamageFlags.AoE | DamageFlags.Sure,
        });
        v.addStatus(ROOTED, u, ROOT_HOLD);
      },
    });
  },
};

// The mites each Rotwood dropped, and when it last dropped one
const BROOD = new WeakMap<Unit, { mites: Unit[]; last: number }>();
const WATCHED = new WeakSet<Sim>();

// spawn.ts imports the defs, so a static import of it here is a cycle that lint
// refuses. It is loaded after this module instead, long before any fight.
let spawnMonster: typeof spawnMonsterType | null = null;
import('../../spawn')
  .then((m) => {
    spawnMonster = m.spawnMonster;
  })
  .catch(() => undefined);

// A struck Rotwood drops a mite at its feet, now and then
function watch(sim: Sim): void {
  if (WATCHED.has(sim)) {
    return;
  }
  WATCHED.add(sim);
  sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
    const tree = event.target;
    const brood = BROOD.get(tree);
    if (!brood || !tree.alive || event.value <= 0 || event.source.side === tree.side) {
      return;
    }
    brood.mites = brood.mites.filter((m) => m.alive);
    if (sim.time - brood.last < DROP_EVERY || brood.mites.length >= DROP_MOST) {
      return;
    }
    brood.last = sim.time;
    // Through spawnMonster, so the area's spawn steps apply to it
    if (!spawnMonster) {
      return;
    }
    const mite = spawnMonster(sim, 'mite', tree.x + 0.6, tree.z + 0.6);
    mite.aware = true;
    brood.mites.push(mite);
  });
}

/** Sets a Rotwood up: mites drop from it when it is struck. */
export function rotwoodSteps(unit: Unit, _template: unknown, sim: Sim): void {
  BROOD.set(unit, { mites: [], last: -DROP_EVERY });
  watch(sim);
}

// A dead tree walking under the Blight. Slow, and Venom itself.
// Phase 1, large: the Blighted Wood.
const ROTWOOD: MonsterDef = {
  kind: 'rotwood',
  name: 'Rotwood',
  phase: 0,
  size: 'large',
  faction: 'blight',
  template: fixedStats(
    { hp: 820, attack: [44, 52], armor: 50, accuracy: 15, evasion: 3 },
    {
      name: 'Rotwood',
      range: Range.Melee,
      kit: { reach: 1.5, interval: 2.2, hitAt: 0.6, moveSpeed: 1.3, notice: 5 },
      race: Race.Plant,
      element: Element.Venom,
      hunt: Hunt.Bearer,
      skills: [ROOTS],
    },
  ),
  threat: 8,
  card: monsterCard('rotwood', 'Rotwood', 1, {
    fits: [ItemType.Body],
    describe: '+6% max health.',
    modifiers: [{ stat: 'maxHp', percent: 6 }],
  }),
  bestiary: {
    who: 'A dead tree the Blight taught to walk. It still reaches for the road it grew beside.',
    how: 'Roots burst along a line toward the bearer, shown on the ground first, and hold whoever they catch for 2 seconds. Mites drop from it when struck. Fire and ranged mercs answer it.',
  },
  icon: 'crawler',
  steps: [rotwoodSteps],
};

export default ROTWOOD;
