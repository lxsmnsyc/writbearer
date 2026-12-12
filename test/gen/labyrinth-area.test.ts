import { describe, expect, it } from 'vitest';
import RNG from '../../src/core/rng';
import { type LayerMap, type MapNode, generateLayerMap } from '../../src/gen/graph';
import { MAP_ROLLS } from '../../src/gen/map-rolls';
import { LABYRINTH_COLUMNS, markLabyrinths } from '../../src/gen/map-rolls/labyrinth';
import { generateStage } from '../../src/gen/stage';
import { lookOf } from '../../src/gen/stage/looks';
import { sidesToward } from '../../src/game/game/route';
import { SAVE_VERSION, isSave } from '../../src/game/save';

const SEEDS = Array.from({ length: 1000 }, (_, i) => i + 1);
const PHASES = [0, 1, 2];

function layMap(rng: RNG, phase: number): LayerMap {
  return generateLayerMap(rng, phase === 0 ? 1 : 2, phase, phase === 2);
}

// The map of a seed and phase, rolled as the game rolls it
function rolled(seed: number, phase: number, rating = 3): LayerMap {
  const rng = new RNG(seed);
  const map = layMap(rng, phase);
  for (const roll of MAP_ROLLS) {
    roll(rng, map, { phase, rating });
  }
  return map;
}

const isFight = (n: MapNode | undefined): boolean => n?.kind === 'combat' || n?.kind === 'elite';

// The rows of the column before that lead to a room, or every row of the first column
function incoming(map: LayerMap, c: number, row: number): number[] {
  if (c === 0) {
    return map.columns[0].map((_, r) => r);
  }
  const rows: number[] = [];
  for (const [r, before] of map.columns[c - 1].entries()) {
    if (before.next.includes(row)) {
      rows.push(r);
    }
  }
  return rows;
}

// The fight beside a Labyrinth: a neighbouring row of its column with the same incoming roads
function pairedFight(map: LayerMap, c: number, row: number): number | null {
  const mine = incoming(map, c, row).join();
  for (const other of [row - 1, row + 1]) {
    const node = map.columns[c][other];
    if (isFight(node) && incoming(map, c, other).join() === mine) {
      return other;
    }
  }
  return null;
}

// Every walk from the start to the last column, as rows
function walks(map: LayerMap): number[][] {
  const out: number[][] = [];
  const go = (c: number, row: number, path: number[]): void => {
    const here = [...path, row];
    if (c === map.columns.length - 1) {
      out.push(here);
      return;
    }
    for (const next of map.columns[c][row].next) {
      go(c + 1, next, here);
    }
  };
  for (const [row] of map.columns[0].entries()) {
    go(0, row, []);
  }
  return out;
}

// Checks a Labyrinth's pair: a fight beside it, and an exit to both from every area before
function checkPair(map: LayerMap, c: number, row: number): void {
  const column = map.columns[c];
  const fight = pairedFight(map, c, row);
  expect(fight).not.toBeNull();
  for (const before of c === 0 ? [] : map.columns[c - 1]) {
    expect(before.next).toContain(row);
    expect(before.next).toContain(fight);
    // At most 3 exits, and taking the fight does not force the Labyrinth
    expect(before.next.length).toBeLessThanOrEqual(3);
    expect(before.next.some((r) => isFight(column[r]))).toBe(true);
  }
}

// Whether a walk meets a pair in each Labyrinth column of the phase. A column
// without two fights side by side (Camps and Towns still stand) has none.
function meetsPairs(map: LayerMap, phase: number, path: number[]): boolean {
  let all = true;
  for (const c of LABYRINTH_COLUMNS[phase]) {
    const column = map.columns[c];
    const labyrinth = column.findIndex((n) => n.kind === 'labyrinth');
    if (labyrinth < 0) {
      all = false;
      continue;
    }
    // The area before offers the Labyrinth and a fight beside it
    const offers = c === 0 ? column.map((_, r) => r) : map.columns[c - 1][path[c - 1]].next;
    expect(offers).toContain(labyrinth);
    expect(offers).toContain(pairedFight(map, c, labyrinth));
  }
  return all;
}

// Checks the rooms of a column as they were before the marks: all stay, none but a Labyrinth changes
function checkRooms(was: MapNode[], now: MapNode[]): void {
  // At most one fight is added to a column
  expect(now.length - was.length).toBeLessThanOrEqual(1);
  for (const old of was) {
    const node = now.find((n) => n.cell.x === old.cell.x && n.cell.y === old.cell.y)!;
    expect(node).toBeDefined();
    // An Event that turns gets the road reward it lacked
    if (old.reward !== undefined) {
      expect(node.reward).toBe(old.reward);
    }
    if (node.kind !== 'labyrinth') {
      expect({ ...node, next: [], row: 0 }).toEqual({ ...old, next: [], row: 0 });
    }
  }
}

// Checks every Labyrinth's pair on a map, and counts them
function checkPairs(map: LayerMap): number {
  let pairs = 0;
  for (const [c, column] of map.columns.entries()) {
    for (const [row, node] of column.entries()) {
      if (node.kind === 'labyrinth') {
        checkPair(map, c, row);
        pairs++;
      }
    }
  }
  return pairs;
}

describe('Labyrinth areas on the map', () => {
  it('stand only in the phase’s Labyrinth columns, never in phase 1’s column 1', () => {
    for (const seed of SEEDS) {
      for (const phase of PHASES) {
        const map = rolled(seed, phase);
        for (const [c, column] of map.columns.entries()) {
          const here = column.filter((n) => n.kind === 'labyrinth').length;
          if (!LABYRINTH_COLUMNS[phase].includes(c)) {
            expect(here).toBe(0);
          }
          // At most 1 for every 2 areas
          expect(here).toBeLessThanOrEqual(Math.floor(column.length / 2));
        }
        if (phase === 0) {
          expect(map.columns[0].some((n) => n.kind === 'labyrinth')).toBe(false);
        }
      }
    }
  });

  it('stands beside a fight with the same roads in, and every area before has an exit to both', () => {
    let pairs = 0;
    for (const seed of SEEDS) {
      for (const phase of PHASES) {
        const map = rolled(seed, phase);
        pairs += checkPairs(map);
      }
    }
    expect(pairs).toBeGreaterThan(5000);
  });

  // One test per phase, so each stays well inside the 5 s limit on a busy machine
  for (const phase of PHASES) {
    it(`is met by every path in each Labyrinth column of fights of phase ${phase}, which the fight does not force`, () => {
      let paths = 0;
      let met = 0;
      for (const seed of SEEDS) {
        const map = rolled(seed, phase);
        for (const path of walks(map)) {
          paths++;
          if (meetsPairs(map, phase, path)) {
            met++;
          }
        }
      }
      // Camps, Towns and Events are not areas, so every column holds a pair on every path
      expect(met).toBe(paths);
    });
  }

  it('keeps the map as it was, apart from the Labyrinths, the roads and the fights added', () => {
    for (const seed of SEEDS.slice(0, 200)) {
      for (const phase of PHASES) {
        const rng = new RNG(seed);
        const map = layMap(rng, phase);
        const before = structuredClone(map.columns);
        markLabyrinths(rng, map, phase);
        for (const [c, was] of before.entries()) {
          checkRooms(was, map.columns[c]);
        }
      }
    }
  });

  it('rolls a Labyrinth with an encounter and a reward, and no objective, challenge, mutators or effects', () => {
    let seen = 0;
    for (const seed of SEEDS.slice(0, 300)) {
      for (const phase of PHASES) {
        for (const node of rolled(seed, phase, 8).columns.flat()) {
          if (node.kind !== 'labyrinth') {
            continue;
          }
          seen++;
          expect(node.encounter).toBeDefined();
          expect(node.reward).toBeDefined();
          expect(node.objective).toBeUndefined();
          expect(node.challenge).toBeUndefined();
          expect(node.mutators).toBeUndefined();
          expect(node.effects).toBeUndefined();
        }
      }
    }
    expect(seen).toBeGreaterThan(300);
  });

  it('lays no Maze or Ambush objective on any map', () => {
    for (const seed of SEEDS.slice(0, 300)) {
      for (const phase of PHASES) {
        for (const node of layMap(new RNG(seed), phase).columns.flat()) {
          expect(node.objective).not.toBe('ambush');
          expect(node.objective).not.toBe('maze');
        }
      }
    }
  });

  it('rejects a save of the version before, whose maps hold no Labyrinth', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(7);
    expect(isSave({ version: SAVE_VERSION - 1 })).toBe(false);
    expect(isSave({ version: SAVE_VERSION })).toBe(true);
  });

  it('gives up to 3 roads from one area 3 different edges', () => {
    const from = { x: 0, y: 0 };
    const facing = { x: 1, y: 0 };
    const rooms = [
      { x: 1, y: 1 },
      { x: 1, y: -1 },
      { x: 2, y: 2 },
    ];
    expect(new Set(sidesToward(from, facing, rooms)).size).toBe(3);
  });
});

describe('a Labyrinth stage', () => {
  it('takes the look of its encounter, with no packs, waves or monsters', () => {
    let looks = 0;
    let dressed = 0;
    for (const seed of SEEDS.slice(0, 20)) {
      const map = rolled(seed, 0);
      for (const node of map.columns.flat()) {
        if (node.kind !== 'labyrinth') {
          continue;
        }
        const stage = generateStage(new RNG(seed), 2, {
          kind: 'labyrinth',
          ahead: ['combat', 'combat'],
          encounter: node.encounter,
        });
        expect(stage.kind).toBe('labyrinth');
        expect(stage.encounter).toBe(node.encounter);
        expect(stage.objective).toBe('labyrinth');
        expect(stage.packs).toHaveLength(0);
        expect(stage.waves ?? []).toHaveLength(0);
        expect(stage.effects).toBeUndefined();
        // The encounter's scenery stands among the maze's walls: the same maze
        // without the encounter holds fewer props
        if (lookOf(node.encounter)) {
          looks++;
          const bare = generateStage(new RNG(seed), 2, {
            kind: 'labyrinth',
            ahead: ['combat', 'combat'],
          });
          expect(stage.props.length).toBeGreaterThanOrEqual(bare.props.length);
          if (stage.props.length > bare.props.length) {
            dressed++;
          }
        }
      }
    }
    expect(looks).toBeGreaterThan(0);
    expect(dressed).toBeGreaterThan(0);
  });
});
