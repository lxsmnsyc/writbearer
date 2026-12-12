import { describe, expect, it } from 'vitest';
import RNG from '../../src/core/rng';
import { RunStreams } from '../../src/core/seed';
import { aheadOf, buildStage, fightsAhead, sidesAhead } from '../../src/game/game/route';
import type GameState from '../../src/game/game/state';
import { generateLayerMap } from '../../src/gen/graph';
import { MAP_ROLLS } from '../../src/gen/map-rolls';
import { generateStage } from '../../src/gen/stage';

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);

// Just what the route reads
function stand(seed: number, column: number, row: number, inFork: boolean): GameState {
  const rng = new RNG(seed);
  const map = generateLayerMap(rng, 1, 0, false);
  for (const roll of MAP_ROLLS) {
    roll(rng, map, { phase: 0, rating: 1 });
  }
  const g = {
    streams: new RunStreams(`fork-${seed}`),
    stageIndex: column,
    map,
    node: { column, row, ...(inFork ? { inFork } : {}) },
    path: [{ column, row }],
    rating: 1,
    options: {},
    pendingEvent: null,
  };
  return g as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
}

describe('fork rooms', () => {
  it('give every area without an Event one exit, to the fork room, and the room its roads', () => {
    for (const seed of SEEDS) {
      const probe = stand(seed, 0, 0, false);
      for (const [c, column] of probe.map.columns.entries()) {
        for (const [r, node] of column.entries()) {
          if (node.event || node.kind === 'boss') {
            continue;
          }
          const area = stand(seed, c, r, false);
          expect(aheadOf(area, node)).toEqual(['fork']);
          expect(sidesAhead(area)).toHaveLength(1);
          const fork = stand(seed, c, r, true);
          expect(aheadOf(fork, node)).toHaveLength(node.next.length);
          expect(sidesAhead(fork)).toHaveLength(node.next.length);
          expect(fightsAhead(fork, node)).toHaveLength(node.next.length);
        }
      }
    }
  });

  it('is a safe room: no monsters, no objective', () => {
    for (const seed of SEEDS.slice(0, 20)) {
      const probe = stand(seed, 0, 0, false);
      const node = probe.map.columns[0][0];
      if (node.event) {
        continue;
      }
      const g = stand(seed, 0, 0, true);
      const stage = buildStage(g);
      expect(stage.kind).toBe('fork');
      expect(stage.packs).toHaveLength(0);
      expect(stage.objective).toBeUndefined();
      expect(stage.exits).toHaveLength(node.next.length);
      expect(stage.exits.map((e) => e.ahead)).toEqual(
        node.next.map((row) => probe.map.columns[1][row].kind),
      );
    }
  });

  it('lays out the same from the same stream', () => {
    const a = generateStage(new RNG(5), 3, { kind: 'fork', ahead: ['combat', 'elite'] });
    const b = generateStage(new RNG(5), 3, { kind: 'fork', ahead: ['combat', 'elite'] });
    expect(a).toEqual(b);
    expect(a.exits).toHaveLength(2);
  });
});
