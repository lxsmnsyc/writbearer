import { describe, expect, it, vi } from 'vitest';
import { snapshot } from '../../src/game/game/saving';
import { SAVE_VERSION, isSave } from '../../src/game/save';
import { COLLAPSE_FADE, leave, moveOn } from '../../src/game/game/areas';
import { checkObjective } from '../../src/game/game/fight';
import { LEVELS_PER_AREA } from '../../src/sim/progress';
import { here } from '../../src/game/game/route';
import { reset } from '../../src/game/game/run';
import GameState from '../../src/game/game/state';
import { rectOf } from '../../src/gen/stage';

// The renderer needs a canvas; the route does not
vi.mock('../../src/render/renderer', () => ({
  default: class {
    snapCamera = vi.fn();
  },
  H: 1,
  W: 1,
  SCALE: 1,
}));

// Only what the mocked renderer is given
const CANVAS = {} as HTMLCanvasElement; // oxlint-disable-line typescript/no-unsafe-type-assertion

// A game in the first area of a run, standing at its exit's far side
function started(seed: string): GameState {
  const g = new GameState(CANVAS, {}, { seed, party: ['vanguard'], area: 2 });
  reset(g, null, seed);
  return g;
}

// Takes the one exit and walks the bearer into the area ahead until it has crossed
function crossInto(g: GameState): void {
  leave(g, 0);
  const next = g.ahead!.stage;
  const r = rectOf(next);
  g.bearer.x = (r.x0 + r.x1) / 2;
  g.bearer.z = (r.z0 + r.z1) / 2;
  moveOn(g);
}

// Ends the area's objective at once, as a clear
function clearArea(g: GameState): void {
  const o = g.objective;
  if (o) {
    o.update = (): boolean => true;
  }
  checkObjective(g);
}

describe('fork rooms in the run', () => {
  it('stand after an area, collapse it behind, and return to the fork when saved and loaded', () => {
    // A seed whose first area has no Event
    let g = started('forks0');
    for (let n = 1; here(g)?.event; n++) {
      g = started(`forks${n}`);
    }
    const seed = g.streams.seed;
    const area = g.stage;
    expect(area.exits).toHaveLength(1);
    expect(area.exits[0].ahead).toBe('fork');
    const node = here(g)!;
    // The party is hurt as it leaves: the fork room neither heals nor levels
    g.bearer.hp = 1;
    const level = g.bearer.level;
    crossInto(g);
    expect(g.stage.kind).toBe('fork');
    expect(g.bearer.level).toBe(level);
    expect(g.bearer.hp).toBe(1);
    expect(g.node?.inFork).toBe(true);
    expect(g.stage.exits).toHaveLength(node.next.length);
    expect(g.stage.packs).toHaveLength(0);
    // The area behind waits, then collapses once the party has left it
    expect(g.behind?.stage).toBe(area);
    for (let i = 0; i < 100 && g.behind; i++) {
      moveOn(g);
    }
    expect(g.behind).toBeNull();
    expect(g.fading?.stage).toBe(area);
    for (let t = 0; t < COLLAPSE_FADE + 1; t += 0.05) {
      moveOn(g);
    }
    expect(g.fading).toBeNull();
    // Saved inside the fork room, it loads back into it
    const save = snapshot(g);
    expect(isSave(save)).toBe(true);
    expect(save.node?.inFork).toBe(true);
    const loaded = new GameState(CANVAS, {}, { seed });
    reset(loaded, structuredClone(save), undefined);
    expect(loaded.node?.inFork).toBe(true);
    expect(loaded.stage.kind).toBe('fork');
    expect(loaded.stage.exits).toHaveLength(g.stage.exits.length);
    // And the road on leaves the fork room for an area
    const before = loaded.mercs()[0].level;
    crossInto(loaded);
    expect(loaded.node?.inFork).toBeUndefined();
    expect(loaded.stage.kind).not.toBe('fork');
    // Entering the area gives no level; clearing it gives its 2 levels
    expect(loaded.mercs()[0].level).toBe(before);
    clearArea(loaded);
    expect(loaded.mercs()[0].level).toBe(before + LEVELS_PER_AREA);
  });

  it('still loads a save of version 8, which has no inFork', () => {
    expect(SAVE_VERSION).toBe(8);
    const g = started('old');
    const save = snapshot(g);
    expect(save.node && 'inFork' in save.node).toBe(false);
    expect(isSave({ ...save, version: 8 })).toBe(true);
  });

  it('loads a save taken in a Town or on a road to one, as a Camp, and drops the pouch', () => {
    const g = started('town');
    const save = snapshot(g);
    // What a save of the Town's day held: a Town stage with its well, a road to one, a pouch
    const old = structuredClone(save);
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    const stage = old.stage as unknown as { kind: string; town?: unknown };
    stage.kind = 'town';
    stage.town = { x: 5, z: 5 };
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    (old.stage.exits[0] as unknown as { ahead: string }).ahead = 'town';
    (old as { materials?: [string, number][] }).materials = [['iron', 3]];
    expect(isSave(old)).toBe(true);
    const loaded = new GameState(CANVAS, {}, { seed: 'town' });
    reset(loaded, old, undefined);
    expect(loaded.stage.kind).toBe('camp');
    expect(loaded.stage.town).toBeUndefined();
    expect(loaded.stage.exits[0].ahead).toBe('camp');
    expect('materials' in loaded.pack).toBe(false);
  });
});
