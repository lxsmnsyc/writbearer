import { describe, expect, it } from 'vitest';
import RNG from '../../src/core/rng';
import { RunStreams } from '../../src/core/seed';
import { aheadOf, eventAhead, fightsAhead, sidesAhead } from '../../src/game/game/route';
import type GameState from '../../src/game/game/state';
import { SAVE_VERSION, isSave } from '../../src/game/save';
import { type EventKind, type LayerMap, type MapNode, generateLayerMap } from '../../src/gen/graph';
import { MAP_ROLLS } from '../../src/gen/map-rolls';
import { EVENT_CHANCE, EVENT_SOURCE_COLUMNS } from '../../src/gen/map-rolls/events';
import { LABYRINTH_COLUMNS } from '../../src/gen/map-rolls/labyrinth';

const SEEDS = Array.from({ length: 1000 }, (_, i) => i + 1);
const PHASES = [0, 1, 2];
// The share of areas leading into an Event may stray this far from its chance
const TOLERANCE = 0.02;

// A phase's map as the game rolls it
function rolled(seed: number, phase: number, rating = 1): LayerMap {
  const rng = new RNG(seed);
  const map = generateLayerMap(rng, phase === 0 ? 1 : 2, phase, phase === 2);
  for (const roll of MAP_ROLLS) {
    roll(rng, map, { phase, rating });
  }
  return map;
}

// Just what the route reads
function stand(
  seed: string,
  map: LayerMap,
  column: number,
  row: number,
  inEvent = false,
): GameState {
  const g = {
    streams: new RunStreams(seed),
    stageIndex: 0,
    map,
    node: { column, row, ...(inEvent ? { inEvent } : {}) },
    path: [{ column, row }],
  };
  return g as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
}

interface Area {
  c: number;
  r: number;
  node: MapNode;
}

// Every area of a map, with its column and row
function areasOf(map: LayerMap): Area[] {
  const out: Area[] = [];
  for (const [c, column] of map.columns.entries()) {
    for (const [r, node] of column.entries()) {
      out.push({ c, r, node });
    }
  }
  return out;
}

// The rolled maps of some seeds, in each phase
function mapsOf(
  seeds: readonly number[],
  phases: readonly number[],
): { seed: number; phase: number; map: LayerMap }[] {
  const out: { seed: number; phase: number; map: LayerMap }[] = [];
  for (const seed of seeds) {
    for (const phase of phases) {
      out.push({ seed, phase, map: rolled(seed, phase) });
    }
  }
  return out;
}

describe('Events on the map', () => {
  it('lead on from about 25%, 30% and 25% of the areas of columns 1 to 3', () => {
    for (const phase of PHASES) {
      let areas = 0;
      let events = 0;
      for (const { map } of mapsOf(SEEDS, [phase])) {
        const sources = areasOf(map).filter((x) => EVENT_SOURCE_COLUMNS.includes(x.c));
        areas += sources.length;
        events += sources.filter((x) => x.node.event).length;
      }
      expect(Math.abs(events / areas - EVENT_CHANCE[phase])).toBeLessThan(TOLERANCE);
    }
  });

  it('are never an area: no map holds a camp, event or ambush', () => {
    for (const { map } of mapsOf(SEEDS.slice(0, 200), PHASES)) {
      for (const node of map.columns.flat()) {
        expect(['combat', 'elite', 'labyrinth', 'boss']).toContain(node.kind);
        expect(node.objective).not.toBe('ambush');
      }
    }
  });

  it('never follow column 4 of phases 1 and 2, nor the boss', () => {
    for (const seed of SEEDS) {
      for (const phase of [0, 1]) {
        const map = rolled(seed, phase);
        for (const node of map.columns.slice(3).flat()) {
          expect(node.event).toBeUndefined();
        }
      }
    }
  });

  it('give a Camp or a story Event in every phase, and no Town', () => {
    const seen: Record<number, Set<EventKind>> = { 0: new Set(), 1: new Set(), 2: new Set() };
    for (const seed of SEEDS) {
      for (const phase of PHASES) {
        for (const node of rolled(seed, phase).columns.flat()) {
          if (node.event) {
            seen[phase].add(node.event);
          }
        }
      }
    }
    // The Town is gone: phases 1 and 2 roll the same two kinds as phase 3
    expect([...seen[0]].toSorted()).toEqual(['camp', 'event']);
    expect([...seen[1]].toSorted()).toEqual(['camp', 'event']);
    expect([...seen[2]].toSorted()).toEqual(['camp', 'event']);
  });

  it('give an area with an Event one exit, to the Event, and the Event one exit, to the fork room', () => {
    for (const { seed, map } of mapsOf(SEEDS.slice(0, 200), PHASES)) {
      for (const { c, r, node } of areasOf(map).filter((a) => a.node.event)) {
        const before = stand(`ev-${seed}`, map, c, r);
        expect(eventAhead(before, node)).toBe(true);
        expect(aheadOf(before, node)).toEqual([node.event]);
        expect(sidesAhead(before)).toHaveLength(1);
        expect(fightsAhead(before, node)).toEqual([]);
        const inside = stand(`ev-${seed}`, map, c, r, true);
        expect(eventAhead(inside, node)).toBe(false);
        const last = c === map.columns.length - 1;
        // The Event has one exit, to the fork room (the Camp's is the way down)
        expect(aheadOf(inside, node)).toEqual(last ? ['down'] : ['fork']);
      }
    }
  });
});

describe('the Camp before the tomb', () => {
  it('stands after every area of phase 3’s column 4, and leads down to the tomb', () => {
    for (const seed of SEEDS) {
      const map = rolled(seed, 2);
      const last = map.columns.at(-1)!;
      expect(map.columns).toHaveLength(4);
      for (const [r, node] of last.entries()) {
        expect(node.event).toBe('camp');
        expect(node.next).toEqual([]);
        expect(aheadOf(stand('t', map, 3, r), node)).toEqual(['camp']);
        expect(aheadOf(stand('t', map, 3, r, true), node)).toEqual(['down']);
      }
    }
  });

  it('is not rolled: the chance table leaves it, and phases 1 and 2 have none', () => {
    for (const seed of SEEDS.slice(0, 100)) {
      for (const phase of [0, 1]) {
        expect(
          rolled(seed, phase)
            .columns.at(-2)!
            .every((n) => n.event === undefined),
        ).toBe(true);
      }
    }
  });
});

describe('Events and Labyrinths', () => {
  it('offer a Labyrinth area and a fight when they lead into a Labyrinth column', () => {
    let met = 0;
    for (const { phase, map } of mapsOf(SEEDS, PHASES)) {
      const leading = areasOf(map).filter(
        (a) => a.node.event && LABYRINTH_COLUMNS[phase].includes(a.c + 1),
      );
      for (const { c, node } of leading) {
        const into = map.columns[c + 1];
        if (!into.some((n) => n.kind === 'labyrinth')) {
          continue;
        }
        met++;
        const kinds = node.next.map((row) => into[row].kind);
        expect(kinds).toContain('labyrinth');
        expect(kinds.some((k) => k === 'combat' || k === 'elite')).toBe(true);
      }
    }
    expect(met).toBeGreaterThan(50);
  });

  it('may follow a Labyrinth area', () => {
    let met = 0;
    for (const seed of SEEDS) {
      for (const phase of PHASES) {
        for (const node of rolled(seed, phase).columns.flat()) {
          if (node.kind === 'labyrinth' && node.event) {
            met++;
          }
        }
      }
    }
    expect(met).toBeGreaterThan(0);
  });
});

describe('saves', () => {
  it('from before Events were nodes are not read', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(7);
    expect(isSave({ version: SAVE_VERSION - 1 })).toBe(false);
  });
});
