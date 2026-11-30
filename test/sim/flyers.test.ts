import { describe, expect, it } from 'vitest';
import { SPAWN_STEPS } from '../../src/content/monsters/spawn-steps';
import { MONSTERS } from '../../src/content/monsters/table';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { SimEvents } from '../../src/sim/events';
import {
  ALOFT_MAX,
  LAND_TIME,
  flies,
  ground,
  isAloft,
  makeFlyer,
  takeOff,
} from '../../src/sim/flight';
import Sim from '../../src/sim/sim';
import { canTarget } from '../../src/sim/targeting';
import { Side, ValuePriority } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

const DT = 0.05;

function run(sim: Sim, seconds: number): void {
  for (let t = 0; t < seconds; t += DT) {
    sim.tick(DT);
  }
}

function field(seed = 1): Sim {
  const sim = new Sim(seed);
  sim.setWorld([{ x0: 0, z0: 0, x1: 40, z1: 40 }]);
  return sim;
}

// A test-only flyer: a monster given wings, not in the roster
function flyer(sim: Sim, x: number, z: number, style: 'dive' | 'hover' = 'dive'): Unit {
  const m = spawnMonster(sim, 'hollowSoldier', 1, x, z);
  m.aware = true;
  makeFlyer(m, style);
  return m;
}

describe('flyers', () => {
  it('cannot be picked by a melee merc while aloft, and can once landed', () => {
    const sim = field();
    spawnBearer(sim, 10, 10);
    const merc = spawnMerc(sim, 'vanguard', 5, 12, 10);
    const f = flyer(sim, 14, 10);
    f.still = true;
    expect(isAloft(f)).toBe(true);
    expect(canTarget(merc, f)).toBe(false);
    run(sim, 3);
    expect(f.hp).toBe(f.derived.maxHp);
    ground(f, 2);
    expect(canTarget(merc, f)).toBe(true);
    run(sim, 1.5);
    expect(f.hp).toBeLessThan(f.derived.maxHp);
  });

  it('can be picked and hit by a ranged merc while aloft', () => {
    const sim = field();
    sim.on(SimEvents.CheckHit, ValuePriority.Post, (event) => {
      event.hit = true;
    });
    spawnBearer(sim, 10, 10);
    const ranger = spawnMerc(sim, 'ranger', 5, 10, 12);
    const f = flyer(sim, 14, 10);
    f.still = true;
    expect(isAloft(f)).toBe(true);
    expect(canTarget(ranger, f)).toBe(true);
    run(sim, 4);
    expect(f.hp).toBeLessThan(f.derived.maxHp);
  });

  it('a diver lands, and two melee mercs alone win by waiting', () => {
    const sim = field();
    const bearer = spawnBearer(sim, 10, 10);
    spawnMerc(sim, 'vanguard', 5, 12, 10);
    spawnMerc(sim, 'sellsword', 5, 12, 12);
    const f = flyer(sim, 20, 10);
    let landed = false;
    for (let t = 0; t < 200 && f.alive; t += DT) {
      sim.tick(DT);
      landed = landed || !isAloft(f);
    }
    expect(f.alive).toBe(false);
    expect(landed).toBe(true);
    expect(bearer.alive).toBe(true);
    expect(sim.living(Side.Monster)).toHaveLength(0);
  });

  it('a hoverer perches after ALOFT_MAX seconds, so it cannot stalemate', () => {
    const sim = field();
    spawnBearer(sim, 10, 10);
    const merc = spawnMerc(sim, 'vanguard', 5, 12, 10);
    merc.kit.moveSpeed = 0;
    const f = flyer(sim, 14, 10, 'hover');
    f.kit.moveSpeed = 0;
    f.kit.interval = 999;
    let down = 0;
    for (let t = 0; t < ALOFT_MAX * 3; t += DT) {
      sim.tick(DT);
      if (!isAloft(f)) {
        down += DT;
      }
    }
    expect(down).toBeGreaterThan(LAND_TIME);
  });

  it('takeOff lifts a grounded flyer; a walker is never aloft', () => {
    const sim = field();
    const f = flyer(sim, 20, 10);
    ground(f, 10);
    expect(isAloft(f)).toBe(false);
    takeOff(f);
    expect(isAloft(f)).toBe(true);
    const walker = spawnMonster(sim, 'hollowSoldier', 1, 5, 5);
    ground(walker, 5);
    expect(isAloft(walker)).toBe(false);
  });

  it('the spawn step gives a flying template wings', () => {
    const sim = field();
    const m = spawnMonster(sim, 'mite', 1, 5, 5);
    expect(flies(m)).toBe(false);
    for (const step of SPAWN_STEPS) {
      step(m, { ...MONSTERS.mite, flies: 'hover' }, sim);
    }
    expect(flies(m)).toBe(true);
  });
});
