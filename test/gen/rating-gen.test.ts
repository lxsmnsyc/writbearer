import { describe, expect, it } from 'vitest';
import RNG from '../../src/core/rng';
import { type LayerMap, type MapNode, generateLayerMap } from '../../src/gen/graph';
import { MAP_ROLLS } from '../../src/gen/map-rolls';
import { type Rating, rulesFor } from '../../src/game/rating';

const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1);
const PHASES = [0, 1, 2];
const FIGHT = [0, 0, 1, 1, 2, 2, 3, 3, 4];
const ELITE = [0, 0, 2, 2, 3, 3, 5, 5, 6];

// The map of a seed and phase at a rating, rolled as the game rolls it
function mapAt(seed: number, phase: number, rating: number): LayerMap {
  const rng = new RNG(seed);
  const map = generateLayerMap(rng, phase === 0 ? 1 : 2, phase < 2, phase, phase === 2);
  for (const roll of MAP_ROLLS) {
    roll(rng, map, { phase, rating });
  }
  return map;
}

function countElites(map: LayerMap): number {
  let n = 0;
  for (const node of map.columns.flat()) {
    if (node.kind === 'elite') {
      n++;
    }
  }
  return n;
}

// What a map holds apart from the kind of its areas
function shape(map: LayerMap): unknown[] {
  const rows: unknown[] = [];
  for (const node of map.columns.flat()) {
    rows.push({
      row: node.row,
      next: node.next,
      objective: node.objective,
      reward: node.reward,
      encounter: node.encounter,
      challenge: node.challenge,
    });
  }
  return rows;
}

function kinds(map: LayerMap): string[] {
  const out: string[] = [];
  for (const node of map.columns.flat()) {
    out.push(node.kind);
  }
  return out;
}

// Checks the rooms the extra Elite turned, and that no road joins two Elites
function checkTurned(base: LayerMap, high: LayerMap): void {
  for (const [c, nodes] of high.columns.entries()) {
    for (const [row, node] of nodes.entries()) {
      for (const next of node.next) {
        expect(node.kind === 'elite' && high.columns[c + 1][next].kind === 'elite').toBe(false);
      }
      const was: MapNode = base.columns[c][row];
      if (node.kind === 'elite' && was.kind !== 'elite') {
        expect(c).toBeGreaterThanOrEqual(1);
        expect(c).toBeLessThanOrEqual(3);
        expect(was.kind).toBe('combat');
        expect(node.mutators?.length).toBeGreaterThan(0);
      }
    }
  }
}

// The effect counts Fight and Elite areas hold at a rating, over all seeds
function effectCounts(rating: number): { fight: Set<number>; elite: Set<number> } {
  const fight = new Set<number>();
  const elite = new Set<number>();
  for (const seed of SEEDS) {
    for (const phase of PHASES) {
      for (const node of mapAt(seed, phase, rating).columns.flat()) {
        if (node.kind === 'labyrinth') {
          continue;
        }
        if (node.kind === 'combat') {
          fight.add(node.effects?.length ?? 0);
        } else if (node.kind === 'elite') {
          elite.add(node.effects?.length ?? 0);
        }
      }
    }
  }
  return { fight, elite };
}

describe('the extra Elite', () => {
  // A map with no Fight area in columns 2 to 4 clear of an Elite gets none
  it('adds one Elite at rating 3 to most maps, in columns 2 to 4, with no road between two Elites', () => {
    let added = 0;
    for (const seed of SEEDS) {
      for (const phase of PHASES) {
        const base = mapAt(seed, phase, 2);
        const high = mapAt(seed, phase, 3);
        const gain = countElites(high) - countElites(base);
        expect([0, 1]).toContain(gain);
        added += gain;
        checkTurned(base, high);
      }
    }
    // TODO(event-nodes): 0.7 is lower than the old 0.8 because the Labyrinth marks take plain
    // fights the Elite could have turned. Raise it when event-nodes removes the Camp, Town and
    // Event areas, since the marks then add no fights and turn fewer areas.
    expect(added).toBeGreaterThan(SEEDS.length * PHASES.length * 0.7);
  });

  it('keeps every other area, kind and encounter as they were', () => {
    for (const seed of SEEDS) {
      for (const phase of PHASES) {
        const base = mapAt(seed, phase, 2);
        const high = mapAt(seed, phase, 3);
        expect(shape(high)).toEqual(shape(base));
        const a = kinds(base);
        const b = kinds(high);
        let changed = 0;
        for (const [i, kind] of a.entries()) {
          if (kind !== b[i]) {
            changed++;
          }
        }
        expect(changed).toBe(countElites(high) - countElites(base));
      }
    }
  });

  it('shows one seed the same kinds at ratings 0 to 2, and the same layout and encounters at 1 and 6', () => {
    for (const seed of SEEDS) {
      for (const phase of PHASES) {
        const one = mapAt(seed, phase, 1);
        expect(kinds(mapAt(seed, phase, 0))).toEqual(kinds(one));
        expect(kinds(mapAt(seed, phase, 2))).toEqual(kinds(one));
        expect(shape(mapAt(seed, phase, 6))).toEqual(shape(one));
      }
    }
  });
});

describe('the extra area effect', () => {
  it('gives an Elite area 2, 3, 5, 5 and 6 effects at ratings 3, 4, 6, 7 and 8, a Fight area 1, 2, 3, 3 and 4', () => {
    for (const rating of [3, 4, 6, 7, 8]) {
      const { fight, elite } = effectCounts(rating);
      expect([...fight]).toEqual([FIGHT[rating]]);
      expect([...elite]).toEqual([ELITE[rating]]);
    }
  });

  it('reads the extra effect from the rating rules', () => {
    for (const r of [0, 1, 2, 3, 4, 5, 6, 7, 8] as Rating[]) {
      expect(rulesFor(r).extraEffects).toBe(r >= 6 ? 1 : 0);
    }
  });
});
