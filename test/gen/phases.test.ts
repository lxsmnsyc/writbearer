import { describe, expect, it } from 'vitest';
import { BOSSES, POOLS, resolveBoss } from '../../src/content/bosses/index';
import RNG from '../../src/core/rng';
import { RunStreams } from '../../src/core/seed';
import { aheadOf, goTo, here, inTombPhase, rollMap } from '../../src/game/game/route';
import type GameState from '../../src/game/game/state';
import { bossGives } from '../../src/game/offers';
import { SAVE_VERSION, isSave } from '../../src/game/save';
import { generateLayerMap } from '../../src/gen/graph';
import {
  AREAS_PER_LAYER,
  PHASES,
  TOMB_PHASE,
  columnOf,
  itemLevel,
  phaseOf,
  typicalLevel,
} from '../../src/gen/layers';

const SEEDS = Array.from({ length: 50 }, (_, i) => `phases-${i}`);

// Just what rollMap, goTo, here and aheadOf read and change
function stand(seed: string, stageIndex: number): GameState {
  const g = {
    streams: new RunStreams(seed),
    stageIndex,
    node: null,
    path: [],
  };
  return g as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
}

// A hash of a map, to tell whether it moved
function hashOf(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

describe('phase helpers', () => {
  it('names three phases of 5 areas, the last ending at the tomb', () => {
    expect(PHASES).toHaveLength(3);
    expect(PHASES.map((p) => p.ground)).toEqual(['earth', 'rock', 'flagstone']);
    expect(PHASES[0].name).toBe('The outskirts and the approach');
    expect(TOMB_PHASE).toBe(2);
    expect(AREAS_PER_LAYER).toBe(5);
  });

  it('reads phase and column across a whole run of 15 areas', () => {
    for (let index = 0; index < AREAS_PER_LAYER * 3; index++) {
      expect(phaseOf(index)).toBe(Math.floor(index / 5));
      expect(columnOf(index)).toBe((index % 5) + 1);
    }
    expect(phaseOf(14)).toBe(2);
    expect(columnOf(14)).toBe(5);
    expect(phaseOf(15)).toBe(3);
    expect(columnOf(15)).toBe(1);
  });

  it('keeps item level as today: 2 plus the index', () => {
    for (let index = 0; index < 40; index++) {
      expect(itemLevel(index)).toBe(2 + index);
    }
  });

  it('gives a typical level of 9, 19 and 29 at the phase 1 boss, the phase 2 boss and the tomb', () => {
    expect(typicalLevel(4)).toBe(9);
    expect(typicalLevel(9)).toBe(19);
    expect(typicalLevel(14)).toBe(29);
    // The first area of each phase: 2 levels a column and a boss
    expect(typicalLevel(0)).toBe(1);
    expect(typicalLevel(5)).toBe(11);
    expect(typicalLevel(10)).toBe(21);
  });
});

describe('a story run in phases', () => {
  it('ends phases 1 and 2 on a boss of their own pool', () => {
    for (const seed of SEEDS) {
      for (const phase of [0, 1]) {
        const g = stand(seed, phase * AREAS_PER_LAYER);
        rollMap(g);
        expect(g.map.columns).toHaveLength(AREAS_PER_LAYER);
        const last = g.map.columns.at(-1)!;
        expect(last.map((n) => n.kind)).toEqual(['boss']);
        expect(POOLS[phase].map((id) => resolveBoss(id))).toContain(last[0].boss);
        expect(BOSSES.has(last[0].boss!)).toBe(true);
        expect(inTombPhase(g)).toBe(false);
      }
    }
  });

  it('ends phase 3 on 4 fight columns that lead down to the tomb, with no boss', () => {
    for (const seed of SEEDS) {
      const g = stand(seed, TOMB_PHASE * AREAS_PER_LAYER);
      rollMap(g);
      expect(inTombPhase(g)).toBe(true);
      const { columns } = g.map;
      // 4 fight columns: the tomb is the fifth area of the phase, not a map node
      expect(columns).toHaveLength(AREAS_PER_LAYER - 1);
      expect(columns.flat().some((n) => n.kind === 'boss' || n.boss !== undefined)).toBe(false);
      for (const node of columns.at(-1)!) {
        expect(['combat', 'elite']).toContain(node.kind);
        expect(node.next).toEqual([]);
      }
      // No town leads on from the last phase's areas
      expect(columns.flat().some((n) => n.event === 'town')).toBe(false);
    }
  });

  it('walks phase 3 from the Waystation to the tomb at index 14', () => {
    for (const seed of SEEDS) {
      const g = stand(seed, TOMB_PHASE * AREAS_PER_LAYER);
      rollMap(g);
      expect(columnOf(g.stageIndex)).toBe(1);
      // A walk along the first road each time
      let row = 0;
      const columns: number[] = [];
      for (let c = 0; c < g.map.columns.length; c++) {
        goTo(g, c, row);
        columns.push(columnOf(g.stageIndex));
        row = here(g)!.next[0] ?? 0;
      }
      expect(columns).toEqual([1, 2, 3, 4]);
      // The last area leads on to the Camp, and the Camp to the stair down
      expect(aheadOf(g, here(g))).toEqual(['camp']);
      g.node = { ...g.node!, inEvent: true };
      expect(aheadOf(g, here(g))).toEqual(['down']);
      // Below the last fight is the tomb, the last area of the run
      expect(g.stageIndex + 1).toBe(AREAS_PER_LAYER * PHASES.length - 1);
    }
  });

  it('gives a legendary for the bosses of phases 1 and 2, none for the tomb, 3 a run with the start', () => {
    const boss = [0, 1, 2].map((phase) => bossGives(phase * AREAS_PER_LAYER + AREAS_PER_LAYER - 1));
    expect(boss).toEqual([true, true, false]);
    // The start gives one more
    expect(1 + boss.filter(Boolean).length).toBe(3);
  });
});

describe('layer maps of the three phases', () => {
  it('are the same for a fixed seed, and differ between seeds', () => {
    const hashes = new Set<number>();
    for (const seed of [1, 2, 3]) {
      for (const depth of [0, 1, 2]) {
        const make = (): string =>
          JSON.stringify(generateLayerMap(new RNG(seed), depth === 0 ? 1 : 2, depth, depth === 2));
        expect(hashOf(make())).toBe(hashOf(make()));
        hashes.add(hashOf(make()));
      }
    }
    expect(hashes.size).toBe(9);
  });
});

describe('a save from before the three phases', () => {
  it('is rejected, since its stage index counts 8 areas a phase', () => {
    expect(isSave({ version: 3, stageIndex: 20 })).toBe(false);
    expect(isSave({ version: SAVE_VERSION })).toBe(true);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(7);
  });
});
