import { describe, expect, it } from 'vitest';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { encounterById, pairOf } from '../../src/gen/encounters';
import { STATUS_COLOR } from '../../src/render/draw/statuses';
import Nav from '../../src/sim/nav';
import Sim from '../../src/sim/sim';
import { DamageKind, Side } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

const DT = 0.05;

function world(): Sim {
  const sim = new Sim(1);
  sim.setWorld([{ x0: 0, z0: 0, x1: 60, z1: 40 }]);
  return sim;
}

function runPinned(sim: Sim, seconds: number, units: Unit[]): void {
  const spots = units.map((u) => ({ u, x: u.x, z: u.z }));
  for (let t = 0; t < seconds; t += DT) {
    sim.tick(DT);
    for (const s of spots) {
      s.u.x = s.x;
      s.u.z = s.z;
    }
  }
}

function untilWarned(sim: Sim, source: Unit, pinned: Unit[], seconds = 12): boolean {
  const spots = pinned.map((u) => ({ u, x: u.x, z: u.z }));
  for (let t = 0; t < seconds; t += DT) {
    sim.tick(DT);
    for (const s of spots) {
      s.u.x = s.x;
      s.u.z = s.z;
    }
    if (sim.warnings.some((w) => w.source === source)) {
      return true;
    }
  }
  return false;
}

function kill(u: Unit): void {
  u.hp = 0;
  u.lastBlow = { value: 1, flags: 0 };
  u.die(null);
}

describe('the Kennel Beast', () => {
  function field(): { sim: Sim; beast: Unit; bearer: Unit; merc: Unit } {
    const sim = world();
    const bearer = spawnBearer(sim, 18, 12);
    const merc = spawnMerc(sim, 'vanguard', 20, 30, 30);
    const beast = spawnMonster(sim, 'kennelBeast', 12, 12);
    beast.aware = true;
    return { sim, beast, bearer, merc };
  }

  it('shows a 1.5 tile circle on the bearer from up to 6 tiles', () => {
    const { sim, beast, bearer, merc } = field();
    expect(untilWarned(sim, beast, [bearer, merc])).toBe(true);
    const w = sim.warnings.find((x) => x.source === beast);
    expect(w?.shape.kind).toBe('circle');
    expect(w?.x).toBeCloseTo(bearer.x, 0);
    expect(Math.hypot(beast.x - bearer.x, beast.z - bearer.z)).toBeLessThanOrEqual(6.5);
  });

  it('lands on the circle and hits the bearer who stayed', () => {
    const { sim, beast, bearer, merc } = field();
    untilWarned(sim, beast, [bearer, merc]);
    const before = bearer.hp;
    runPinned(sim, 1.2, [bearer, merc]);
    expect(Math.hypot(beast.x - 18, beast.z - 12)).toBeLessThan(1.5);
    expect(bearer.hp).toBeLessThan(before);
  });

  it('hits nothing when the bearer stepped out of the circle', () => {
    const { sim, beast, bearer, merc } = field();
    untilWarned(sim, beast, [bearer, merc]);
    const before = bearer.hp;
    bearer.z += 5;
    sim.tick(DT);
    runPinned(sim, 1.2, [merc]);
    // It still lands on the marked ground, so the bearer is spared the leap itself
    expect(Math.hypot(beast.x - 18, beast.z - 12)).toBeLessThan(2);
    expect(bearer.hp).toBe(before);
  });

  it('lands on walkable ground when the mark was blocked meanwhile', () => {
    const sim = world();
    sim.nav = new Nav(60, 40, []);
    const bearer = spawnBearer(sim, 18, 12);
    const merc = spawnMerc(sim, 'vanguard', 20, 30, 30);
    const beast = spawnMonster(sim, 'kennelBeast', 12, 12);
    beast.aware = true;
    untilWarned(sim, beast, [bearer, merc]);
    sim.nav.block([[18, 12]], 1000);
    runPinned(sim, 1.2, [bearer, merc]);
    expect(sim.nav.walkable(beast.x, beast.z)).toBe(true);
  });

  it('does not leap from point blank or from beyond 6 tiles', () => {
    const near = world();
    const nb = spawnBearer(near, 12.5, 12);
    const nBeast = spawnMonster(near, 'kennelBeast', 12, 12);
    nBeast.aware = true;
    expect(untilWarned(near, nBeast, [nb, nBeast], 0.5)).toBe(false);
    const far = world();
    const fb = spawnBearer(far, 40, 12);
    const fBeast = spawnMonster(far, 'kennelBeast', 12, 12);
    fBeast.aware = true;
    expect(untilWarned(far, fBeast, [fb, fBeast], 1)).toBe(false);
  });
});

describe('the Hollowed Hound and the Hollow Squire', () => {
  it('only attack: no skills', () => {
    const sim = world();
    expect(spawnMonster(sim, 'hollowedHound', 5, 5).skills).toHaveLength(0);
    expect(spawnMonster(sim, 'hollowSquire', 5, 5).skills).toHaveLength(0);
  });

  it('the hound is quicker than the squire', () => {
    const sim = world();
    const hound = spawnMonster(sim, 'hollowedHound', 5, 5);
    const squire = spawnMonster(sim, 'hollowSquire', 5, 5);
    expect(hound.speed).toBeGreaterThan(squire.speed * 1.4);
  });
});

describe('the Royal Armorer', () => {
  function forge(): { sim: Sim; armorer: Unit; squire: Unit; far: Unit; bearer: Unit; merc: Unit } {
    const sim = world();
    const bearer = spawnBearer(sim, 55, 35);
    const merc = spawnMerc(sim, 'vanguard', 20, 50, 30);
    const armorer = spawnMonster(sim, 'royalArmorer', 20, 10);
    const squire = spawnMonster(sim, 'hollowSquire', 23, 10);
    const far = spawnMonster(sim, 'hollowSquire', 28, 10);
    armorer.aware = true;
    return { sim, armorer, squire, far, bearer, merc };
  }

  it('gives the nearest monster 20 more armor, then 20 more every 8 seconds up to 60', () => {
    const { sim, armorer, squire, far, bearer, merc } = forge();
    const base = squire.derived.armor;
    const all = [armorer, squire, far, bearer, merc];
    runPinned(sim, 2, all);
    expect(squire.derived.armor).toBe(base + 20);
    expect(far.derived.armor).toBe(base);
    runPinned(sim, 8, all);
    expect(squire.derived.armor).toBe(base + 40);
    runPinned(sim, 8, all);
    expect(squire.derived.armor).toBe(base + 60);
    // The squire is full, so the next gift goes to the next nearest monster
    runPinned(sim, 8, all);
    expect(squire.derived.armor).toBe(base + 60);
    expect(far.derived.armor).toBe(base + 20);
  });

  it('shows a marker on a tempered monster', () => {
    expect(STATUS_COLOR.tempered).toBeDefined();
  });

  it('ends when the Armorer dies', () => {
    const { sim, armorer, squire, far, bearer, merc } = forge();
    const base = squire.derived.armor;
    runPinned(sim, 2, [armorer, squire, far, bearer, merc]);
    expect(squire.derived.armor).toBe(base + 20);
    kill(armorer);
    runPinned(sim, 0.2, [squire, far, bearer, merc]);
    expect(squire.derived.armor).toBe(base);
  });
});

describe('the Reliquary Bearer', () => {
  function chapel(): { sim: Sim; relic: Unit; near: Unit; far: Unit; bearer: Unit } {
    const sim = world();
    const bearer = spawnBearer(sim, 55, 35);
    const relic = spawnMonster(sim, 'reliquaryBearer', 20, 10);
    const near = spawnMonster(sim, 'chorister', 24, 10);
    const far = spawnMonster(sim, 'chorister', 40, 10);
    sim.tick(DT);
    return { sim, relic, near, far, bearer };
  }

  function smite(by: Unit, to: Unit): void {
    by.hit(to, { kind: DamageKind.True, fixed: 100000 });
  }

  it('keeps a monster within 6 tiles at 1 health and marks it', () => {
    const { bearer, near } = chapel();
    expect(near.statuses.has('relicHeld')).toBe(true);
    expect(STATUS_COLOR.relicHeld).toBeDefined();
    smite(bearer, near);
    expect(near.alive).toBe(true);
    expect(near.hp).toBeGreaterThanOrEqual(1);
    expect(near.hp).toBeLessThan(2);
  });

  it('lets a monster beyond 6 tiles die', () => {
    const { bearer, far } = chapel();
    expect(far.statuses.has('relicHeld')).toBe(false);
    smite(bearer, far);
    expect(far.alive).toBe(false);
  });

  it('does not protect the Bearer itself, and once it dies the others die too', () => {
    const { sim, bearer, relic, near } = chapel();
    expect(relic.statuses.has('relicHeld')).toBe(false);
    smite(bearer, near);
    expect(near.alive).toBe(true);
    smite(bearer, relic);
    expect(relic.alive).toBe(false);
    sim.tick(DT);
    expect(near.statuses.has('relicHeld')).toBe(false);
    smite(bearer, near);
    expect(near.alive).toBe(false);
  });

  it('lets a monster die after it is pulled away from the Bearer', () => {
    const { sim, bearer, near } = chapel();
    near.x = 40;
    sim.tick(DT);
    expect(near.statuses.has('relicHeld')).toBe(false);
    smite(bearer, near);
    expect(near.alive).toBe(false);
  });

  it('does not hold a boss or the Creditor, which have no written phase', () => {
    const { sim, bearer, near } = chapel();
    near.phase = null;
    near.removeStatus('relicHeld');
    sim.tick(DT);
    expect(near.statuses.has('relicHeld')).toBe(false);
    smite(bearer, near);
    expect(near.alive).toBe(false);
  });
});

describe('the Chorister', () => {
  it('heals the nearest hurt monster 3% of its health every 3 seconds', () => {
    const sim = world();
    const bearer = spawnBearer(sim, 55, 35);
    const merc = spawnMerc(sim, 'vanguard', 20, 50, 30);
    const choir = spawnMonster(sim, 'chorister', 20, 10);
    const relic = spawnMonster(sim, 'royalArmorer', 24, 10);
    choir.aware = true;
    relic.hp = relic.derived.maxHp * 0.5;
    const start = relic.hp;
    const all = [choir, relic, bearer, merc];
    runPinned(sim, 1, all);
    const step = relic.derived.maxHp * 0.03;
    expect(relic.hp).toBeCloseTo(start + step, -1);
    runPinned(sim, 3, all);
    expect(relic.hp).toBeCloseTo(start + 2 * step, -1);
  });

  it('heals no one at full health', () => {
    const sim = world();
    const bearer = spawnBearer(sim, 55, 35);
    const merc = spawnMerc(sim, 'vanguard', 20, 50, 30);
    const choir = spawnMonster(sim, 'chorister', 20, 10);
    const other = spawnMonster(sim, 'hollowSquire', 24, 10);
    choir.aware = true;
    runPinned(sim, 4, [choir, other, bearer, merc]);
    expect(other.hp).toBe(other.derived.maxHp);
    expect(sim.living(Side.Monster)).toHaveLength(2);
  });
});

describe('pairOf', () => {
  it('gives each encounter its own two monsters', () => {
    const cases = [
      ['royalKennels', 'kennelBeast', 'hollowedHound'],
      ['armory', 'royalArmorer', 'hollowSquire'],
      ['reliquary', 'reliquaryBearer', 'chorister'],
    ] as const;
    for (const [id, large, small] of cases) {
      const pair = pairOf(encounterById(id));
      expect(pair.large).toBe(large);
      expect(pair.small).toBe(small);
      expect(pair.largeStandsIn).toBe(false);
      expect(pair.smallStandsIn).toBe(false);
    }
  });
});
