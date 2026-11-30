import { describe, expect, it } from 'vitest';
import { spawnMerc } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import { legendariesOf } from '../../src/sim/builds';
import Sim from '../../src/sim/sim';
import { gainXp } from '../../src/sim/progress';
import {
  bossLevelOf,
  columnOf,
  creditorLevelOf,
  gainXpOn,
  levelAt,
  pickUpgrades,
  report,
  runSet,
  simulateRun,
  threatScale,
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
    expect(row.bossLevel).toBe(10);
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
      seed: 'S1',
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

  it('gives each phase a boss one level above its last column', () => {
    expect([0, 1, 2].map((p) => bossLevelOf(p))).toEqual([10, 18, 26]);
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

  it('puts the Creditor 2 above the tomb, level 36 after 4 phases', () => {
    expect(creditorLevelOf(4)).toBe(36);
    expect(creditorLevelOf(3)).toBe(28);
    expect(creditorLevelOf(4, { growth: 0.5 })).toBe(20);
    expect(creditorLevelOf(3, { creditorLevel: 36 })).toBe(36);
    expect(levelAt(7)).toBe(9);
    expect(levelAt(8, 0.75)).toBe(8);
    expect(bossLevelOf(0, 0.5)).toBe(7);
  });

  it('holds an area to a share of the budget growth through the director scale', () => {
    expect(threatScale(8)).toBe(1);
    expect(threatScale(0, 0)).toBe(1);
    // Today's budget is 24 + 6 per index: 72 at index 8
    expect(threatScale(8, 0)).toBeCloseTo(24 / 72);
    expect(threatScale(8, 0.5)).toBeCloseTo(48 / 72);
  });

  it('levels on the game curve by default, faster on a flatter one', () => {
    const sim = new Sim(1);
    const a = spawnMerc(sim, 'vanguard', 5, 0, 0);
    const b = spawnMerc(sim, 'vanguard', 5, 0, 0);
    const c = spawnMerc(sim, 'vanguard', 5, 0, 0);
    gainXp(a, 2000);
    gainXpOn(b, 2000);
    gainXpOn(c, 2000, 1.3);
    expect(b.level).toBe(a.level);
    expect(b.xp).toBe(a.xp);
    expect(c.level).toBeGreaterThan(a.level);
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
    expect(run.phases[0].bossLevel).toBe(12);
    // Seed S3 with this party reaches the tomb, so playFinal runs.
    expect(run.phases[0].reachedBoss).toBe(true);
    expect(run.final).not.toBeNull();
    expect(run.final!.creditorLevel).toBe(12);
    expect(run.won).toBe(run.final!.beat);
    const a = report([run], 1, 8, options.levers);
    const b = report([simulateRun(options)], 1, 8, options.levers);
    expect(b).toEqual(a);
    expect(a.final).not.toBeNull();
    expect(a.runAreas).toBe(8);
  }, 60000);
});
