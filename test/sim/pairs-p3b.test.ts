import { describe, expect, it } from 'vitest';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { encounterById, pairOf } from '../../src/gen/encounters';
import { STATUS_COLOR } from '../../src/render/draw/statuses';
import Nav from '../../src/sim/nav';
import Sim, { strike } from '../../src/sim/sim';
import { DamageFlags } from '../../src/sim/types';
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

// The health a full-strength blow takes from `to`, which is healed after
function dealt(sim: Sim, to: Unit): number {
  const dummy = spawnMonster(sim, 'hollowedButcher', 40, 38);
  let lost = 0;
  for (let i = 0; i < 10; i++) {
    to.hp = to.derived.maxHp;
    const before = to.hp;
    strike(dummy, to, { ratio: 100, flags: DamageFlags.Skill | DamageFlags.Sure });
    lost += before - to.hp;
  }
  to.hp = to.derived.maxHp;
  dummy.die(null);
  return lost / 10;
}

describe('the Drowned Diver', () => {
  function field(): { sim: Sim; diver: Unit; bearer: Unit; merc: Unit } {
    const sim = world();
    const bearer = spawnBearer(sim, 55, 35);
    const merc = spawnMerc(sim, 'vanguard', 20, 20, 12);
    const diver = spawnMonster(sim, 'drownedDiver', 12, 12);
    diver.aware = true;
    return { sim, diver, bearer, merc };
  }

  it('sinks, and shows a ring on the merc', () => {
    const { sim, diver, bearer, merc } = field();
    expect(untilWarned(sim, diver, [bearer, merc])).toBe(true);
    const w = sim.warnings.find((x) => x.source === diver);
    expect(w?.shape.kind).toBe('circle');
    expect(w?.windup).toBe(2);
    expect(w?.x).toBeCloseTo(merc.x, 0);
    expect(diver.hidden).toBe(true);
    expect(diver.statuses.has('submerged')).toBe(true);
  });

  it('rises under the merc 2 seconds later, hits and knocks it down', () => {
    const { sim, diver, bearer, merc } = field();
    untilWarned(sim, diver, [bearer, merc]);
    const before = merc.hp;
    runPinned(sim, 1.5, [bearer, merc]);
    expect(diver.hidden).toBe(true);
    expect(merc.hp).toBe(before);
    runPinned(sim, 0.7, [bearer, merc]);
    expect(diver.hidden).toBe(false);
    expect(Math.hypot(diver.x - merc.x, diver.z - merc.z)).toBeLessThan(1);
    expect(merc.hp).toBeLessThan(before);
    expect(merc.statuses.has('stun')).toBe(true);
  });

  it('takes nothing from a merc that stepped out of the ring', () => {
    const { sim, diver, bearer, merc } = field();
    untilWarned(sim, diver, [bearer, merc]);
    const before = merc.hp;
    merc.x += 7;
    runPinned(sim, 2.2, [bearer, merc]);
    expect(diver.hidden).toBe(false);
    expect(Math.hypot(diver.x - 20, diver.z - 12)).toBeLessThan(1);
    expect(merc.hp).toBe(before);
    expect(merc.statuses.has('stun')).toBe(false);
  });

  it('rises where it sank when the ring spot is blocked meanwhile', () => {
    const sim = world();
    sim.nav = new Nav(60, 40, []);
    const bearer = spawnBearer(sim, 55, 35);
    const merc = spawnMerc(sim, 'vanguard', 20, 20, 12);
    const diver = spawnMonster(sim, 'drownedDiver', 12, 12);
    diver.aware = true;
    untilWarned(sim, diver, [bearer, merc]);
    const start = { x: diver.x, z: diver.z };
    sim.nav.block([[20, 12]], 1000);
    runPinned(sim, 2.2, [bearer, merc]);
    expect(diver.hidden).toBe(false);
    expect(Math.hypot(diver.x - start.x, diver.z - start.z)).toBeLessThan(1);
  });

  it('cannot be targeted while it is under', () => {
    const { sim, diver, bearer, merc } = field();
    untilWarned(sim, diver, [bearer, merc]);
    runPinned(sim, 0.5, [bearer, merc]);
    expect(diver.hidden).toBe(true);
    expect(merc.hp).toBeGreaterThan(0);
  });
});

describe('the Cistern Eel', () => {
  it('builds Shock on the one it bites', () => {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const merc = spawnMerc(sim, 'vanguard', 1, 20, 12);
    const eel = spawnMonster(sim, 'cisternEel', 21, 12);
    eel.aware = true;
    let shocked = false;
    for (let t = 0; t < 20 && !shocked; t += DT) {
      sim.tick(DT);
      shocked = merc.statuses.has('shock') || (merc.buildup.get('shock') ?? 0) > 0;
    }
    expect(shocked).toBe(true);
  });
});

describe('the Inquisitor', () => {
  function court(): { sim: Sim; inq: Unit; merc: Unit; other: Unit; bearer: Unit } {
    const sim = world();
    const bearer = spawnBearer(sim, 20, 14);
    const merc = spawnMerc(sim, 'vanguard', 20, 20, 12);
    const other = spawnMerc(sim, 'ranger', 20, 22, 12);
    const inq = spawnMonster(sim, 'inquisitor', 12, 12);
    inq.aware = true;
    return { sim, inq, merc, other, bearer };
  }

  it('brands one merc, and the brand adds 30% to the damage it takes', () => {
    const { sim, inq, merc, other, bearer } = court();
    const all = [inq, merc, other, bearer];
    runPinned(sim, 2, all);
    const branded = [merc, other].filter((m) => m.statuses.has('branded'));
    expect(branded).toHaveLength(1);
    expect(bearer.statuses.has('branded')).toBe(false);
    const target = branded[0];
    const withBrand = dealt(sim, target);
    target.removeStatus('branded');
    const plain = dealt(sim, target);
    expect(plain).toBeGreaterThan(0);
    // Armor takes a flat share after the brand, so the gain reads a little under 30%
    expect(withBrand / plain).toBeGreaterThan(1.1);
    expect(withBrand / plain).toBeLessThan(1.45);
  });

  it('brands for 6 seconds, then the brand ends', () => {
    const { sim, inq, merc, other, bearer } = court();
    const all = [inq, merc, other, bearer];
    runPinned(sim, 2, all);
    expect([merc, other].filter((m) => m.statuses.has('branded'))).toHaveLength(1);
    runPinned(sim, 3.5, all);
    expect([merc, other].filter((m) => m.statuses.has('branded'))).toHaveLength(1);
    runPinned(sim, 2.5, all);
    expect([merc, other].filter((m) => m.statuses.has('branded'))).toHaveLength(0);
  });

  it('lifts the brand when the Inquisitor dies', () => {
    const { sim, inq, merc, other, bearer } = court();
    runPinned(sim, 2, [inq, merc, other, bearer]);
    expect([merc, other].some((m) => m.statuses.has('branded'))).toBe(true);
    inq.hp = 0;
    inq.lastBlow = { value: 1, flags: 0 };
    inq.die(null);
    sim.tick(DT);
    expect([merc, other].some((m) => m.statuses.has('branded'))).toBe(false);
  });

  it('shows the brand over the merc', () => {
    expect(STATUS_COLOR.branded).toBeDefined();
  });
});

describe('the Scribe', () => {
  it('Blinds for 1 second with a hit', () => {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const merc = spawnMerc(sim, 'vanguard', 20, 20, 12);
    const scribe = spawnMonster(sim, 'scribe', 24, 12);
    scribe.aware = true;
    let seen = -1;
    for (let t = 0; t < 12 && seen < 0; t += DT) {
      runPinned(sim, DT, [merc, scribe]);
      if (merc.statuses.has('blind')) {
        seen = t;
      }
    }
    expect(seen).toBeGreaterThanOrEqual(0);
    const left = merc.statuses.get('blind')?.remaining ?? 0;
    expect(left).toBeLessThanOrEqual(1);
    runPinned(sim, 1.2, [merc, scribe]);
    expect(merc.statuses.has('blind')).toBe(false);
  });
});

describe('the Hollowed Butcher', () => {
  function field(): { sim: Sim; butcher: Unit; bearer: Unit; merc: Unit } {
    const sim = world();
    const bearer = spawnBearer(sim, 16, 12);
    const merc = spawnMerc(sim, 'vanguard', 20, 14, 18);
    const butcher = spawnMonster(sim, 'hollowedButcher', 12, 12);
    butcher.aware = true;
    return { sim, butcher, bearer, merc };
  }

  it('shows a 5 tile line first, and hits whoever stays on it', () => {
    const { sim, butcher, bearer, merc } = field();
    expect(untilWarned(sim, butcher, [bearer, merc, butcher])).toBe(true);
    const w = sim.warnings.find((x) => x.source === butcher);
    expect(w?.shape.kind).toBe('line');
    if (w?.shape.kind === 'line') {
      expect(Math.hypot(w.shape.x2 - w.x, w.shape.z2 - w.z)).toBeCloseTo(5, 1);
    }
    const before = bearer.hp;
    runPinned(sim, 1.2, [bearer, merc, butcher]);
    expect(bearer.hp).toBeLessThan(before);
    expect(bearer.statuses.has('bleed')).toBe(true);
    expect(merc.statuses.has('bleed')).toBe(false);
  });

  it('spares a unit that stepped off the line', () => {
    const { sim, butcher, bearer, merc } = field();
    untilWarned(sim, butcher, [bearer, merc, butcher]);
    const before = bearer.hp;
    bearer.z += 6;
    runPinned(sim, 1.2, [bearer, merc, butcher]);
    expect(bearer.hp).toBe(before);
    expect(bearer.statuses.has('bleed')).toBe(false);
  });

  it('does not cleave a unit behind a wall', () => {
    const { sim, butcher, bearer, merc } = field();
    sim.nav = new Nav(60, 40, []);
    sim.nav.block([[14, 12]], 1000);
    const before = bearer.hp;
    runPinned(sim, 4, [bearer, merc, butcher]);
    expect(bearer.hp).toBe(before);
    expect(sim.warnings.some((w) => w.source === butcher)).toBe(false);
  });

  it('ends the bleeding when the Butcher dies', () => {
    const { sim, butcher, bearer, merc } = field();
    untilWarned(sim, butcher, [bearer, merc, butcher]);
    runPinned(sim, 1.2, [bearer, merc, butcher]);
    expect(bearer.statuses.has('bleed')).toBe(true);
    butcher.hp = 0;
    butcher.lastBlow = { value: 1, flags: 0 };
    butcher.die(null);
    sim.tick(DT);
    expect(bearer.statuses.has('bleed')).toBe(false);
  });

  it('shows the bleeding over the unit', () => {
    expect(STATUS_COLOR.bleed).toBeDefined();
  });

  it('throws once per cooldown', () => {
    const { sim, butcher, bearer, merc } = field();
    untilWarned(sim, butcher, [bearer, merc, butcher]);
    runPinned(sim, 1.2, [bearer, merc, butcher]);
    runPinned(sim, 3, [bearer, merc, butcher]);
    expect(sim.warnings.some((w) => w.source === butcher)).toBe(false);
  });
});

describe('the Hollowed Urchin', () => {
  function pace(kind: 'hollowedUrchin' | 'hollowSoldier'): number {
    const sim = world();
    const bearer = spawnBearer(sim, 50, 20);
    spawnMerc(sim, 'vanguard', 20, 10, 30);
    const u = spawnMonster(sim, kind, 20, 20);
    u.aware = true;
    const start = u.distanceTo(bearer);
    for (let t = 0; t < 3; t += DT) {
      sim.tick(DT);
    }
    return start - u.distanceTo(bearer);
  }

  it('goes for the bearer, faster than a Hollow soldier', () => {
    expect(pace('hollowedUrchin')).toBeGreaterThan(pace('hollowSoldier') * 1.4);
  });
});

describe('pairOf', () => {
  it('gives each encounter its own two monsters', () => {
    const cases = [
      ['cistern', 'drownedDiver', 'cisternEel'],
      ['scriptorium', 'inquisitor', 'scribe'],
      ['hollowedMarket', 'hollowedButcher', 'hollowedUrchin'],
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
