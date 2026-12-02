import { describe, expect, it } from 'vitest';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { encounterById, pairOf } from '../../src/gen/encounters';
import { lightGround } from '../../src/content/monsters/p2b/fire';
import { WAKE_MOST } from '../../src/content/monsters/p2b/beacon-keeper';
import ObjectiveRun from '../../src/game/objective';
import { enterStage, spawnParty } from '../../src/game/stage';
import { generateStage } from '../../src/gen/stage';
import RNG from '../../src/core/rng';
import { SimEvents } from '../../src/sim/events';
import Sim from '../../src/sim/sim';
import { ROOTED, SLOWED } from '../../src/sim/statuses';
import type { StatusDef } from '../../src/sim/status';
import { DamagePriority, Side } from '../../src/sim/types';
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

describe('the Kiln Brute', () => {
  function field(): { sim: Sim; brute: Unit; bearer: Unit; merc: Unit } {
    const sim = world();
    const bearer = spawnBearer(sim, 20, 12);
    const merc = spawnMerc(sim, 'vanguard', 1, 40, 30);
    const brute = spawnMonster(sim, 'kilnBrute', 12, 12);
    brute.aware = true;
    return { sim, brute, bearer, merc };
  }

  it('shows a 2 tile circle on the bearer before the pot lands', () => {
    const { sim, brute, bearer, merc } = field();
    expect(untilWarned(sim, brute, [bearer, merc])).toBe(true);
    const w = sim.warnings.find((x) => x.source === brute);
    expect(w?.shape).toEqual({ kind: 'circle', r: 2 });
    expect(w?.x).toBeCloseTo(bearer.x, 0);
    expect(sim.zones).toHaveLength(0);
  });

  it('burns the circle for 5 seconds after it fills', () => {
    const { sim, brute, bearer, merc } = field();
    untilWarned(sim, brute, [bearer, merc]);
    runPinned(sim, 1.5, [bearer, merc, brute]);
    const zone = sim.zones.find((z) => z.kind === 'slagFire');
    expect(zone).toBeDefined();
    expect(zone?.r).toBe(2);
    expect(zone?.life).toBeGreaterThan(3);
    runPinned(sim, 5, [bearer, merc, brute]);
    expect(sim.zones.find((z) => z.kind === 'slagFire' && z === zone)).toBeUndefined();
  });

  it('does not strike a bearer that steps off the circle in time', () => {
    const { sim, brute, bearer, merc } = field();
    untilWarned(sim, brute, [bearer, merc]);
    const before = bearer.hp;
    bearer.x += 6;
    runPinned(sim, 1.6, [bearer, merc]);
    expect(bearer.hp).toBe(before);
  });

  it('hurts a merc standing in the fire, and not one outside', () => {
    const { sim, brute, bearer, merc } = field();
    const near = spawnMerc(sim, 'vanguard', 1, 20.5, 12);
    untilWarned(sim, brute, [bearer, merc, near]);
    runPinned(sim, 1.5, [bearer, merc, near, brute]);
    const inside = near.hp;
    const outside = merc.hp;
    runPinned(sim, 2.5, [bearer, merc, near, brute]);
    expect(near.hp).toBeLessThan(inside);
    expect(merc.hp).toBe(outside);
  });

  it('does not throw the pot again before its cooldown', () => {
    const { sim, brute, bearer, merc } = field();
    untilWarned(sim, brute, [bearer, merc]);
    const first = sim.warnings.find((w) => w.source === brute);
    let again = false;
    for (let t = 0; t < 6; t += DT) {
      sim.tick(DT);
      const now = sim.warnings.find((w) => w.source === brute);
      if (now && now !== first) {
        again = true;
      }
    }
    expect(again).toBe(false);
  });
});

describe('the Ember Husk', () => {
  it('builds Burn on the one it hits', () => {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const merc = spawnMerc(sim, 'vanguard', 1, 20, 12);
    const husk = spawnMonster(sim, 'emberHusk', 21, 12);
    husk.aware = true;
    let burning = false;
    for (let t = 0; t < 20 && !burning; t += DT) {
      sim.tick(DT);
      burning = merc.statuses.has('burn') || (merc.buildup.get('burn') ?? 0) > 0;
    }
    expect(burning).toBe(true);
  });
});

describe('the Beacon Keeper', () => {
  function field(): { sim: Sim; keeper: Unit; beacon: Unit; sleepers: Unit[] } {
    const sim = world();
    spawnBearer(sim, 55, 35);
    spawnMerc(sim, 'vanguard', 1, 50, 35);
    const keeper = spawnMonster(sim, 'beaconKeeper', 10, 10);
    const sleepers = [
      spawnMonster(sim, 'hollowSoldier', 20, 10),
      spawnMonster(sim, 'hollowSoldier', 21, 11),
      spawnMonster(sim, 'hollowSoldier', 45, 5),
    ];
    keeper.aware = true;
    const before = new Set(sim.units);
    runPinned(sim, 2, [keeper, ...sleepers]);
    const beacon = [...sim.units].find((u) => !before.has(u) && u.kind === 'beacon');
    if (!beacon) {
      throw new Error('the keeper lit no beacon');
    }
    return { sim, keeper, beacon, sleepers };
  }

  it('lights one beacon as it wakes', () => {
    const { sim, beacon } = field();
    expect(beacon.side).toBe(Side.Monster);
    runPinned(sim, 4, []);
    expect([...sim.units].filter((u) => u.kind === 'beacon')).toEqual([beacon]);
  });

  it('wakes the nearest pack every 10 seconds, and not the far one', () => {
    const { sim, keeper, sleepers } = field();
    runPinned(sim, 6, [keeper, ...sleepers]);
    expect(sleepers[0].aware).toBe(false);
    runPinned(sim, 2, [keeper, ...sleepers]);
    expect(sleepers[0].aware).toBe(false);
    runPinned(sim, 2, [keeper, ...sleepers]);
    expect(sleepers[0].aware).toBe(true);
    expect(sleepers[1].aware).toBe(true);
    expect(sleepers[2].aware).toBe(false);
    runPinned(sim, 10, [keeper, sleepers[2]]);
    expect(sleepers[2].aware).toBe(true);
  });

  it('wakes at most 3 packs, then no more', () => {
    const { sim, keeper } = field();
    const packs: Unit[] = [];
    for (let i = 0; i < 5; i++) {
      packs.push(spawnMonster(sim, 'hollowSoldier', 20 + i * 8, 30));
    }
    runPinned(sim, 60, [keeper, ...packs]);
    expect(packs.filter((p) => p.aware)).toHaveLength(WAKE_MOST);
  });

  it('wakes nobody once the beacon is broken', () => {
    const { sim, keeper, beacon, sleepers } = field();
    kill(beacon);
    runPinned(sim, 25, [keeper, ...sleepers]);
    expect(sleepers.some((s) => s.aware)).toBe(false);
  });

  it('loses its beacon when the keeper dies', () => {
    const { sim, keeper, beacon, sleepers } = field();
    kill(keeper);
    expect(beacon.alive).toBe(false);
    runPinned(sim, 25, sleepers);
    expect(sleepers.some((s) => s.aware)).toBe(false);
  });
});

describe('the Hollow Runner', () => {
  it('moves 50% faster than a Hollow soldier', () => {
    const sim = world();
    const runner = spawnMonster(sim, 'hollowRunner', 5, 5);
    const soldier = spawnMonster(sim, 'hollowSoldier', 5, 6);
    expect(runner.kit.moveSpeed / soldier.kit.moveSpeed).toBeCloseTo(1.5, 5);
  });

  it('goes for the bearer past a nearer merc', () => {
    const sim = world();
    const bearer = spawnBearer(sim, 50, 20);
    spawnMerc(sim, 'vanguard', 1, 15, 21);
    const runner = spawnMonster(sim, 'hollowRunner', 10, 20);
    runner.aware = true;
    const start = runner.distanceTo(bearer);
    for (let t = 0; t < 3; t += DT) {
      sim.tick(DT);
    }
    expect(runner.distanceTo(bearer)).toBeLessThan(start - 4);
  });

  it('has no skills', () => {
    const sim = world();
    expect(spawnMonster(sim, 'hollowRunner', 5, 5).skills).toHaveLength(0);
  });

  function gap(status: StatusDef | null): number {
    const sim = world();
    const bearer = spawnBearer(sim, 50, 20);
    const runner = spawnMonster(sim, 'hollowRunner', 10, 20);
    runner.aware = true;
    if (status) {
      runner.addStatus(status, bearer);
    }
    const start = runner.distanceTo(bearer);
    for (let t = 0; t < 1; t += DT) {
      sim.tick(DT);
    }
    return start - runner.distanceTo(bearer);
  }

  it('closes less ground slowed, and none rooted', () => {
    const free = gap(null);
    expect(gap(SLOWED)).toBeLessThan(free * 0.8);
    expect(gap(ROOTED)).toBeLessThan(0.1);
  });
});

describe('the Pyre Monk', () => {
  function field(): { sim: Sim; monk: Unit; body: Unit; far: Unit; merc: Unit; fallen: Unit } {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const merc = spawnMerc(sim, 'vanguard', 1, 12, 8);
    const fallen = spawnMerc(sim, 'vanguard', 1, 11, 9);
    kill(fallen);
    const monk = spawnMonster(sim, 'pyreMonk', 10, 10);
    monk.aware = true;
    const body = spawnMonster(sim, 'husk', 13, 10);
    const far = spawnMonster(sim, 'husk', 20, 10);
    kill(body);
    kill(far);
    return { sim, monk, body, far, merc, fallen };
  }

  it('shows a 2 tile circle on the body before it burns', () => {
    const { sim, monk, body, merc } = field();
    expect(untilWarned(sim, monk, [monk, merc], 4)).toBe(true);
    const w = sim.warnings.find((x) => x.source === monk);
    expect(w?.shape).toEqual({ kind: 'circle', r: 2 });
    expect(w?.x).toBeCloseTo(body.x, 3);
    expect(sim.zones).toHaveLength(0);
  });

  it('lights a monster body within 6 tiles as a 2 tile fire for 5 seconds', () => {
    const { sim, monk, body, merc } = field();
    runPinned(sim, 2.2, [monk, merc]);
    const zone = sim.zones.find((z) => z.kind === 'pyreFire');
    expect(zone).toBeDefined();
    expect(zone?.r).toBe(2);
    expect(zone?.x).toBeCloseTo(body.x, 3);
    expect(zone?.life).toBeGreaterThan(3);
    runPinned(sim, 5.5, [monk, merc]);
    expect(sim.zones.find((z) => z === zone)).toBeUndefined();
  });

  it('lights a body only once and not one past 6 tiles', () => {
    const { sim, monk, merc } = field();
    runPinned(sim, 20, [monk, merc]);
    expect(sim.zones.filter((z) => z.kind === 'pyreFire').length).toBeLessThanOrEqual(1);
    const lit = sim.zones.find((z) => z.kind === 'pyreFire');
    expect(lit === undefined || lit.x < 16).toBe(true);
  });

  it('does not burn a merc who steps out during the warning', () => {
    const { sim, monk, merc } = field();
    merc.x = 13;
    merc.z = 10;
    untilWarned(sim, monk, [monk, merc], 4);
    const hp = merc.hp;
    merc.x = 30;
    merc.z = 30;
    runPinned(sim, 8, [monk, merc]);
    expect(merc.hp).toBe(hp);
  });

  it('burns a merc who stays in the fire', () => {
    const { sim, monk, merc } = field();
    merc.x = 13;
    merc.z = 10;
    const hp = merc.hp;
    runPinned(sim, 6, [monk, merc]);
    expect(merc.hp).toBeLessThan(hp);
  });

  it('claims the body at the warning, so two monks never pick the same one', () => {
    const { sim, monk, merc } = field();
    const second = spawnMonster(sim, 'pyreMonk', 10, 12);
    second.aware = true;
    runPinned(sim, 1.2, [monk, second, merc]);
    const mine = sim.warnings.filter((w) => w.source === monk || w.source === second);
    expect(mine.length).toBeGreaterThanOrEqual(1);
    for (let t = 0; t < 12; t += DT) {
      sim.tick(DT);
      monk.x = 10;
      monk.z = 10;
      second.x = 10;
      second.z = 12;
    }
    // Two bodies in reach of the first monk (13) and the far one (20) is past 6 of both
    const spots = sim.zones.filter((z) => z.kind === 'pyreFire').map((z) => z.x);
    expect(new Set(spots).size).toBe(spots.length);
  });

  it('has no body to light once the monster bodies are gone', () => {
    const { sim, monk, body, far, merc } = field();
    sim.units.delete(body);
    sim.units.delete(far);
    runPinned(sim, 10, [monk, merc]);
    expect(sim.warnings.some((w) => w.source === monk)).toBe(false);
    expect(sim.zones).toHaveLength(0);
  });

  it('leaves a fallen merc able to stand up', () => {
    const { sim, monk, merc, fallen } = field();
    runPinned(sim, 15, [monk, merc]);
    expect(sim.zones.every((z) => Math.hypot(z.x - fallen.x, z.z - fallen.z) > 0.1)).toBe(true);
    expect(fallen.revive(0.5)).toBe(true);
  });
});

describe('fire zones', () => {
  it('give a unit at most one pulse a second, however many cover it', () => {
    const sim = world();
    const bearer = spawnBearer(sim, 55, 35);
    const merc = spawnMerc(sim, 'vanguard', 1, 20, 20);
    const owner = spawnMonster(sim, 'kilnBrute', 10, 10);
    const hits: number[] = [];
    sim.on(SimEvents.UnitDamage, DamagePriority.Post, (e) => {
      if (e.target === merc && e.value > 0) {
        hits.push(sim.time);
      }
    });
    lightGround(sim, owner, 'slagFire', 20, 20);
    runPinned(sim, 0.5, [merc, bearer, owner]);
    lightGround(sim, owner, 'pyreFire', 20.5, 20);
    runPinned(sim, 3.5, [merc, bearer, owner]);
    expect(hits.length).toBeGreaterThan(2);
    for (let i = 1; i < hits.length; i++) {
      expect(hits[i] - hits[i - 1]).toBeGreaterThan(0.9);
    }
  });
});

describe('the Gravedigger', () => {
  it('has no skills and attacks', () => {
    const sim = world();
    const digger = spawnMonster(sim, 'gravedigger', 5, 5);
    expect(digger.skills).toHaveLength(0);
    expect(digger.kit.moveSpeed).toBeGreaterThan(0);
  });

  it('does not hit a merc out of its reach', () => {
    const sim = world();
    spawnBearer(sim, 55, 35);
    const digger = spawnMonster(sim, 'gravedigger', 10, 10);
    digger.aware = true;
    const merc = spawnMerc(sim, 'vanguard', 1, 13, 10);
    merc.hp = merc.derived.maxHp;
    const hp = merc.hp;
    runPinned(sim, 3, [digger, merc]);
    expect(merc.hp).toBe(hp);
  });
});

describe('objectives', () => {
  it('a Hunt ends with a beacon and a war banner still standing', () => {
    const stage = generateStage(new RNG(3), 10, {
      kind: 'combat',
      ahead: ['combat'],
      objective: 'hunt',
    });
    const sim = new Sim(1);
    enterStage(sim, stage);
    spawnParty(sim, stage, []);
    const objective = new ObjectiveRun('hunt', stage);
    for (const u of sim.units) {
      if (u.marked) {
        kill(u);
      }
    }
    const at = sim.bearer ?? { x: 10, z: 10 };
    const keeper = spawnMonster(sim, 'beaconKeeper', at.x, at.z);
    const captain = spawnMonster(sim, 'siegeCaptain', at.x, at.z);
    keeper.aware = true;
    captain.aware = true;
    for (let t = 0; t < 2; t += DT) {
      sim.tick(DT);
    }
    const kinds = sim.living(Side.Monster).map((u) => u.kind);
    expect(kinds).toContain('beacon');
    expect(kinds).toContain('warBanner');
    expect(objective.update(sim, DT)).toBe(true);
  });
});

describe('the pairs', () => {
  it('give each phase 2 encounter its own two monsters, no stand-in', () => {
    const cases = [
      ['emberKilns', 'kilnBrute', 'emberHusk'],
      ['signalTowers', 'beaconKeeper', 'hollowRunner'],
      ['plaguePits', 'pyreMonk', 'gravedigger'],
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
