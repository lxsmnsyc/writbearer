import { describe, expect, it, vi } from 'vitest';
import { confirmPick, openPick } from '../../src/game/game/recruits';
import { reset } from '../../src/game/game/run';
import { snapshot } from '../../src/game/game/saving';
import GameState from '../../src/game/game/state';

vi.mock('../../src/render/renderer', () => ({
  default: class {
    snapCamera = vi.fn();
  },
  H: 1,
  W: 1,
  SCALE: 1,
}));

const CANVAS = {} as HTMLCanvasElement; // oxlint-disable-line typescript/no-unsafe-type-assertion

function newRun(seed: string): GameState {
  const g = new GameState(CANVAS, {}, { seed });
  reset(g, null, seed);
  return g;
}

// Picks the first fighter and the first three others
function party(g: GameState): number[] {
  const fighter = g.starting.findIndex((o) => o.kind !== 'cleric');
  const rest = g.starting.map((_, i) => i).filter((i) => i !== fighter);
  return [fighter, ...rest.slice(0, 3)];
}

describe('the pick screen and saves', () => {
  it('opens after the title, and confirm puts the party in the Guild House', () => {
    const g = newRun('ASHEN');
    expect(g.title).toBe(true);
    expect(g.picking).toBe(false);
    openPick(g);
    expect(g.title).toBe(false);
    expect(g.picking).toBe(true);
    expect(confirmPick(g, [0, 1])).not.toBeNull();
    expect(g.picking).toBe(true);
    expect(confirmPick(g, party(g))).toBeNull();
    expect(g.picking).toBe(false);
    expect(g.mercs()).toHaveLength(4);
    expect(g.stage.kind).toBe('guild');
  });

  it('a resumed save skips the pick screen', () => {
    const g = newRun('WRIT');
    openPick(g);
    confirmPick(g, party(g));
    const save = structuredClone(snapshot(g));
    const loaded = new GameState(CANVAS, {}, { seed: 'WRIT' });
    reset(loaded, save, undefined);
    expect(loaded.title).toBe(false);
    expect(loaded.picking).toBe(false);
    expect(loaded.mercs()).toHaveLength(4);
  });

  it('a Guild House save with no mercs reopens the pick screen', () => {
    const g = newRun('COAL');
    const save = structuredClone(snapshot(g));
    expect(save.mercs).toHaveLength(0);
    const loaded = new GameState(CANVAS, {}, { seed: 'COAL' });
    reset(loaded, save, undefined);
    expect(loaded.title).toBe(false);
    expect(loaded.picking).toBe(true);
    expect(confirmPick(loaded, party(loaded))).toBeNull();
    expect(loaded.mercs()).toHaveLength(4);
  });

  it('an old Guild House save with recruits and a lone Cleric picks again, then works', () => {
    const g = newRun('EMBER');
    openPick(g);
    confirmPick(g, party(g));
    const save = structuredClone(snapshot(g));
    save.mercs = save.mercs.slice(0, 1);
    save.mercs[0].kind = 'cleric';
    // From before the pick screen: the stage still lists its recruits
    Object.assign(save.stage, { recruits: [{ x: 5, z: 5 }] });
    const loaded = new GameState(CANVAS, {}, { seed: 'EMBER' });
    reset(loaded, save, undefined);
    expect(loaded.picking).toBe(true);
    expect(loaded.title).toBe(false);
    expect(loaded.mercs()).toHaveLength(0);
    expect(confirmPick(loaded, party(loaded))).toBeNull();
    expect(loaded.mercs()).toHaveLength(4);
  });

  it('a Guild House save of 4 with no fighter picks again', () => {
    const g = newRun('BRINE');
    openPick(g);
    confirmPick(g, party(g));
    const save = structuredClone(snapshot(g));
    for (const m of save.mercs) {
      m.kind = 'cleric';
    }
    const loaded = new GameState(CANVAS, {}, { seed: 'BRINE' });
    reset(loaded, save, undefined);
    expect(loaded.picking).toBe(true);
  });
});
