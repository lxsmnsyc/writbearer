import { describe, expect, it } from 'vitest';
import { BOSSES, POOLS, resolveBoss } from '../../src/content/bosses/index';
import RNG from '../../src/core/rng';
import { RunStreams } from '../../src/core/seed';
import { aheadOf, goTo, here, inTombPhase, rollMap } from '../../src/game/game/route';
import type GameState from '../../src/game/game/state';
import { bossGives } from '../../src/game/offers';
import { generateLayerMap } from '../../src/gen/graph';
import {
  AREAS_PER_LAYER,
  PHASES,
  TOMB_PHASE,
  columnOf,
  endlessScale,
  itemLevel,
  phaseOf,
  repeatOf,
  typicalLevel,
} from '../../src/gen/layers';

const SEEDS = Array.from({ length: 50 }, (_, i) => `phases-${i}`);

// Just what rollMap, goTo, here and aheadOf read and change
function stand(seed: string, stageIndex: number, endless = false): GameState {
  const g = {
    streams: new RunStreams(seed),
    stageIndex,
    endless,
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
  it('names four phases of 8 areas, the last ending at the tomb', () => {
    expect(PHASES).toHaveLength(4);
    expect(PHASES.map((p) => p.ground)).toEqual(['earth', 'rock', 'flagstone', 'flagstone']);
    expect(PHASES.map((p) => p.affixes)).toEqual([1, 2, 2, 3]);
    expect(PHASES[0].name).toBe('The outskirts and the approach');
    expect(TOMB_PHASE).toBe(3);
    expect(AREAS_PER_LAYER).toBe(8);
  });

  it('reads phase and column across a whole run', () => {
    for (let index = 0; index < AREAS_PER_LAYER * 5; index++) {
      expect(phaseOf(index)).toBe(Math.floor(index / 8));
      expect(columnOf(index)).toBe((index % 8) + 1);
    }
    expect(phaseOf(31)).toBe(3);
    expect(columnOf(31)).toBe(8);
    expect(phaseOf(32)).toBe(4);
    expect(columnOf(32)).toBe(1);
  });

  it('repeats phases 1 to 4 in order in endless', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7, 8].map(repeatOf)).toEqual([0, 1, 2, 3, 0, 1, 2, 3, 0]);
  });

  it('keeps item level as today: 2 plus the index', () => {
    for (let index = 0; index < 40; index++) {
      expect(itemLevel(index)).toBe(2 + index);
    }
  });

  it('gives a typical level of 10, 16 and 22 at the bosses and 28 at the tomb', () => {
    expect(typicalLevel(7)).toBe(10);
    expect(typicalLevel(15)).toBe(16);
    expect(typicalLevel(23)).toBe(22);
    expect(typicalLevel(31)).toBe(28);
    // The first area of each phase, and phase 4's Waystation and first fight
    expect(typicalLevel(0)).toBe(5);
    expect(typicalLevel(8)).toBe(11);
    expect(typicalLevel(24)).toBe(23);
    expect(typicalLevel(25)).toBe(23);
    expect(typicalLevel(26)).toBe(24);
    expect(typicalLevel(30)).toBe(28);
  });

  it('scales endless phases from phase 5 by the level they repeat', () => {
    for (let phase = 0; phase < 4; phase++) {
      expect(endlessScale(phase)).toBe(1);
    }
    const want = [2.26, 1.96, 1.77, 1.65, 3.53, 2.92];
    for (const [k, scale] of want.entries()) {
      expect(endlessScale(4 + k)).toBeCloseTo(scale, 2);
    }
  });
});

describe('a story run in phases', () => {
  it('ends phases 1 to 3 on a boss of their own pool', () => {
    for (const seed of SEEDS) {
      for (const phase of [0, 1, 2]) {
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

  it('ends phase 4 on a Camp with the stair down: no boss, 5 columns of areas, then the tomb', () => {
    for (const seed of SEEDS) {
      const g = stand(seed, TOMB_PHASE * AREAS_PER_LAYER);
      rollMap(g);
      expect(inTombPhase(g)).toBe(true);
      const { columns } = g.map;
      // 5 fight columns and the Camp: the Waystation and the tomb are the other two
      expect(columns).toHaveLength(AREAS_PER_LAYER - 2);
      expect(columns.flat().some((n) => n.kind === 'boss' || n.boss !== undefined)).toBe(false);
      expect(columns.at(-1)!.map((n) => n.kind)).toEqual(['camp']);
      expect(columns.at(-2)!.some((n) => n.kind === 'camp')).toBe(false);
      // No town stands in the last phase
      expect(columns.flat().some((n) => n.kind === 'town')).toBe(false);
    }
  });

  it('walks phase 4 from the Waystation as column 1 to the tomb as column 8', () => {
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
      expect(columns).toEqual([2, 3, 4, 5, 6, 7]);
      expect(here(g)!.kind).toBe('camp');
      expect(aheadOf(g, here(g))).toEqual(['down']);
      // Below the Camp is the tomb, the last area of the phase
      expect(g.stageIndex + 1).toBe(AREAS_PER_LAYER * 4 - 1);
    }
  });

  it('gives a legendary for the bosses of phases 1 to 3, none for the tomb, 4 a run with the start', () => {
    const boss = [0, 1, 2, 3].map((phase) =>
      bossGives(phase * AREAS_PER_LAYER + AREAS_PER_LAYER - 1),
    );
    expect(boss).toEqual([true, true, true, false]);
    // The start gives one more
    expect(1 + boss.filter(Boolean).length).toBe(4);
  });

  it('keeps endless phases shaped as before: a boss from all 12 at column 8', () => {
    for (const phase of [3, 7]) {
      const g = stand('endless', phase * AREAS_PER_LAYER, true);
      rollMap(g);
      expect(inTombPhase(g)).toBe(false);
      expect(g.map.columns).toHaveLength(AREAS_PER_LAYER);
      expect(g.map.columns.at(-1)![0].kind).toBe('boss');
    }
  });
});

describe('layer maps of phases 1 to 3', () => {
  // Hashes of the maps the game made before the phases, for 3 phases of 3 seeds
  const BEFORE: Record<string, number> = {
    '1:0': 4293195814,
    '1:1': 54326347,
    '1:2': 1251721988,
    '2:0': 93259125,
    '2:1': 1171684859,
    '2:2': 3941136948,
    '3:0': 1049556757,
    '3:1': 2186702658,
    '3:2': 2072599012,
  };

  it('are unchanged for a fixed seed', () => {
    for (const [key, hash] of Object.entries(BEFORE)) {
      const [seed, depth] = key.split(':').map(Number);
      const map = generateLayerMap(new RNG(seed), depth === 0 ? 1 : 2, depth < 2, depth);
      expect(hashOf(JSON.stringify(map)), key).toBe(hash);
    }
  });
});
