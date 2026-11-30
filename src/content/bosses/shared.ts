import { SimEvents } from '../../sim/events';
import type Sim from '../../sim/sim';
import { DamagePriority, Side } from '../../sim/types';
import type Unit from '../../sim/unit';
import { spawnMonster } from '../roster';

import { PHASES } from '../../gen/layers';

// A boss has no level. Until spawn ignores level for monsters, this is the
// level its unit carries, and the level its summons spawn at.
export const FIXED_LEVEL = 1;

// Doc 18 "Endless": L(p) = 4 + 6p, p counted from 1
const endlessLevel = (p: number): number => 4 + 6 * p;
const ENDLESS_BASE = 9;

/**
 * How much a boss is multiplied: its own phase's stats times
 * (L(n) + 9) / (L(own) + 9). `phase` is the phase of the area it stands in,
 * `own` the phase of its pool, both from 0. 1 in the story's four phases.
 */
export function bossScale(phase: number, own: number): number {
  if (phase < PHASES.length) {
    return 1;
  }
  return (endlessLevel(phase + 1) + ENDLESS_BASE) / (endlessLevel(own + 1) + ENDLESS_BASE);
}

/** Multiplies a spawned boss's health, attack, armor, accuracy and evasion. */
export function scaleBoss(boss: Unit, scale: number): void {
  if (scale === 1) {
    return;
  }
  const percent = (scale - 1) * 100;
  boss.setBonus('endless', [
    { stat: 'maxHp', percent },
    { stat: 'atkMin', percent },
    { stat: 'atkMax', percent },
    { stat: 'armor', percent },
    { stat: 'accuracy', percent },
    { stat: 'evasion', percent },
  ]);
  boss.hp = boss.derived.maxHp;
}

export const party = (sim: Sim): Unit[] => sim.living(Side.Party);

// Calls `once` the first time `boss` drops to `share` of its health.
export function atHealth(sim: Sim, boss: Unit, share: number, once: () => void): void {
  let done = false;
  sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
    if (!done && event.target === boss && boss.alive && boss.hp <= boss.derived.maxHp * share) {
      done = true;
      once();
    }
  });
}

// Spawns monsters around a boss, awake, as its call brings them.
export function call(
  sim: Sim,
  boss: Unit,
  kind: 'hollowSoldier' | 'penitent',
  count: number,
): Unit[] {
  return Array.from({ length: count }, (_, i) => {
    const a = boss.angle + Math.PI + ((i - (count - 1) / 2) * Math.PI) / 4;
    const m = spawnMonster(
      sim,
      kind,
      FIXED_LEVEL,
      boss.x + Math.cos(a) * 2.5,
      boss.z + Math.sin(a) * 2.5,
    );
    m.aware = true;
    return m;
  });
}
