import { describe, expect, it } from 'vitest';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { OrderKind, command, walkTo } from '../../src/sim/command';
import Sim from '../../src/sim/sim';
import { DamageKind, Side } from '../../src/sim/types';
import { warn } from '../../src/sim/warning';

describe('party orders', () => {
  it('Hold: the merc stays where it stands instead of chasing', () => {
    const run = (hold: boolean): number => {
      const sim = new Sim(1);
      spawnBearer(sim, 0, 0);
      const merc = spawnMerc(sim, 'vanguard', 5, 1, 0);
      const husk = spawnMonster(sim, 'husk', 5, 0);
      husk.aware = true;
      husk.kit.moveSpeed = 0;
      if (hold) {
        command(sim, { kind: OrderKind.Hold });
      }
      sim.run(1.5);
      return merc.x;
    };
    expect(run(false)).toBeGreaterThan(2);
    expect(run(true)).toBeCloseTo(1, 1);
  });

  it('Move: the party walks past an enemy without fighting, then fights once there', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 0, 0);
    const merc = spawnMerc(sim, 'vanguard', 5, 1, 0);
    merc.skills.length = 0;
    const husk = spawnMonster(sim, 'husk', 6, 2);
    husk.aware = true;
    husk.kit.moveSpeed = 0;
    walkTo(sim, OrderKind.Move, 8, 0);
    sim.run(2);
    expect(merc.target).toBeNull();
    expect(husk.hp).toBe(husk.derived.maxHp);
    sim.run(5);
    expect(bearer.distanceTo({ x: 8, z: 0 })).toBeLessThan(0.5);
    expect(merc.command).toBeNull();
    expect(husk.hp).toBeLessThan(husk.derived.maxHp);
  });

  it('Move: the mercs walk with the bearer, at their spots round it', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 0, 0);
    const a = spawnMerc(sim, 'vanguard', 5, 1, 0);
    const b = spawnMerc(sim, 'ranger', 5, -1, 0);
    walkTo(sim, OrderKind.Move, 0, 10);
    sim.run(6);
    for (const m of [a, b]) {
      expect(m.distanceTo(bearer)).toBeLessThan(2);
    }
  });

  it('Attack: every merc goes for the enemy, until it dies', () => {
    const sim = new Sim(1);
    spawnBearer(sim, 0, 0);
    const merc = spawnMerc(sim, 'ranger', 5, 1, 0);
    // No spells: Lightning Rod would kill both husks before the test looks.
    merc.skills.length = 0;
    const near = spawnMonster(sim, 'husk', 3, 0);
    const far = spawnMonster(sim, 'husk', 5, 1);
    for (const m of [near, far]) {
      m.aware = true;
      m.kit.moveSpeed = 0;
    }
    sim.run(0.5);
    expect(merc.target).toBe(near);
    command(sim, { kind: OrderKind.Attack, target: far });
    sim.run(2);
    expect(merc.target).toBe(far);
    merc.hit(far, { kind: DamageKind.True, fixed: 99999 });
    sim.run(1.5);
    expect(merc.command).toBeNull();
    expect(merc.target).toBe(near);
  });

  it('Attack-move: the bearer waits while the mercs fight on the way', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 0, 0);
    const merc = spawnMerc(sim, 'vanguard', 5, 1, 0);
    const husk = spawnMonster(sim, 'husk', 3, 0);
    husk.aware = true;
    husk.kit.moveSpeed = 0;
    walkTo(sim, OrderKind.AttackMove, 12, 0);
    sim.run(1);
    expect(merc.target).toBe(husk);
    expect(bearer.x).toBeLessThan(1);
  });

  it('Stop: drops the order, and the bearer stands still', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 0, 0);
    const merc = spawnMerc(sim, 'vanguard', 5, 1, 0);
    walkTo(sim, OrderKind.Move, 10, 0);
    sim.run(0.5);
    command(sim, null);
    const x = bearer.x;
    sim.run(1);
    expect(bearer.x).toBeCloseTo(x, 5);
    expect(merc.command).toBeNull();
    expect(bearer.order).toBeNull();
  });

  it('a merc never steps out of a warning by itself', () => {
    const sim = new Sim(1);
    spawnBearer(sim, 0, 0);
    const merc = spawnMerc(sim, 'vanguard', 5, 1, 0);
    command(sim, { kind: OrderKind.Hold });
    const boss = spawnMonster(sim, 'husk', 20, 20);
    warn(sim, {
      x: 1,
      z: 0,
      shape: { kind: 'circle', r: 2 },
      windup: 1.5,
      spare: Side.Monster,
      source: boss,
      strike: () => undefined,
    });
    sim.run(1);
    expect(merc.x).toBeCloseTo(1, 1);
  });
});
