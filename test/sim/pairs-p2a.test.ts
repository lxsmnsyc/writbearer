import { describe, expect, it } from 'vitest';
import RNG from '../../src/core/rng';
import ObjectiveRun from '../../src/game/objective';
import { enterStage, spawnParty } from '../../src/game/stage';
import { generateStage } from '../../src/gen/stage';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { encounterById, pairOf } from '../../src/gen/encounters';
import { raisedBy } from '../../src/sim/raise';
import { flies, isAloft } from '../../src/sim/flight';
import { SimEvents } from '../../src/sim/events';
import Alarms from '../../src/game/alarms';
import Sim from '../../src/sim/sim';
import { DamageFlags, DamageKind, DamagePriority, Side } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

const DT = 0.05;

function world(): Sim {
  const sim = new Sim(1);
  sim.setWorld([{ x0: 0, z0: 0, x1: 60, z1: 40 }]);
  return sim;
}

function run(sim: Sim, seconds: number): void {
  for (let t = 0; t < seconds; t += DT) {
    sim.tick(DT);
  }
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

// Ticks until a warning from `source` is on the ground. Returns whether one came.
function untilWarned(sim: Sim, source: Unit, seconds = 12, pinned: Unit[] = []): boolean {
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

// A plain blow from `from`, the kind a bite or a swing is
function bite(from: Unit, to: Unit, fixed = 100): number {
  let seen = 0;
  const off = listenDamage(from.sim, (v) => {
    seen = v;
  });
  from.hit(to, { kind: DamageKind.True, fixed, flags: DamageFlags.BasicAttack });
  off();
  return seen;
}

// Records the value of the next damage event once every listener has run
function listenDamage(sim: Sim, record: (value: number) => void): () => void {
  let live = true;
  sim.on(SimEvents.UnitDamage, DamagePriority.Post, (event) => {
    if (live) {
      record(event.value);
    }
  });
  return () => {
    live = false;
  };
}

describe('the Rift Vulture', () => {
  function field(): { sim: Sim; vulture: Unit; weak: Unit; strong: Unit } {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const weak = spawnMerc(sim, 'vanguard', 1, 20, 10);
    const strong = spawnMerc(sim, 'vanguard', 1, 20, 14);
    weak.hp = weak.derived.maxHp * 0.3;
    const vulture = spawnMonster(sim, 'riftVulture', 8, 12);
    vulture.aware = true;
    return { sim, vulture, weak, strong };
  }

  it('flies', () => {
    expect(flies(field().vulture)).toBe(true);
  });

  it('marks a circle under the weakest of the party, not the nearest', () => {
    const { sim, vulture, weak, strong } = field();
    expect(untilWarned(sim, vulture, 12, [weak, strong])).toBe(true);
    const warning = sim.warnings.find((w) => w.source === vulture);
    expect(warning?.x).toBeCloseTo(weak.x, 0);
    expect(warning?.z).toBeCloseTo(weak.z, 0);
    expect(isAloft(vulture)).toBe(true);
  });

  it('hits whoever stays on the circle, then lands on it', () => {
    const { sim, vulture, weak, strong } = field();
    untilWarned(sim, vulture, 12, [weak, strong]);
    const before = weak.hp;
    runPinned(sim, 1.6, [weak, strong]);
    expect(weak.hp).toBeLessThan(before);
    expect(isAloft(vulture)).toBe(false);
    expect(vulture.distanceTo(weak)).toBeLessThan(3);
  });

  it('misses a merc that steps off the circle in time', () => {
    const { sim, vulture, weak, strong } = field();
    untilWarned(sim, vulture, 12, [weak, strong]);
    const before = weak.hp;
    weak.x += 5;
    runPinned(sim, 1.6, [weak, strong]);
    expect(weak.hp).toBe(before);
  });

  it('dives once per cooldown', () => {
    const { sim, vulture, weak, strong } = field();
    untilWarned(sim, vulture, 12, [weak, strong]);
    const first = sim.warnings.find((w) => w.source === vulture);
    // The first circle fills and ends; the next may come only after 8 seconds
    let dives = 1;
    let last = first;
    for (let t = 0; t < 6; t += DT) {
      sim.tick(DT);
      const now = sim.warnings.find((w) => w.source === vulture);
      if (now && now !== last) {
        dives++;
      }
      last = now ?? last;
    }
    expect(dives).toBe(1);
  });
});

describe('the Siege Captain', () => {
  function field(): { sim: Sim; captain: Unit; banner: Unit; near: Unit; far: Unit; merc: Unit } {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const merc = spawnMerc(sim, 'vanguard', 1, 40, 30);
    const captain = spawnMonster(sim, 'siegeCaptain', 10, 10);
    captain.aware = true;
    const near = spawnMonster(sim, 'hollowPikeman', 12, 10);
    const far = spawnMonster(sim, 'hollowPikeman', 30, 10);
    const before = new Set(sim.units);
    run(sim, 2);
    const banner = [...sim.units].find((u) => !before.has(u) && u.kind === 'warBanner');
    if (!banner) {
      throw new Error('the captain planted no banner');
    }
    return { sim, captain, banner, near, far, merc };
  }

  it('plants a war banner as it wakes', () => {
    const { banner } = field();
    expect(banner).toBeDefined();
    expect(banner.kind).toBe('warBanner');
    expect(banner.side).toBe(Side.Monster);
  });

  it('plants one banner only', () => {
    const { sim, banner } = field();
    run(sim, 6);
    const posts = [...sim.units].filter((u) => u.kind === 'warBanner');
    expect(posts).toEqual([banner]);
  });

  it('adds 20% to the damage of a monster within 5 tiles, and not to one farther off', () => {
    const { sim, near, far, merc } = field();
    expect(bite(near, merc)).toBeCloseTo(120, 5);
    expect(bite(far, merc)).toBeCloseTo(100, 5);
    expect(sim.units.has(near)).toBe(true);
  });

  it('adds nothing to a merc standing near it', () => {
    const { sim, banner } = field();
    const merc = spawnMerc(sim, 'vanguard', 1, banner.x + 1, banner.z);
    const foe = spawnMonster(sim, 'hollowPikeman', 40, 35);
    expect(bite(merc, foe)).toBeCloseTo(100, 5);
  });

  it('loses its bonus when the banner is broken', () => {
    const { banner, near, merc } = field();
    banner.hp = 0;
    banner.lastBlow = { value: 1, flags: 0 };
    banner.die(null);
    expect(bite(near, merc)).toBeCloseTo(100, 5);
  });

  it('loses its banner when the captain dies', () => {
    const { captain, banner, near, merc } = field();
    captain.hp = 0;
    captain.lastBlow = { value: 1, flags: 0 };
    captain.die(null);
    expect(banner.alive).toBe(false);
    expect(bite(near, merc)).toBeCloseTo(100, 5);
  });
});

describe('the war banner', () => {
  it('is no horn post: an Alarmed Horn-Bearer does not run for it', () => {
    const sim = world();
    const captain = spawnMonster(sim, 'siegeCaptain', 10, 10);
    captain.aware = true;
    run(sim, 2);
    const herald = spawnMonster(sim, 'hornBearer', 30, 30);
    herald.aware = true;
    const alarms = new Alarms();
    const blown = alarms.update(sim, DT, ['husk'], null);
    expect(blown).toBe(0);
    expect(herald.alarm).toBeNull();
  });

  it('is not counted by a Silence objective, which ends once the horn posts are broken', () => {
    const stage = generateStage(new RNG(3), 10, {
      kind: 'combat',
      ahead: ['combat'],
      objective: 'silence',
    });
    const sim = new Sim(1);
    enterStage(sim, stage);
    spawnParty(sim, stage, []);
    const objective = new ObjectiveRun('silence', stage);
    for (const post of sim.living(Side.Monster).filter((u) => u.kind === 'hornPost')) {
      post.hp = 0;
      post.lastBlow = { value: 1, flags: 0 };
      post.die(null);
    }
    const captain = spawnMonster(sim, 'siegeCaptain', sim.bearer?.x ?? 10, sim.bearer?.z ?? 10);
    captain.aware = true;
    run(sim, 2);
    expect(sim.living(Side.Monster).some((u) => u.kind === 'warBanner')).toBe(true);
    expect(objective.update(sim, DT)).toBe(true);
  });
});

describe('the Hollow Pikeman', () => {
  function duel(gap: number): { sim: Sim; merc: Unit } {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const pike = spawnMonster(sim, 'hollowPikeman', 10, 10);
    pike.aware = true;
    const merc = spawnMerc(sim, 'vanguard', 1, 10 + gap, 10);
    runPinned(sim, 4, [pike, merc]);
    return { sim, merc };
  }

  it('strikes from 2 tiles away', () => {
    const { merc } = duel(1.9);
    expect(merc.hp).toBeLessThan(merc.derived.maxHp);
  });

  it('cannot strike from beyond its pike', () => {
    const { merc } = duel(2.8);
    expect(merc.hp).toBe(merc.derived.maxHp);
  });
});

describe('the Bone Thrall', () => {
  function crypt(bodies: number): { sim: Sim; priest: Unit; merc: Unit } {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const priest = spawnMonster(sim, 'ossuaryPriest', 10, 10);
    priest.aware = true;
    for (let i = 0; i < bodies; i++) {
      const body = spawnMonster(sim, 'penitent', 12, 8 + i);
      body.hp = 0;
      body.lastBlow = { value: 1, flags: 0 };
      body.die(null);
    }
    const merc = spawnMerc(sim, 'vanguard', 1, 14, 12);
    merc.hp = 1;
    merc.hit(merc, { kind: DamageKind.True, fixed: 1, flags: DamageFlags.BasicAttack });
    return { sim, priest, merc };
  }

  it('only attacks: it has no skill', () => {
    const thrall = spawnMonster(world(), 'boneThrall', 10, 10);
    expect(thrall.skills).toHaveLength(0);
  });

  it('is what the Ossuary Priest raises, at most 3 at a time', () => {
    const { sim, priest } = crypt(5);
    runPinned(sim, 40, [priest]);
    const brood = raisedBy(priest);
    expect(brood.length).toBeGreaterThan(0);
    expect(brood.length).toBeLessThanOrEqual(3);
    for (const unit of brood) {
      expect(unit.kind).toBe('boneThrall');
    }
  });

  it('never takes the body of a fallen merc, which must be able to stand up', () => {
    const { sim, priest, merc } = crypt(2);
    runPinned(sim, 30, [priest, merc]);
    expect(sim.units.has(merc)).toBe(true);
    expect(merc.alive).toBe(false);
    for (const unit of raisedBy(priest)) {
      expect(unit.side).toBe(Side.Monster);
    }
  });
});

describe('the Blight Mound', () => {
  function seam(): { sim: Sim; mound: Unit } {
    const sim = world();
    spawnBearer(sim, 58, 38);
    const mound = spawnMonster(sim, 'blightMound', 10, 10);
    mound.aware = true;
    return { sim, mound };
  }

  function grubs(sim: Sim): Unit[] {
    return [...sim.units].filter((u) => u.kind === 'seamGrub' && u.alive);
  }

  it('does not move', () => {
    const { sim, mound } = seam();
    const merc = spawnMerc(sim, 'vanguard', 1, 15, 10);
    runPinned(sim, 5, [merc]);
    expect(mound.x).toBeCloseTo(10, 5);
    expect(mound.z).toBeCloseTo(10, 5);
  });

  it('spits at a merc 5.5 tiles away, and not at one 8 tiles away', () => {
    const { sim } = seam();
    const near = spawnMerc(sim, 'vanguard', 1, 15.5, 10);
    const far = spawnMerc(sim, 'vanguard', 1, 10, 18);
    runPinned(sim, 6, [near, far]);
    expect(near.hp).toBeLessThan(near.derived.maxHp);
    expect(far.hp).toBe(far.derived.maxHp);
  });

  it('buds a Seam Grub every 4 seconds', () => {
    const { sim, mound } = seam();
    runPinned(sim, 1.5, [mound]);
    expect(grubs(sim)).toHaveLength(1);
    runPinned(sim, 2, [mound]);
    expect(grubs(sim)).toHaveLength(1);
    runPinned(sim, 2, [mound]);
    expect(grubs(sim)).toHaveLength(2);
  });

  it('keeps at most 6 grubs alive', () => {
    const { sim, mound } = seam();
    const spots = grubs(sim);
    expect(spots).toHaveLength(0);
    for (let t = 0; t < 60; t += DT) {
      sim.tick(DT);
      for (const g of grubs(sim)) {
        g.x = 10;
        g.z = 14;
      }
    }
    expect(grubs(sim)).toHaveLength(6);
    expect(mound.alive).toBe(true);
  });
});

describe('the pairs', () => {
  it('give each phase 2 encounter its own two monsters, no stand-in', () => {
    const cases = [
      ['chasmBridges', 'riftVulture', 'crawler'],
      ['siegeLines', 'siegeCaptain', 'hollowPikeman'],
      ['necropolis', 'ossuaryPriest', 'boneThrall'],
      ['blightSeam', 'blightMound', 'seamGrub'],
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
