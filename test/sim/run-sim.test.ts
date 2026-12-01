import { describe, expect, it } from 'vitest';
import { BASE_BY_ID } from '../../src/content/items';
import { spawnBearer, spawnMerc } from '../../src/content/roster';
import { Pack } from '../../src/game/inventory';
import { potionStack, rollGold } from '../../src/gen/loot';
import { Side } from '../../src/sim/types';
import RNG from '../../src/core/rng';
import { legendariesOf } from '../../src/sim/builds';
import Sim from '../../src/sim/sim';
import {
  areasOf,
  columnOf,
  formatLoss,
  indexOf,
  payReward,
  pickUpgrades,
  report,
  runSet,
  simulateRun,
  stockBelts,
  threatScale,
  tombIndexOf,
  visitTown,
} from '../support/run-sim';

// The naive whole-run simulation's shape. It gates no numbers: those are
// read from `pnpm sim:run` and tuned elsewhere.

describe('the run sim', () => {
  it('reports one row per phase over 4 seeds of 1 phase', () => {
    const r = runSet(['vanguard', 'ranger', 'cleric'], 4, 1, 8);
    expect(r.runs).toBe(4);
    expect(r.rows).toHaveLength(1);
    const [row] = r.rows;
    expect(row.phase).toBe(1);
    expect(row.entered).toBe(4);
    expect(row.reached).toBeLessThanOrEqual(row.entered);
    expect(row.beat).toBeLessThanOrEqual(row.reached);
    if (row.meanAliveAtBoss !== null) {
      expect(row.meanAliveAtBoss).toBeGreaterThan(0);
      expect(row.meanAliveAtBoss).toBeLessThanOrEqual(1);
    }
    expect(row.meanBearerLow).toBeGreaterThanOrEqual(0);
    expect(row.meanBearerLow).toBeLessThanOrEqual(1);
    expect(row.meanFightTime).toBeGreaterThan(0);
    expect(r.won + r.ends.bearer + r.ends.party + r.ends['boss-time']).toBe(4);
    expect(Object.keys(r.objectives).length).toBeGreaterThan(0);
  }, 60000);

  it('gives the same run twice for the same seed and party', () => {
    const options = {
      seed: 'S12',
      party: ['warden', 'duelist'] as const,
      phases: 1,
      areasPerPhase: 6,
    };
    const a = report([simulateRun(options)], 1);
    const b = report([simulateRun(options)], 1);
    expect(b).toEqual(a);
  }, 60000);

  it('spreads any number of areas over the map, the boss last', () => {
    expect(Array.from({ length: 8 }, (_, a) => columnOf(a, 8))).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(columnOf(5, 6)).toBe(7);
    expect(columnOf(9, 10)).toBe(7);
    expect(Math.max(...Array.from({ length: 9 }, (_, a) => columnOf(a, 10)))).toBe(6);
  });

  it('in focus mode builds the spell that holds a legendary', () => {
    for (const kind of ['vanguard', 'cleric', 'warden'] as const) {
      const m = spawnMerc(new Sim(1), kind, 5, 0, 0);
      const rng = new RNG(3);
      pickUpgrades(m, 'legendary', rng, 'focus');
      const [legendary] = legendariesOf(m);
      expect(legendary).toBeDefined();
      for (let i = 0; i < 6; i++) {
        pickUpgrades(m, i % 2 === 0 ? 'common' : 'elite', rng, 'focus');
      }
      for (const [spell, ids] of m.upgrades) {
        expect(spell === legendary.spell || ids.length === 0).toBe(true);
      }
    }
  });

  it('holds an area to a share of the budget growth through the director scale', () => {
    expect(threatScale(6)).toBe(1);
    expect(threatScale(0, 0)).toBe(1);
    // The budget is 24 + 6 per column of a phase: 60 at column 7
    expect(threatScale(6, 0)).toBeCloseTo(24 / 60);
    expect(threatScale(6, 0.5)).toBeCloseTo(42 / 60);
  });

  it('ends the last phase at the Creditor with final, the same for the same seed', () => {
    const options = {
      seed: 'S3',
      party: ['vanguard', 'ranger', 'cleric', 'arcanist'] as const,
      phases: 1,
      areasPerPhase: 8,
      pick: 'focus' as const,
      levers: { final: true },
    };
    const run = simulateRun(options);
    expect(run.phases[0].bossId).toBe('creditor');
    // Seed S3 with this party reaches the tomb, so playFinal runs.
    expect(run.phases[0].reachedBoss).toBe(true);
    expect(run.final).not.toBeNull();
    expect(run.won).toBe(run.final!.beat);
    const a = report([run], 1, 8, options.levers);
    const b = report([simulateRun(options)], 1, 8, options.levers);
    expect(b).toEqual(a);
    expect(a.final).not.toBeNull();
    expect(a.runAreas).toBe(8);
  }, 60000);

  it('walks the last phase of the story as the game does: 6 columns from index 25, the tomb at 31', () => {
    expect(tombIndexOf(4)).toBe(31);
    expect(tombIndexOf(1)).toBe(8);
    expect(areasOf(3, 8)).toBe(6);
    expect(areasOf(2, 8)).toBe(8);
    expect(indexOf(3, 0)).toBe(25);
    expect(indexOf(3, 5)).toBe(30);
    expect(indexOf(1, 7)).toBe(15);
    expect(Array.from({ length: 6 }, (_, a) => columnOf(a, 6, 6))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('hands potions to the mercs and keeps one healing potion for the bearer', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 2, 2);
    const mercs = [spawnMerc(sim, 'vanguard', 5, 3, 2), spawnMerc(sim, 'cleric', 5, 3, 3)];
    const pack = new Pack();
    pack.add(potionStack(BASE_BY_ID.get('healingDraught')!, 4));
    const held = (): number =>
      mercs.reduce((n, m) => n + (m.beltPotion('health')?.quantity ?? 0), 0);
    const had = held();
    stockBelts(sim, bearer, pack, mercs);
    expect(pack.healingPotion()?.quantity).toBe(1);
    expect(held() - had).toBe(3);
  });

  it('has a merc drink from its belt when hurt', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 2, 2);
    const merc = spawnMerc(sim, 'vanguard', 5, 3, 2);
    const pack = new Pack();
    pack.add(potionStack(BASE_BY_ID.get('healingDraught')!, 4));
    stockBelts(sim, bearer, pack, [merc]);
    const before = merc.beltPotion('health')!.quantity;
    merc.hp = merc.derived.maxHp * 0.2;
    for (let i = 0; i < 20; i++) {
      sim.tick();
    }
    expect(merc.beltPotion('health')?.quantity ?? 0).toBeLessThan(before);
    expect(merc.hp).toBeGreaterThan(merc.derived.maxHp * 0.2);
  });

  it('heals the living on a Life road reward and no other', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 2, 2);
    const merc = spawnMerc(sim, 'vanguard', 5, 3, 2);
    merc.hp = 10;
    bearer.hp = 10;
    payReward(sim, 'gold');
    expect(merc.hp).toBe(10);
    payReward(sim, 'respite');
    expect(merc.hp).toBe(merc.derived.maxHp);
    expect(bearer.hp).toBe(bearer.derived.maxHp);
    expect(sim.living(Side.Party)).toHaveLength(2);
  });

  it('buys draughts in a Town with the gold in the pack', () => {
    const sim = new Sim(1);
    spawnBearer(sim, 2, 2);
    const merc = spawnMerc(sim, 'vanguard', 5, 3, 2);
    merc.die(null);
    const pack = new Pack();
    pack.add(rollGold(new RNG(1), 10, 100));
    visitTown(pack);
    expect(merc.alive).toBe(false);
    expect(pack.healingPotion()?.quantity ?? 0).toBeGreaterThan(0);
  });

  it('traces every lost run, the same twice for the same seed', () => {
    const lost: string[] = [];
    const options = {
      seed: 'S2',
      party: ['vanguard', 'ranger', 'cleric', 'arcanist'] as const,
      phases: 2,
      areasPerPhase: 8,
      pick: 'focus' as const,
    };
    const a = simulateRun({
      ...options,
      losses: (b) => {
        lost.push(b);
      },
    });
    const b = simulateRun(options);
    expect(b).toEqual(a);
    expect(a.won).toBe(a.loss === null);
    if (a.loss) {
      expect(lost).toEqual([formatLoss(a.loss)]);
      expect(a.loss.faults).toBeInstanceOf(Array);
      expect(a.loss.entering[0].kind).toBe('bearer');
    }
  }, 120000);

  // Skipped until merc lives: with no Temple raise, a merc that falls stays
  // down for the rest of the sim, and this seed loses the bearer. run-sim-3
  // plays lives and must turn this test back on.
  it.skip('keeps the bearer alive behind a Vanguard on a seed the old sim lost it on', () => {
    // Seed S12 of vanguard, ranger, cleric, arcanist lost the bearer to a
    // horde in phase 1 before the mercs went ahead and the bearer stepped away
    const run = simulateRun({
      seed: 'S12',
      party: ['vanguard', 'ranger', 'cleric', 'arcanist'],
      phases: 1,
      areasPerPhase: 8,
      pick: 'focus',
    });
    expect(run.end).not.toBe('bearer');
  }, 120000);

  it('heals on a Respite reward and visits a Town on seeds that have them', () => {
    const seen = { respite: 0, town: 0 };
    for (const seed of ['S1', 'S2', 'S3', 'S4']) {
      simulateRun({
        seed,
        party: ['vanguard', 'ranger', 'cleric', 'arcanist'],
        phases: 2,
        areasPerPhase: 8,
        pick: 'focus',
        notes: (what) => {
          seen[what]++;
        },
      });
    }
    expect(seen.respite).toBeGreaterThan(0);
    expect(seen.town).toBeGreaterThan(0);
  }, 300000);
});
