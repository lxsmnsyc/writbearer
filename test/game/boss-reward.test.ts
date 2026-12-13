import { describe, expect, it, vi } from 'vitest';
import { snapshot } from '../../src/game/game/saving';
import { isSave } from '../../src/game/save';
import { closeResolution, leave, moveOn, visitPortal } from '../../src/game/game/areas';
import { checkBoss } from '../../src/game/game/fight';
import { reset } from '../../src/game/game/run';
import GameState from '../../src/game/game/state';
import { rectOf } from '../../src/gen/stage';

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

// A game in the boss field of the phase that area `area` (from 1) is in
function inBossField(area: number): GameState {
  const g = new GameState(
    CANVAS,
    {},
    { seed: 'boss-room', party: ['vanguard', 'ranger', 'cleric'], area },
  );
  reset(g, null, 'boss-room');
  return g;
}

// The boss falls, and the field notices
function killBoss(g: GameState): void {
  expect(g.boss).not.toBeNull();
  g.boss!.alive = false;
  checkBoss(g);
}

function crossInto(g: GameState): void {
  leave(g, 0);
  const r = rectOf(g.ahead!.stage);
  g.bearer.x = (r.x0 + r.x1) / 2;
  g.bearer.z = (r.z0 + r.z1) / 2;
  moveOn(g);
}

describe('the boss reward room', () => {
  it('holds the covenant offers and the key, not the field', () => {
    const g = inBossField(5);
    expect(g.stage.kind).toBe('boss');
    expect(g.stage.exits).toHaveLength(1);
    expect(g.stage.exits[0].ahead).toBe('fork');
    killBoss(g);
    expect(g.offers).toHaveLength(0);
    expect(g.regionKeys).toBe(0);
    crossInto(g);
    expect(g.stage.kind).toBe('fork');
    expect(g.stage.exits).toHaveLength(0);
    expect(g.stage.portal).toBeDefined();
    expect(g.offers.length).toBeGreaterThan(0);
    expect(g.regionKeys).toBe(1);
    // The key is saved, and a save in the room does not pay twice
    const save = snapshot(g);
    expect(isSave(save)).toBe(true);
    expect(save.keys).toBe(1);
    const loaded = new GameState(CANVAS, {}, { seed: 'boss-room' });
    reset(loaded, structuredClone(save), undefined);
    expect(loaded.stage.kind).toBe('fork');
    expect(loaded.regionKeys).toBe(1);
    expect(loaded.offers).toHaveLength(save.offers?.length ?? 0);
  });

  it('opens the resolution screen at the portal, and closing it moves on', () => {
    const g = inBossField(5);
    killBoss(g);
    crossInto(g);
    g.offers.length = 0;
    const at = g.stage.portal!;
    g.bearer.x = at.x;
    g.bearer.z = at.z;
    visitPortal(g);
    expect(g.resolutionOpen).toBe(true);
    expect(g.paused).toBe(true);
    const phase = g.stageIndex;
    closeResolution(g);
    expect(g.resolutionOpen).toBe(false);
    expect(g.stageIndex).toBe(phase + 1);
    expect(g.stage.station).toBeDefined();
    expect(g.regionKeys).toBe(1);
  });

  it('is not in the last phase, which has no boss', () => {
    const g = inBossField(11);
    expect(g.map.columns.flat().some((n) => n.kind === 'boss')).toBe(false);
  });

  it('pays at once in a boss field saved before it, which leads straight down', () => {
    const g = inBossField(5);
    const save = structuredClone(snapshot(g));
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    (save.stage.exits[0] as unknown as { ahead: string }).ahead = 'down';
    delete save.keys;
    const loaded = new GameState(CANVAS, {}, { seed: 'boss-room' });
    reset(loaded, save, undefined);
    expect(loaded.regionKeys).toBe(0);
    killBoss(loaded);
    expect(loaded.offers.length).toBeGreaterThan(0);
    expect(loaded.regionKeys).toBe(1);
    expect(loaded.owed).toBeNull();
  });
});
