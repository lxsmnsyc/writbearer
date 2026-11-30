import { describe, expect, it } from 'vitest';
import { columnOf, report, runSet, simulateRun } from '../support/run-sim';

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
});
