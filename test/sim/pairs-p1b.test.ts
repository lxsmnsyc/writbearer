import { describe, expect, it } from 'vitest';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { encounterById, pairOf } from '../../src/gen/encounters';
import { isRested } from '../../src/sim/corpse';
import { flies } from '../../src/sim/flight';
import { lightOf } from '../../src/sim/light';
import Sim from '../../src/sim/sim';
import { DamageFlags, DamageKind, DamagePriority, Element } from '../../src/sim/types';
import { SimEvents } from '../../src/sim/events';
import type Unit from '../../src/sim/unit';

const DT = 0.05;

function world(walls: { x: number; z: number; r: number }[] = []): Sim {
  const sim = new Sim(1);
  sim.obstacles.push(...walls);
  sim.setWorld([{ x0: 0, z0: 0, x1: 60, z1: 40 }]);
  return sim;
}

function run(sim: Sim, seconds: number): void {
  for (let t = 0; t < seconds; t += DT) {
    sim.tick(DT);
  }
}

// Ticks until a warning from `source` is on the ground. Returns whether one came.
function untilWarned(sim: Sim, source: Unit, seconds = 8): boolean {
  for (let t = 0; t < seconds; t += DT) {
    sim.tick(DT);
    if (sim.warnings.some((w) => w.source === source)) {
      return true;
    }
  }
  return false;
}

// A plain blow from `from`, the kind a bite or a swing is
function bite(from: Unit, to: Unit, fixed = 10): void {
  from.hit(to, { kind: DamageKind.True, fixed, flags: DamageFlags.BasicAttack });
}

// Puts a merc down as a body
function fell(merc: Unit): void {
  // A small last blow: one of 30% of max health or more would tear the body
  merc.hp = 1;
  merc.hit(merc, { kind: DamageKind.True, fixed: 1, flags: DamageFlags.BasicAttack });
}

// Ticks while holding units where they stand, so no AI walks them off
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

describe('the Grave Gorger', () => {
  function field(felled: number[]): { sim: Sim; gorger: Unit; bodies: Unit[] } {
    const sim = world();
    spawnBearer(sim, 50, 30);
    const gorger = spawnMonster(sim, 'graveGorger', 10, 10);
    gorger.aware = true;
    gorger.hp = gorger.derived.maxHp * 0.5;
    const bodies = [
      spawnMonster(sim, 'husk', 12, 10),
      spawnMonster(sim, 'husk', 12, 11),
      spawnMonster(sim, 'husk', 20, 10),
    ];
    // Only monster bodies, so nothing fights the Gorger
    for (const i of felled) {
      fell(bodies[i]);
    }
    return { sim, gorger, bodies };
  }

  it('eats a body within 3 tiles and heals 15% of its health', () => {
    const { sim, gorger, bodies } = field([0]);
    const before = gorger.hp;
    run(sim, 1.5);
    expect(isRested(bodies[0])).toBe(true);
    expect(gorger.hp - before).toBeGreaterThanOrEqual(gorger.derived.maxHp * 0.15 - 1);
  });

  it('leaves a body more than 3 tiles away', () => {
    const { sim, gorger, bodies } = field([2]);
    const before = gorger.hp;
    run(sim, 3);
    expect(isRested(bodies[2])).toBe(false);
    expect(gorger.hp).toBeLessThanOrEqual(before);
  });

  it('eats one body per 8 seconds', () => {
    const { sim, gorger, bodies } = field([0, 1, 2]);
    // Held in place: left alone, it walks off toward the bearer
    runPinned(sim, 3, [gorger]);
    expect([bodies[0], bodies[1]].filter((m) => isRested(m))).toHaveLength(1);
    runPinned(sim, 8, [gorger]);
    expect(isRested(bodies[0]) && isRested(bodies[1])).toBe(true);
  });

  it('never eats the body of a fallen merc, which must be able to stand up', () => {
    const { sim, gorger } = field([]);
    const merc = spawnMerc(sim, 'vanguard', 1, 11, 10);
    fell(merc);
    const before = gorger.hp;
    runPinned(sim, 12, [gorger]);
    expect(isRested(merc)).toBe(false);
    expect(gorger.hp).toBeLessThanOrEqual(before);
  });
});

describe('the Carrion Moth', () => {
  it('flies, so melee mercs cannot pick it while aloft', () => {
    const moth = spawnMonster(world(), 'carrionMoth', 10, 10);
    expect(flies(moth)).toBe(true);
  });

  it('dims the light of whoever it bites for 3 seconds', () => {
    const sim = world();
    const bearer = spawnBearer(sim, 12, 10);
    const merc = spawnMerc(sim, 'vanguard', 1, 14, 10);
    const moth = spawnMonster(sim, 'carrionMoth', 10, 10);
    const full = lightOf(bearer);
    bite(moth, bearer);
    expect(lightOf(bearer)).toBeLessThan(full);
    // A bite on another unit does not dim the bearer, and the dim ends
    expect(lightOf(merc)).toBe(merc.kit.sight);
    run(sim, 3.5);
    expect(lightOf(bearer)).toBeCloseTo(full);
  });

  it('does not stack: a second bite only renews the dim', () => {
    const sim = world();
    const bearer = spawnBearer(sim, 12, 10);
    const moth = spawnMonster(sim, 'carrionMoth', 10, 10);
    bite(moth, bearer);
    const once = lightOf(bearer);
    bite(moth, bearer);
    expect(lightOf(bearer)).toBeCloseTo(once);
  });

  it('does not dim from a blow that is not a basic attack', () => {
    const sim = world();
    const bearer = spawnBearer(sim, 12, 10);
    const moth = spawnMonster(sim, 'carrionMoth', 10, 10);
    const full = lightOf(bearer);
    moth.hit(bearer, { kind: DamageKind.True, fixed: 10, flags: DamageFlags.Skill });
    expect(lightOf(bearer)).toBeCloseTo(full);
  });
});

describe('the Tithe Bailiff', () => {
  function court(): { sim: Sim; bailiff: Unit; merc: Unit; other: Unit } {
    const sim = world();
    spawnBearer(sim, 50, 30);
    const merc = spawnMerc(sim, 'vanguard', 1, 17, 10);
    const other = spawnMerc(sim, 'vanguard', 1, 18, 14);
    const bailiff = spawnMonster(sim, 'titheBailiff', 10, 10);
    bailiff.aware = true;
    return { sim, bailiff, merc, other };
  }

  // The damage one blow from `from` does to `to`
  function dealt(sim: Sim, from: Unit, to: Unit): number {
    let value = 0;
    const listener = sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
      if (event.source === from && event.target === to) {
        value = event.value;
      }
    });
    bite(from, to, 100);
    listener.stop();
    return value;
  }

  it('marks the nearest merc, and the mark cuts its damage by 30%', () => {
    const { sim, bailiff, merc, other } = court();
    const dummy = spawnMonster(sim, 'husk', 30, 30);
    const plain = dealt(sim, merc, dummy);
    runPinned(sim, 2, [bailiff, merc, other]);
    expect(merc.statuses.has('tithed')).toBe(true);
    const marked = dealt(sim, merc, dummy);
    expect(marked).toBeCloseTo(plain * 0.7, 0);
    expect(bailiff.alive).toBe(true);
  });

  it('lifts the mark when the merc hits the Bailiff, and the hit lands in full', () => {
    const { sim, bailiff, merc, other } = court();
    runPinned(sim, 2, [bailiff, merc, other]);
    expect(merc.statuses.has('tithed')).toBe(true);
    const hit = dealt(sim, merc, bailiff);
    expect(merc.statuses.has('tithed')).toBe(false);
    expect(hit).toBeGreaterThan(70);
  });

  it('marks one merc per 10 seconds', () => {
    const { sim, bailiff, merc, other } = court();
    const all = [bailiff, merc, other];
    runPinned(sim, 2, all);
    const marked = [merc, other].filter((m) => m.statuses.has('tithed'));
    expect(marked).toHaveLength(1);
    runPinned(sim, 5, all);
    expect([merc, other].filter((m) => m.statuses.has('tithed'))).toHaveLength(1);
    runPinned(sim, 6, all);
    expect([merc, other].filter((m) => m.statuses.has('tithed'))).toHaveLength(2);
  });

  it('lifts every mark when the Bailiff dies', () => {
    const { sim, bailiff, merc, other } = court();
    const all = [bailiff, merc, other];
    runPinned(sim, 2, all);
    expect(merc.statuses.has('tithed') || other.statuses.has('tithed')).toBe(true);
    fell(bailiff);
    sim.tick(DT);
    expect(merc.statuses.has('tithed')).toBe(false);
    expect(other.statuses.has('tithed')).toBe(false);
  });

  it('never marks the bearer', () => {
    const sim = world();
    const bearer = spawnBearer(sim, 12, 10);
    const bailiff = spawnMonster(sim, 'titheBailiff', 10, 10);
    bailiff.aware = true;
    run(sim, 3);
    expect(bearer.statuses.has('tithed')).toBe(false);
  });
});

describe('the Drowned Miller', () => {
  function mill(walls: { x: number; z: number; r: number }[] = []): {
    sim: Sim;
    miller: Unit;
    merc: Unit;
  } {
    const sim = world(walls);
    spawnBearer(sim, 50, 30);
    const merc = spawnMerc(sim, 'vanguard', 1, 15, 10);
    const miller = spawnMonster(sim, 'drownedMiller', 10, 10);
    miller.aware = true;
    miller.target = merc;
    return { sim, miller, merc };
  }

  it('shows a 6 tile line first, then hits and knocks back whoever stays on it', () => {
    const { sim, miller, merc } = mill();
    expect(untilWarned(sim, miller)).toBe(true);
    const warning = sim.warnings.find((w) => w.source === miller);
    expect(warning?.shape.kind).toBe('line');
    if (warning?.shape.kind === 'line') {
      expect(Math.hypot(warning.shape.x2 - warning.x, warning.shape.z2 - warning.z)).toBeCloseTo(6);
    }
    const hp = merc.hp;
    // The merc holds its ground until the stone lands, so it reaches it
    runPinned(sim, 1.1, [merc, miller]);
    expect(merc.hp).toBe(hp);
    run(sim, 0.2);
    expect(merc.hp).toBeLessThan(hp);
    expect(merc.x).toBeGreaterThan(15.5);
  });

  it('spares a merc that steps off the line', () => {
    const { sim, miller, merc } = mill();
    expect(untilWarned(sim, miller)).toBe(true);
    const hp = merc.hp;
    merc.x = 15;
    merc.z = 14;
    runPinned(sim, 1.3, [merc, miller]);
    expect(merc.hp).toBe(hp);
    expect(merc.z).toBeCloseTo(14);
  });

  it('stops a knocked back merc at a wall', () => {
    const wall = Array.from({ length: 9 }, (_, i) => ({ x: 17.2, z: 4 + i * 1.5, r: 1 }));
    const { sim, miller, merc } = mill(wall);
    expect(untilWarned(sim, miller)).toBe(true);
    runPinned(sim, 1.1, [merc, miller]);
    run(sim, 0.2);
    expect(sim.nav?.walkable(merc.x, merc.z)).toBe(true);
    expect(merc.x).toBeLessThan(17.2);
  });

  it('does not roll again before its cooldown', () => {
    const { sim, miller, merc } = mill();
    expect(untilWarned(sim, miller)).toBe(true);
    run(sim, 1.5);
    merc.x = 15;
    merc.z = 14;
    let again = false;
    for (let t = 0; t < 4; t += DT) {
      sim.tick(DT);
      again = again || sim.warnings.some((w) => w.source === miller);
    }
    expect(again).toBe(false);
  });

  it('is Spectral', () => {
    expect(spawnMonster(world(), 'drownedMiller', 10, 10).element).toBe(Element.Spectral);
  });
});

describe('the Weir Leech', () => {
  it('slows the merc it bites by 20% for 2 seconds', () => {
    const sim = world();
    spawnBearer(sim, 50, 30);
    const merc = spawnMerc(sim, 'vanguard', 1, 12, 10);
    const leech = spawnMonster(sim, 'weirLeech', 10, 10);
    const speed = merc.speed;
    bite(leech, merc);
    expect(merc.speed).toBeCloseTo(speed * 0.8);
    run(sim, 2.3);
    expect(merc.speed).toBeCloseTo(speed);
  });

  it('does not slow from a blow that is not a basic attack', () => {
    const sim = world();
    spawnBearer(sim, 50, 30);
    const merc = spawnMerc(sim, 'vanguard', 1, 12, 10);
    const leech = spawnMonster(sim, 'weirLeech', 10, 10);
    const speed = merc.speed;
    leech.hit(merc, { kind: DamageKind.True, fixed: 10, flags: DamageFlags.Skill });
    expect(merc.speed).toBeCloseTo(speed);
  });

  it('does not stack on a second bite', () => {
    const sim = world();
    spawnBearer(sim, 50, 30);
    const merc = spawnMerc(sim, 'vanguard', 1, 12, 10);
    const leech = spawnMonster(sim, 'weirLeech', 10, 10);
    const speed = merc.speed;
    bite(leech, merc);
    bite(leech, merc);
    expect(merc.speed).toBeCloseTo(speed * 0.8);
  });
});

describe('the pairs', () => {
  it('give each encounter its own large and small monster, with no stand-in', () => {
    const cases = [
      ['carrionField', 'graveGorger', 'carrionMoth'],
      ['titheBarn', 'titheBailiff', 'titheTaker'],
      ['millWeir', 'drownedMiller', 'weirLeech'],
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
