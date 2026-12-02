import { describe, expect, it } from 'vitest';
import {
  BOSSES,
  BOSS_ROLL,
  POOLS,
  resolveBoss,
  rollBoss,
  spawnBoss,
} from '../../src/content/bosses/index';
import { RunStreams, Stream } from '../../src/core/seed';
import Sim from '../../src/sim/sim';

const roll = (seed: string, depth: number): string =>
  rollBoss(new RunStreams(seed).area(1, Stream.Map, BOSS_ROLL + depth), depth);

describe('boss pools', () => {
  it('fixes five bosses for each of phases 1 and 2, none repeated', () => {
    expect(POOLS.map((p) => p.length)).toEqual([5, 5]);
    expect(new Set(POOLS.flat()).size).toBe(10);
  });

  it('moves the Drowned Choir to phase 1 and the Usurper to phase 2', () => {
    expect(POOLS[0]).toContain('drownedChoir');
    expect(POOLS[1]).toContain('usurper');
  });

  it('parks the Hollowed Saint and the Faceless Regent in no pool', () => {
    expect(POOLS.flat()).not.toContain('hollowedSaint');
    expect(POOLS.flat()).not.toContain('facelessRegent');
  });

  it('holds a built boss in each pool, which unbuilt ones resolve to', () => {
    for (const pool of POOLS) {
      const built = pool.filter((id) => BOSSES.has(id));
      expect(built.length).toBeGreaterThan(0);
      expect(BOSSES.get(built[0])?.template).toBeDefined();
      for (const id of pool) {
        expect(resolveBoss(id)).toBe(BOSSES.has(id) ? id : built[0]);
      }
    }
  });

  it('rolls the same boss for the same seed', () => {
    for (let depth = 0; depth < 2; depth++) {
      expect(roll('seed-a', depth)).toBe(roll('seed-a', depth));
    }
  });

  it('moves no saved stream', () => {
    const streams = new RunStreams('seed-b');
    streams.get(1, Stream.Map).int(0, 9);
    const before = streams.save();
    rollBoss(streams.area(1, Stream.Map, BOSS_ROLL), 0);
    expect(streams.save()).toEqual(before);
  });

  it('rolls only built bosses of the layer', () => {
    for (let depth = 0; depth < 2; depth++) {
      for (let i = 0; i < 40; i++) {
        const id = roll(`seed-${i}`, depth);
        expect(BOSSES.has(id)).toBe(true);
        expect(POOLS[depth].map((p) => resolveBoss(p))).toContain(id);
      }
    }
  });

  it('resolves an unbuilt id to the first built one of its pool', () => {
    const built = new Set(['broodMother', 'lanternEater', 'gatekeeper']);
    expect(resolveBoss('drownedReeve', built)).toBe('broodMother');
    expect(resolveBoss('lanternEater', built)).toBe('lanternEater');
    expect(resolveBoss('bridgeWarden', built)).toBe('gatekeeper');
  });

  it('reaches all of a pool over many seeds once they are built', () => {
    const built = new Set(POOLS.flat());
    const seen = new Set<string>();
    for (let i = 0; i < 80; i++) {
      const streams = new RunStreams(`pool-${i}`);
      const rng = streams.area(1, Stream.Map, BOSS_ROLL + 1);
      seen.add(resolveBoss(rng.pick(POOLS[1]), built));
    }
    expect(seen.size).toBe(5);
  });

  it('spawns the layer boss with no id, and a named one by id', () => {
    const sim = new Sim(1);
    expect(spawnBoss(sim, 1, 5, 5).kind).toBe('gatekeeper');
    expect(spawnBoss(sim, 1, 5, 5, 'abbess').kind).toBe('abbess');
    expect(spawnBoss(sim, 0, 5, 5, 'drownedReeve').kind).toBe('broodMother');
    expect(spawnBoss(sim, 0, 5, 5, 'drownedChoir').kind).toBe('broodMother');
    expect(spawnBoss(sim, 1, 5, 5, 'usurper').kind).toBe('gatekeeper');
  });
});
