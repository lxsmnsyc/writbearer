import { describe, expect, it } from 'vitest';
import { MINI_BOSSES, spawnMiniBoss } from '../../src/content/minibosses';
import { spawnMonster } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import { setArea, spawnTagged } from '../../src/game/area-spawn';
import Captains, { BROOD_MOST, CALL_EVERY, callFollowers } from '../../src/game/captains';
import { pickByEncounter } from '../../src/game/game/route';
import { ENCOUNTERS, encounterById } from '../../src/gen/encounters';
import { generateStage } from '../../src/gen/stage';
import { fieldedPair } from '../../src/gen/stage/waves';
import { LARGE_SIZE, type RigUnit, sizeOf } from '../../src/render/rig';
import { raise } from '../../src/sim/raise';
import Sim from '../../src/sim/sim';
import type Unit from '../../src/sim/unit';
import { Side } from '../../src/sim/types';

const DT = 0.05;
const ahead = ['combat' as const];

// A field in an area of the Burned Village, whose large monster stands in as a Shieldbearer
function field(): { sim: Sim; large: Unit } {
  const sim = new Sim(1);
  sim.setWorld([{ x0: 0, z0: 0, x1: 60, z1: 60 }]);
  setArea(sim, generateStage(new RNG(3), 1, { kind: 'combat', ahead, encounter: 'burnedVillage' }));
  const large = spawnTagged('placed', () => spawnMonster(sim, 'hollowShieldbearer', 30, 30));
  large.aware = true;
  return { sim, large };
}

describe('a large monster', () => {
  it('is marked large when placed, never when made in the fight', () => {
    const { sim, large } = field();
    expect(large.large).toBe(true);
    expect(spawnMonster(sim, 'hollowShieldbearer', 10, 10).large).toBe(false);
    const small = spawnTagged('placed', () => spawnMonster(sim, 'husk', 12, 12));
    expect(small.large).toBe(false);
  });

  it('calls 2 small monsters every 12 seconds, never more than 6 alive', () => {
    const { sim, large } = field();
    const captains = new Captains();
    let most = 0;
    let calledAt = 0;
    for (let t = 0; t < 120; t += DT) {
      captains.update(sim, DT);
      sim.tick(DT);
      const brood = sim.living(Side.Monster).filter((u) => u !== large);
      most = Math.max(most, brood.length);
      if (calledAt === 0 && brood.length > 0) {
        calledAt = t;
      }
    }
    const pair = fieldedPair('burnedVillage');
    expect(large.calls).toEqual([pair.small, pair.small]);
    expect(most).toBe(BROOD_MOST);
    expect(calledAt).toBeLessThan(CALL_EVERY);
    // Calls give no large flag
    expect(sim.living(Side.Monster).every((u) => u === large || !u.large)).toBe(true);
  });

  it('calls 2 at a time, 12 seconds apart, and none while unaware', () => {
    const { sim, large } = field();
    const captains = new Captains();
    large.aware = false;
    for (let t = 0; t < 30; t += DT) {
      captains.update(sim, DT);
      sim.tick(DT);
    }
    expect(sim.living(Side.Monster)).toHaveLength(1);
    large.aware = true;
    const arrivals: { t: number; n: number }[] = [];
    let seen = 0;
    for (let t = 0; t < 40; t += DT) {
      captains.update(sim, DT);
      sim.tick(DT);
      const n = sim.living(Side.Monster).length - 1;
      if (n > seen) {
        arrivals.push({ t, n: n - seen });
        seen = n;
      }
    }
    expect(arrivals.slice(0, 3).map((a) => a.n)).toEqual([2, 2, 2]);
    for (const [i, a] of arrivals.slice(1, 3).entries()) {
      expect(a.t - arrivals[i].t).toBeCloseTo(CALL_EVERY, 0);
    }
  });

  it('keeps the cap on its timer, but a one-time burst is not capped', () => {
    const { sim, large } = field();
    const burst = ['husk', 'husk', 'husk'];
    for (let i = 0; i < 3; i++) {
      callFollowers(sim, large, burst);
      for (let t = 0; t < 2; t += DT) {
        sim.tick(DT);
      }
    }
    // Nine alive, past the cap of 6, from three uncapped calls
    expect(sim.living(Side.Monster)).toHaveLength(10);
    callFollowers(sim, large, burst, true);
    for (let t = 0; t < 2; t += DT) {
      sim.tick(DT);
    }
    expect(sim.living(Side.Monster)).toHaveLength(10);
  });

  it('is never large when a mini-boss or its escort is made, wave or pack', () => {
    const { sim } = field();
    let made!: ReturnType<typeof spawnMiniBoss>;
    spawnTagged('placed', () => {
      made = spawnMiniBoss(sim, MINI_BOSSES.shieldOath, 20, 20);
      return made.boss;
    });
    const { boss, escort } = made;
    expect(boss.kind).toBe('hollowShieldbearer');
    expect(boss.large).toBe(false);
    expect(escort.some((u) => u.kind === 'hollowShieldbearer')).toBe(true);
    expect(escort.every((u) => !u.large)).toBe(true);
  });

  it('is never large when summoned or raised', () => {
    const { sim, large } = field();
    const body = spawnTagged('placed', () => spawnMonster(sim, 'hollowShieldbearer', 40, 40));
    body.hp = 0;
    body.lastBlow = { value: 1, flags: 0 };
    body.die(null);
    const raised = raise(large, body, {
      make: (s, x, z) => spawnMonster(s, 'hollowShieldbearer', x, z),
    });
    expect(raised?.large).toBe(false);
    const summoned = spawnTagged('made', () => spawnMonster(sim, 'hollowShieldbearer', 8, 8));
    expect(summoned.large).toBe(false);
  });
});

describe('the size a figure is drawn at', () => {
  it('is 1.5 for a large monster, elite or not, and 1.45 for a mini-boss, never stacked', () => {
    const base: RigUnit = {
      kind: 'hollowShieldbearer',
      x: 0,
      z: 0,
      angle: 0,
      walk: 0,
      stride: 0,
      atk: -1,
      shout: -1,
      fall: -1,
      hurt: 0,
      alert: false,
    };
    const plain = sizeOf(base);
    expect(sizeOf({ ...base, elite: true })).toBeCloseTo(plain * 1.25);
    expect(sizeOf({ ...base, large: true })).toBeCloseTo(plain * LARGE_SIZE);
    expect(sizeOf({ ...base, large: true, elite: true })).toBeCloseTo(plain * LARGE_SIZE);
    expect(sizeOf({ ...base, named: true })).toBeCloseTo(plain * 1.45);
    expect(sizeOf({ ...base, named: true, large: true, elite: true })).toBeCloseTo(plain * 1.45);
  });
});

describe('the waves and mobs of a pair', () => {
  it('make a Horde of swarms, every second one led by the large monster', () => {
    const pair = fieldedPair('burnedVillage');
    for (let seed = 1; seed <= 6; seed++) {
      const stage = generateStage(new RNG(seed), 1, {
        kind: 'combat',
        ahead,
        objective: 'horde',
        encounter: 'burnedVillage',
      });
      for (const [i, wave] of (stage.waves ?? []).entries()) {
        const led = i % 2 === 1;
        expect(wave.kinds[0]).toBe(led ? pair.large : pair.small);
        expect(wave.kinds.filter((k) => k === pair.large)).toHaveLength(led ? 1 : 0);
        expect(wave.kinds.every((k) => k === pair.large || k === pair.small)).toBe(true);
      }
    }
  });

  it('make Hunt mobs of small monsters only, 25% more when Crowded', () => {
    const pair = fieldedPair('burnedVillage');
    const plan = { kind: 'combat' as const, ahead, objective: 'hunt' as const };
    for (let seed = 1; seed <= 6; seed++) {
      const stage = generateStage(new RNG(seed), 1, {
        ...plan,
        encounter: 'burnedVillage',
        effects: ['crowded'],
      });
      const plain = generateStage(new RNG(seed), 1, { ...plan, encounter: 'burnedVillage' });
      expect(stage.mobs?.length).toBeGreaterThan(0);
      for (const mob of stage.mobs ?? []) {
        expect(mob.kinds.every((k) => k === pair.small)).toBe(true);
      }
      const size = (s: typeof stage): number =>
        (s.mobs ?? []).reduce((n, m) => n + m.kinds.length, 0);
      expect(size(stage) / size(plain)).toBeGreaterThan(1.15);
      expect(size(stage) / size(plain)).toBeLessThan(1.35);
    }
  });
});

describe('mini-bosses and Elite areas', () => {
  it('stand in no Elite area, whose farthest boss spot holds an elite large monster', () => {
    const pair = fieldedPair('cliffTerraces');
    for (let seed = 1; seed <= 40; seed++) {
      for (const objective of ['hunt', 'escort', 'vault', 'collapse'] as const) {
        const stage = generateStage(new RNG(seed), 5, {
          kind: 'elite',
          ahead,
          objective,
          encounter: 'cliffTerraces',
        });
        expect(stage.packs.some((p) => p.mini)).toBe(false);
        const last = stage.packs.at(-1);
        expect(last?.kinds[0]).toBe(pair.large);
        expect(last?.elite).toBe(0);
        if (objective === 'hunt') {
          expect(last?.marked).toBe(0);
        }
      }
    }
  });

  it('end an Elite Horde on a wave led by an elite large monster', () => {
    const pair = fieldedPair('burnedVillage');
    for (let seed = 1; seed <= 12; seed++) {
      const stage = generateStage(new RNG(seed), 5, {
        kind: 'elite',
        ahead,
        objective: 'horde',
        encounter: 'burnedVillage',
      });
      const last = stage.waves?.at(-1);
      expect(last?.kinds[0]).toBe(pair.large);
      expect(last?.elite).toBe(0);
    }
  });

  it('give an Elite Vault’s key to the elite large monster', () => {
    const pair = fieldedPair('cliffTerraces');
    for (let seed = 1; seed <= 40; seed++) {
      const stage = generateStage(new RNG(seed), 5, {
        kind: 'elite',
        ahead,
        objective: 'vault',
        encounter: 'cliffTerraces',
      });
      const keyed = stage.packs.filter((p) => p.key !== undefined);
      expect(keyed).toHaveLength(1);
      expect(keyed[0].kinds[0]).toBe(pair.large);
      expect(keyed[0].elite).toBe(0);
      expect(keyed[0]).toBe(stage.packs.at(-1));
    }
  });

  it('meet a mini-boss at most once a run', () => {
    const met = new Set<keyof typeof MINI_BOSSES>();
    const picked: string[] = [];
    for (let seed = 1; seed <= 200; seed++) {
      const id = pickByEncounter(
        met,
        { kind: 'combat', ahead, encounter: 'cliffTerraces' },
        new RNG(seed),
      );
      if (id) {
        picked.push(id);
      }
    }
    expect(picked.length).toBeGreaterThan(0);
    expect(new Set(picked).size).toBe(picked.length);
  });

  it('appear only in their base monster’s encounter', () => {
    const met = new Set<keyof typeof MINI_BOSSES>();
    let seen = 0;
    for (const phase of ENCOUNTERS) {
      for (const def of phase) {
        const bases = [def.large, def.small, def.standIn.large, def.standIn.small];
        for (let seed = 1; seed <= 60; seed++) {
          met.clear();
          const id = pickByEncounter(
            met,
            { kind: 'combat', ahead, encounter: def.id },
            new RNG(seed),
          );
          if (id) {
            seen++;
            expect(bases).toContain(MINI_BOSSES[id].kind);
          }
          const elite = pickByEncounter(
            met,
            { kind: 'elite', ahead, encounter: def.id },
            new RNG(seed),
          );
          expect(elite).toBeUndefined();
        }
      }
    }
    expect(seen).toBeGreaterThan(0);
    expect(encounterById('cliffTerraces').large).toBe('hollowShieldbearer');
  });
});
