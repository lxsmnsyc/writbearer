import { describe, expect, it } from 'vitest';
import RNG from '../../src/core/rng';
import { BOSS_LOOK, ENCOUNTERS, encounterById, pairOf } from '../../src/gen/encounters';
import type { EncounterDef, EncounterId } from '../../src/gen/encounters/types';
import {
  ALARMABLE,
  CHALLENGES,
  type LayerMap,
  type MapNode,
  generateLayerMap,
  objectivesFor,
} from '../../src/gen/graph';
import { MAP_ROLLS } from '../../src/gen/map-rolls';
import rollEncounters from '../../src/gen/map-rolls/encounters';

const SEEDS = Array.from({ length: 220 }, (_, i) => i + 1);
const PHASES = [0, 1, 2];
// The fight columns, counting from 0. The boss column comes after them.
const FIGHT_COLUMNS = [0, 1, 2, 3];
// How many encounters each column of each phase opens, from doc 17's tables
const OPEN_BY_COLUMN = [
  [6, 7, 8, 8],
  [4, 7, 8, 8],
  [5, 8, 13, 16],
];

// The map of a phase as route.ts rolls it: the last phase has no boss column
const plain = (rng: RNG, phase: number): LayerMap =>
  generateLayerMap(rng, phase === 0 ? 1 : 2, phase < 2, phase, phase === 2);

function rolled(seed: number, phase: number, pools = ENCOUNTERS): LayerMap {
  const rng = new RNG(seed);
  const map = plain(rng, phase);
  rollEncounters(rng, map, { phase, rating: 1 }, pools);
  return map;
}

// Every walk from a first-column room to the last, as lists of rooms
function walks(map: LayerMap): MapNode[][] {
  const out: MapNode[][] = [];
  const go = (c: number, row: number, trail: MapNode[]): void => {
    const node = map.columns[c][row];
    const next = [...trail, node];
    if (c === map.columns.length - 1) {
      out.push(next);
      return;
    }
    for (const r of node.next) {
      go(c + 1, r, next);
    }
  };
  for (const [row] of map.columns[0].entries()) {
    go(0, row, []);
  }
  return out;
}

// Whether a walk meets an encounter twice
const repeats = (walk: readonly MapNode[]): boolean => {
  const ids = walk.flatMap((n) => (n.encounter ? [n.encounter] : []));
  return ids.length !== new Set(ids).size;
};

// How many walks over the first phase's seeds meet an encounter twice
function repeatingWalks(pools: typeof ENCOUNTERS): number {
  let count = 0;
  for (const seed of SEEDS) {
    for (const walk of walks(rolled(seed, 0, pools))) {
      count += repeats(walk) ? 1 : 0;
    }
  }
  return count;
}

const opensAt = (def: EncounterDef, column: number): boolean => column + 1 >= def.opens;

interface Room {
  bare: LayerMap;
  column: number;
  row: number;
  node: MapNode;
}

// Every room of every seed's map of a phase, with the map as it was before the roll
function* roomsOf(phase: number): Generator<Room> {
  for (const seed of SEEDS) {
    const map = rolled(seed, phase);
    const bare = plain(new RNG(seed), phase);
    for (const [column, nodes] of map.columns.entries()) {
      for (const [row, node] of nodes.entries()) {
        yield { bare, column, row, node };
      }
    }
  }
}

interface Trace {
  node: MapNode;
  column: number;
  // Encounters on the roads into the room, and in its column before it
  into: Set<EncounterId>;
  inColumn: Set<EncounterId>;
}

// The encounters on every road into a room
function roadsInto(
  map: LayerMap,
  through: readonly Set<EncounterId>[][],
  column: number,
  row: number,
): Set<EncounterId> {
  const into = new Set<EncounterId>();
  for (const [j, before] of (map.columns[column - 1] ?? []).entries()) {
    if (before.next.includes(row)) {
      for (const id of through[column - 1][j]) {
        into.add(id);
      }
    }
  }
  return into;
}

// Follows a rolled map room by room, as the roll did
function* trace(map: LayerMap): Generator<Trace> {
  const through: Set<EncounterId>[][] = [];
  for (const [column, nodes] of map.columns.entries()) {
    through.push([]);
    const inColumn = new Set<EncounterId>();
    for (const [row, node] of nodes.entries()) {
      const into = roadsInto(map, through, column, row);
      yield { node, column, into, inColumn: new Set(inColumn) };
      if (node.encounter) {
        inColumn.add(node.encounter);
        into.add(node.encounter);
      }
      through[column].push(into);
    }
  }
}

// The pool of step 1: every encounter open at the column
const poolFor = (phase: number, column: number): EncounterDef[] =>
  ENCOUNTERS[phase].filter((d) => opensAt(d, column));

// Checks a repeat was a refill (step 5): every fresh encounter was met, or in the column.
// Returns whether the room repeated one met on the road.
function checkRefill(phase: number, t: Trace): boolean {
  const fresh = poolFor(phase, t.column).filter((d) => !t.into.has(d.id));
  const onRoad = t.into.has(t.node.encounter!);
  if (onRoad) {
    expect(fresh).toHaveLength(0);
  }
  if (t.inColumn.has(t.node.encounter!)) {
    expect(fresh.every((d) => t.inColumn.has(d.id))).toBe(true);
  }
  return onRoad;
}

// Checks a room's challenge and mutators against its final objective
function checkSuits(node: MapNode): void {
  const objective = node.objective!;
  expect(CHALLENGES[objective]).toContain(node.challenge);
  for (const m of node.mutators ?? []) {
    expect(m !== 'alarmed' || ALARMABLE.has(objective)).toBe(true);
  }
}

// A map with only what the roll leaves alone: a room whose objective was fitted loses the
// objective, challenge and mutators, and every room loses its encounter
function strip(map: LayerMap, other: LayerMap): LayerMap {
  const copy = structuredClone(map);
  for (const [c, nodes] of copy.columns.entries()) {
    for (const [row, node] of nodes.entries()) {
      delete node.encounter;
      if (node.objective !== other.columns[c][row].objective) {
        delete node.objective;
        delete node.challenge;
        delete node.mutators;
      }
    }
  }
  return copy;
}

describe('the encounter roll', () => {
  it('gives every Fight and Elite room an open encounter that lists its objective, and no other room one', () => {
    for (const phase of PHASES) {
      for (const { column, node } of roomsOf(phase)) {
        if (!node.objective) {
          expect(node.encounter).toBeUndefined();
          continue;
        }
        const def = encounterById(node.encounter!);
        expect(def.phase).toBe(phase);
        expect(opensAt(def, column)).toBe(true);
        expect(node.objective === 'silence' || def.objectives.includes(node.objective)).toBe(true);
      }
    }
  });

  it('repeats an encounter on a path or in a column only when its pool has run dry', () => {
    let refills = 0;
    let rooms = 0;
    for (const phase of PHASES) {
      for (const seed of SEEDS) {
        for (const t of trace(rolled(seed, phase))) {
          if (t.node.encounter) {
            rooms += 1;
            refills += checkRefill(phase, t) ? 1 : 0;
          }
        }
      }
    }
    expect(rooms).toBeGreaterThan(0);
    // Refills are the exception
    expect(refills).toBeLessThan(rooms * 0.05);
  });

  it('never meets an encounter twice on a walked path, in any phase', () => {
    for (const phase of PHASES) {
      for (const seed of SEEDS) {
        for (const walk of walks(rolled(seed, phase))) {
          expect(repeats(walk)).toBe(false);
        }
      }
    }
  });

  it('counts how often step 5 fires and pins the count', () => {
    const report: string[] = [];
    for (const phase of PHASES) {
      let rooms = 0;
      let fires = 0;
      let maps = 0;
      for (const seed of SEEDS) {
        let fired = false;
        for (const t of trace(rolled(seed, phase))) {
          if (!t.node.encounter) {
            continue;
          }
          rooms += 1;
          // Step 5 fires when the room repeats one met on the road or in its column
          if (t.into.has(t.node.encounter) || t.inColumn.has(t.node.encounter)) {
            fires += 1;
            fired = true;
          }
        }
        maps += fired ? 1 : 0;
      }
      report.push(
        `phase ${phase + 1}: step 5 fired in ${fires} of ${rooms} rooms, ${maps} of ${SEEDS.length} maps`,
      );
      // Over 1% of phase 1 maps goes in the outcome for the fit node
      if (phase === 0) {
        expect(maps / SEEDS.length).toBeLessThan(0.01);
      }
    }
    // The report is the assertion's message: it shows the counts when step 5 fires too often.
    expect(report.join('; ')).toBe(
      'phase 1: step 5 fired in 0 of 1013 rooms, 0 of 220 maps; phase 2: step 5 fired in 0 of 1319 rooms, 0 of 220 maps; phase 3: step 5 fired in 0 of 1758 rooms, 0 of 220 maps',
    );
  });

  it('gives every room a challenge and mutators that suit its final objective', () => {
    let changed = 0;
    for (const phase of PHASES) {
      for (const { bare, column, row, node } of roomsOf(phase)) {
        if (!node.objective) {
          continue;
        }
        checkSuits(node);
        const was = bare.columns[column][row];
        if (was.objective !== node.objective) {
          changed += 1;
          // The run's opening Hunt and a Silence keep theirs
          expect(was.objective).not.toBe('silence');
          expect(objectivesFor(phase)).toContain(node.objective);
        }
        // The count holds where the pool allows
        const count = Math.min(was.mutators?.length ?? 0, 5);
        expect(node.mutators?.length ?? 0).toBeGreaterThanOrEqual(count);
      }
    }
    expect(changed).toBeGreaterThan(0);
  });

  it('keeps a walked path free of repeats in most walks of phases 1 to 3', () => {
    let repeating = 0;
    let all = 0;
    for (const phase of [0, 1, 2]) {
      for (const seed of SEEDS) {
        for (const walk of walks(rolled(seed, phase))) {
          all += 1;
          repeating += repeats(walk) ? 1 : 0;
        }
      }
    }
    expect(repeating / all).toBeLessThan(0.3);
  });

  it('opens every phase on more than one encounter across seeds', () => {
    for (const phase of PHASES) {
      const opened = new Set<EncounterId>();
      for (const { column, node } of roomsOf(phase)) {
        if (column === 0 && node.encounter) {
          opened.add(node.encounter);
        }
      }
      expect(opened.size).toBeGreaterThan(1);
    }
  });

  it('keeps every earlier draw of the map as it was', () => {
    for (const phase of PHASES) {
      for (const seed of SEEDS.slice(0, 40)) {
        const bare = plain(new RNG(seed), phase);
        // A room the fit left alone keeps its objective, challenge and mutators too
        const map = rolled(seed, phase);
        expect(strip(map, bare)).toEqual(strip(bare, map));
      }
    }
  });

  it('is the same for a seed', () => {
    expect(rolled(5, 2)).toEqual(rolled(5, 2));
  });

  it('changes no rule when a phase gains a 9th encounter', () => {
    const ninth: EncounterDef = { ...ENCOUNTERS[0][0], id: 'armory', name: 'Ninth' };
    const grown = ENCOUNTERS.map((p, i) => (i === 0 ? [...p, ninth] : p));
    // The larger pool only makes a refill rarer
    const base = repeatingWalks(ENCOUNTERS);
    expect(repeatingWalks(grown)).toBeLessThanOrEqual(base);
    // The roll reads the grown pool as it is: every room still fits its encounter
    for (const seed of SEEDS) {
      for (const { node, column } of trace(rolled(seed, 0, grown))) {
        if (node.encounter) {
          const def = grown[0].find((d) => d.id === node.encounter)!;
          expect(opensAt(def, column)).toBe(true);
          expect(node.objective === 'silence' || def.objectives.includes(node.objective!)).toBe(
            true,
          );
        }
      }
    }
  });

  it('runs through MAP_ROLLS, whose later rolls change nothing yet', () => {
    const rng = new RNG(3);
    const map = generateLayerMap(rng, 2, false, 2);
    for (const roll of MAP_ROLLS) {
      roll(rng, map, { phase: 2, rating: 1 });
    }
    expect(map.columns.flat().some((n) => n.encounter)).toBe(true);
    expect(map.columns.flat().every((n) => n.effects === undefined)).toBe(true);
  });
});

describe('the encounter data', () => {
  it('opens the encounters of doc 17 in each fight column, and at least 3 in every one', () => {
    expect(ENCOUNTERS.map((p) => p.length)).toEqual([8, 8, 16]);
    for (const [phase, defs] of ENCOUNTERS.entries()) {
      const counts: number[] = [];
      for (const column of FIGHT_COLUMNS) {
        counts.push(defs.filter((d) => opensAt(d, column)).length);
      }
      expect(counts).toEqual(OPEN_BY_COLUMN[phase]);
      for (const count of counts) {
        expect(count).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('lists no Ambush or Labyrinth objective, and Ritual only in phase 3', () => {
    for (const [phase, defs] of ENCOUNTERS.entries()) {
      for (const def of defs) {
        expect(def.objectives).not.toContain('ambush');
        expect(def.objectives).not.toContain('maze');
        if (phase < 2) {
          expect(def.objectives).not.toContain('ritual');
        }
      }
    }
  });

  it('marks the 8 stone encounters', () => {
    const stone = ENCOUNTERS.flat().filter((d) => d.stone);
    expect(stone.map((d) => d.id).sort()).toEqual(
      [
        'armory',
        'barracks',
        'chasmBridges',
        'cliffTerraces',
        'emberKilns',
        'reliquary',
        'royalCrypts',
        'throneHalls',
      ].sort(),
    );
  });

  it('holds 8, 8 and 16 encounters with unique ids and each a known pair', () => {
    const ids = ENCOUNTERS.flat().map((d) => d.id);
    expect(new Set(ids).size).toBe(32);
    for (const [phase, defs] of ENCOUNTERS.entries()) {
      for (const def of defs) {
        expect(def.phase).toBe(phase);
        expect(def.objectives).toContain('hunt');
        expect(def.objectives).not.toContain('silence');
      }
    }
  });

  it('gives a stand-in only where a monster is not built', () => {
    for (const def of ENCOUNTERS.flat()) {
      const pair = pairOf(def);
      expect(pair.large).toBe(pair.largeStandsIn ? def.standIn.large : def.large);
      expect(pair.small).toBe(pair.smallStandsIn ? def.standIn.small : def.small);
    }
    const all = pairOf(encounterById('cloister'));
    expect([all.largeStandsIn, all.smallStandsIn]).toEqual([false, false]);
    expect(pairOf(encounterById('blightedWood'), () => false).largeStandsIn).toBe(true);
    expect(pairOf(encounterById('blightedWood'), () => true).large).toBe('rotwood');
  });

  it('maps every boss field to an encounter of its phase', () => {
    for (const id of Object.values(BOSS_LOOK)) {
      expect(encounterById(id)).toBeDefined();
    }
    expect(BOSS_LOOK.broodMother).toBe('blightedWood');
    expect(BOSS_LOOK.usurper).toBe('cliffTerraces');
    expect(BOSS_LOOK.drownedChoir).toBe('drownedFen');
  });
});
