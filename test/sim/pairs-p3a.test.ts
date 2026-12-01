import { describe, expect, it } from 'vitest';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { encounterById, pairOf } from '../../src/gen/encounters';
import Nav from '../../src/sim/nav';
import Sim from '../../src/sim/sim';
import type Unit from '../../src/sim/unit';

const DT = 0.05;

function world(): Sim {
  const sim = new Sim(1);
  sim.setWorld([{ x0: 0, z0: 0, x1: 60, z1: 40 }]);
  return sim;
}

// Ticks while holding the listed units where they stand, so no AI walks them off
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

// Ticks until a warning from `source` is on the ground. Returns whether one came.
function untilWarned(sim: Sim, source: Unit, seconds: number, pinned: Unit[]): boolean {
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

// Holds the listed units still while a warning from `source` fills, then lets the strike land
function holdUntilStruck(sim: Sim, source: Unit, units: Unit[]): void {
  const spots = units.map((u) => ({ u, x: u.x, z: u.z }));
  for (let t = 0; t < 3; t += DT) {
    for (const s of spots) {
      s.u.x = s.x;
      s.u.z = s.z;
    }
    sim.tick(DT);
    if (!sim.warnings.some((w) => w.source === source)) {
      return;
    }
  }
}

describe('the Bilge Rat', () => {
  it('only attacks: it has no skill', () => {
    const rat = spawnMonster(world(), 'bilgeRat', 10, 10);
    expect(rat.skills.length).toBe(0);
  });

  it('bites a merc beside it', () => {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const rat = spawnMonster(sim, 'bilgeRat', 10, 10);
    rat.aware = true;
    const merc = spawnMerc(sim, 'vanguard', 1, 10.7, 10);
    runPinned(sim, 4, [rat, merc]);
    expect(merc.hp).toBeLessThan(merc.derived.maxHp);
  });
});

describe('the Chain Acolyte', () => {
  it('only attacks: it has no skill', () => {
    const acolyte = spawnMonster(world(), 'chainAcolyte', 10, 10);
    expect(acolyte.skills.length).toBe(0);
  });

  it('strikes from 1.4 tiles away and not from 2.4', () => {
    const cases = [
      [1.4, true],
      [2.4, false],
    ] as const;
    for (const [gap, hurt] of cases) {
      const sim = world();
      spawnBearer(sim, 55, 35);
      const acolyte = spawnMonster(sim, 'chainAcolyte', 10, 10);
      acolyte.aware = true;
      const merc = spawnMerc(sim, 'vanguard', 1, 10 + gap, 10);
      runPinned(sim, 4, [acolyte, merc]);
      expect(merc.hp < merc.derived.maxHp).toBe(hurt);
    }
  });
});

describe('the Hollow Halberdier', () => {
  function duel(): { sim: Sim; halberdier: Unit; merc: Unit } {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const halberdier = spawnMonster(sim, 'hollowHalberdier', 10, 10);
    halberdier.aware = true;
    const merc = spawnMerc(sim, 'vanguard', 1, 12, 10);
    return { sim, halberdier, merc };
  }

  it('shows a half circle 2.5 tiles deep first', () => {
    const { sim, halberdier, merc } = duel();
    expect(untilWarned(sim, halberdier, 8, [halberdier, merc])).toBe(true);
    const warning = sim.warnings.find((w) => w.source === halberdier);
    expect(warning?.shape.kind).toBe('cone');
    if (warning?.shape.kind === 'cone') {
      expect(warning.shape.r).toBe(2.5);
      expect(warning.shape.spread).toBeCloseTo(Math.PI);
    }
  });

  it('hits and knocks back a merc that stays in the arc', () => {
    const { sim, halberdier, merc } = duel();
    untilWarned(sim, halberdier, 8, [halberdier, merc]);
    const hp = merc.hp;
    const x = merc.x;
    holdUntilStruck(sim, halberdier, [halberdier, merc]);
    expect(merc.hp).toBeLessThan(hp);
    expect(merc.x).toBeGreaterThan(x + 1);
  });

  it('misses a merc that steps out of the arc', () => {
    const { sim, halberdier, merc } = duel();
    untilWarned(sim, halberdier, 8, [halberdier, merc]);
    merc.x += 3;
    const hp = merc.hp;
    const x = merc.x;
    holdUntilStruck(sim, halberdier, [halberdier, merc]);
    expect(merc.hp).toBe(hp);
    // No push: it only walked a step on its own
    expect(Math.abs(merc.x - x)).toBeLessThan(0.5);
  });

  it('is stopped by a wall behind the merc', () => {
    // The world ends at x 60: the merc stands against the east edge
    const sim = world();
    spawnBearer(sim, 5, 35);
    const halberdier = spawnMonster(sim, 'hollowHalberdier', 57.5, 10);
    halberdier.aware = true;
    const merc = spawnMerc(sim, 'vanguard', 1, 59.5, 10);
    untilWarned(sim, halberdier, 8, [halberdier, merc]);
    holdUntilStruck(sim, halberdier, [halberdier, merc]);
    expect(merc.x).toBeLessThan(60);
    expect(merc.x).toBeLessThan(59.5 + 1);
  });

  it('sweeps once per cooldown', () => {
    const { sim, halberdier, merc } = duel();
    untilWarned(sim, halberdier, 8, [halberdier, merc]);
    let sweeps = 1;
    let last = sim.warnings.find((w) => w.source === halberdier);
    for (let t = 0; t < 4; t += DT) {
      sim.tick(DT);
      halberdier.x = 10;
      halberdier.z = 10;
      merc.x = 12;
      merc.z = 10;
      const now = sim.warnings.find((w) => w.source === halberdier);
      if (now && now !== last) {
        sweeps++;
      }
      last = now ?? last;
    }
    expect(sweeps).toBe(1);
  });
});

describe('the Hollow Crossbowman', () => {
  function field(): { sim: Sim; shooter: Unit; front: Unit; back: Unit } {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const shooter = spawnMonster(sim, 'hollowCrossbowman', 10, 10);
    shooter.aware = true;
    const front = spawnMerc(sim, 'vanguard', 1, 14, 10);
    const back = spawnMerc(sim, 'vanguard', 1, 17, 10);
    return { sim, shooter, front, back };
  }

  it('shows a line first, from the shooter toward its mark', () => {
    const { sim, shooter, front, back } = field();
    expect(untilWarned(sim, shooter, 8, [shooter, front, back])).toBe(true);
    const warning = sim.warnings.find((w) => w.source === shooter);
    expect(warning?.shape.kind).toBe('line');
    expect(warning?.x).toBeCloseTo(shooter.x, 0);
  });

  it('hits every merc on the line', () => {
    const { sim, shooter, front, back } = field();
    untilWarned(sim, shooter, 8, [shooter, front, back]);
    const [a, b] = [front.hp, back.hp];
    holdUntilStruck(sim, shooter, [shooter, front, back]);
    expect(front.hp).toBeLessThan(a);
    expect(back.hp).toBeLessThan(b);
  });

  it('spares a merc that steps off the line', () => {
    const { sim, shooter, front, back } = field();
    untilWarned(sim, shooter, 8, [shooter, front, back]);
    const spared = back.hp;
    back.z += 4;
    holdUntilStruck(sim, shooter, [shooter, front, back]);
    expect(back.hp).toBe(spared);
  });

  it('does not loose a bolt at a merc behind a wall', () => {
    const { sim, shooter, front, back } = field();
    sim.nav = new Nav(60, 40, []);
    const tiles: [number, number][] = [];
    for (let z = 4; z < 16; z++) {
      tiles.push([12, z]);
    }
    sim.nav.block(tiles, 1000);
    expect(untilWarned(sim, shooter, 5, [shooter, front, back])).toBe(false);
  });

  it('cuts its line at a wall that stands in front of a second mark', () => {
    const { sim, shooter, front, back } = field();
    sim.nav = new Nav(60, 40, []);
    sim.nav.block([[15, 10]], 1000);
    // The wall is past the front merc and before the back one
    untilWarned(sim, shooter, 8, [shooter, front, back]);
    const warning = sim.warnings.find((w) => w.source === shooter);
    expect(warning?.shape.kind).toBe('line');
    if (warning?.shape.kind === 'line') {
      expect(warning.shape.x2).toBeLessThan(15.1);
    }
    const spared = back.hp;
    holdUntilStruck(sim, shooter, [shooter, front, back]);
    expect(back.hp).toBe(spared);
  });

  it('does not fire at a merc inside 2 tiles', () => {
    const { sim, shooter, front, back } = field();
    front.x = 11;
    back.x = 11.5;
    back.z = 10.5;
    expect(untilWarned(sim, shooter, 3, [shooter, front, back])).toBe(false);
  });

  it('looses one bolt per cooldown', () => {
    const { sim, shooter, front, back } = field();
    untilWarned(sim, shooter, 8, [shooter, front, back]);
    let bolts = 1;
    let last = sim.warnings.find((w) => w.source === shooter);
    for (let t = 0; t < 4; t += DT) {
      sim.tick(DT);
      const now = sim.warnings.find((w) => w.source === shooter);
      if (now && now !== last) {
        bolts++;
      }
      last = now ?? last;
    }
    expect(bolts).toBe(1);
  });
});

describe('the encounters', () => {
  it('give each its own pair, with no stand-in', () => {
    const cases = [
      ['floodedCellars', 'drownedBell', 'bilgeRat'],
      ['sunkenStreets', 'confessor', 'chainAcolyte'],
      ['barracks', 'hollowHalberdier', 'hollowCrossbowman'],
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
