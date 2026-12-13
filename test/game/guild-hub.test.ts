import { describe, expect, it, vi } from 'vitest';
import { snapshot } from '../../src/game/game/saving';
import { buildGuild, closeResolution, leave, moveOn, visitPortal } from '../../src/game/game/areas';
import { checkBoss } from '../../src/game/game/fight';
import { confirmPick, openPick } from '../../src/game/game/recruits';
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

const CANVAS = {} as HTMLCanvasElement; // oxlint-disable-line typescript/no-unsafe-type-assertion

// A game in the boss field of the phase that area `area` (from 1) is in
function inBossField(area: number): GameState {
  const g = new GameState(
    CANVAS,
    {},
    { seed: 'guild-hub', party: ['vanguard', 'ranger', 'cleric'], area },
  );
  reset(g, null, 'guild-hub');
  return g;
}

function crossInto(g: GameState): void {
  leave(g, 0);
  const r = rectOf(g.ahead!.stage);
  g.bearer.x = (r.x0 + r.x1) / 2;
  g.bearer.z = (r.z0 + r.z1) / 2;
  moveOn(g);
}

// Beats the boss of the field the party is in, and goes through the portal,
// every merc hurt and spent first
function throughPortal(g: GameState): void {
  g.boss!.alive = false;
  checkBoss(g);
  crossInto(g);
  g.offers.length = 0;
  for (const u of [g.bearer, ...g.mercs()]) {
    u.hp = 1;
    u.mana = 0;
  }
  const at = g.stage.portal!;
  g.bearer.x = at.x;
  g.bearer.z = at.z;
  visitPortal(g);
  closeResolution(g);
}

const shut = (g: GameState): boolean[] => g.stage.exits.map((e) => e.closed === true);

describe('the Guild House hub', () => {
  it('has three roads and only the first is open at the start', () => {
    const g = new GameState(CANVAS, {}, { seed: 'guild-hub' });
    reset(g, null, 'guild-hub');
    expect(g.stage.kind).toBe('guild');
    expect(g.stage.exits).toHaveLength(3);
    expect(shut(g)).toEqual([false, true, true]);
    expect(g.stage.station).toBeDefined();
    expect(g.stage.town).toBeDefined();
  });

  it('after phase 1 the party stands in the Guild House at full strength, road 1 shut, road 2 open', () => {
    const g = inBossField(5);
    throughPortal(g);
    expect(g.stage.kind).toBe('guild');
    expect(g.stageIndex).toBe(5);
    expect(g.stage.station).toBeDefined();
    expect(shut(g)).toEqual([true, false, true]);
    for (const u of g.mercs()) {
      expect(u.hp).toBe(u.derived.maxHp);
      expect(u.mana).toBe(u.derived.maxMana);
    }
    expect(g.bearer.hp).toBe(g.bearer.derived.maxHp);
    expect(g.bearer.mana).toBe(g.bearer.derived.maxMana);
  });

  it('opens the third road only with 2 keys', () => {
    const g = inBossField(5);
    g.stageIndex = 10;
    g.regionKeys = 1;
    expect(buildGuild(g).exits.map((e) => e.closed === true)).toEqual([true, true, true]);
    g.regionKeys = 2;
    expect(buildGuild(g).exits.map((e) => e.closed === true)).toEqual([true, true, false]);
  });

  it('a road leads to a first fork room without rewards, then to the first areas', () => {
    const g = inBossField(5);
    throughPortal(g);
    crossInto(g);
    expect(g.stage.kind).toBe('fork');
    expect(g.node).toBeNull();
    expect(g.offers).toHaveLength(0);
    expect(g.stage.exits.length).toBeGreaterThan(0);
    expect(g.stage.exits.every((e) => e.ahead !== 'fork' && e.ahead !== 'down')).toBe(true);
    leave(g, 0);
    expect(g.ahead!.stage.index).toBe(5);
    expect(g.node).toEqual({ column: 0, row: 0 });
  });

  it('a closed road cannot be taken', () => {
    const g = inBossField(5);
    throughPortal(g);
    expect(g.stage.exits[0].closed).toBe(true);
    expect(g.stage.exits[1].closed).not.toBe(true);
  });

  it('a save in the Guild House between phases loads there and does not reopen the pick', () => {
    const g = inBossField(5);
    throughPortal(g);
    const save = structuredClone(snapshot(g));
    expect(save.mercs.length).toBeLessThan(4);
    // Fill the party to 4 as the pick would have left it
    const full = new GameState(CANVAS, {}, { seed: 'pick' });
    reset(full, null, 'pick');
    openPick(full);
    const fighter = full.starting.findIndex((o) => o.kind !== 'cleric');
    const rest = full.starting.map((_, i) => i).filter((i) => i !== fighter);
    expect(confirmPick(full, [fighter, ...rest.slice(0, 3)])).toBeNull();
    full.stageIndex = 5;
    full.regionKeys = 1;
    const base = structuredClone(snapshot(full));
    base.stageIndex = 5;
    base.keys = 1;
    const loaded = new GameState(CANVAS, {}, { seed: 'pick' });
    reset(loaded, base, undefined);
    expect(loaded.picking).toBe(false);
    expect(loaded.stage.kind).toBe('guild');
    expect(loaded.stageIndex).toBe(5);
    expect(shut(loaded)).toEqual([true, false, true]);
    // The smaller save also stays in the hub
    const small = new GameState(CANVAS, {}, { seed: 'guild-hub' });
    reset(small, save, undefined);
    expect(small.stage.kind).toBe('guild');
    expect(small.picking).toBe(false);
  });

  it('a save at an old Waystation loads in the Guild House with the keys the phases gave', () => {
    const g = inBossField(5);
    throughPortal(g);
    const save = structuredClone(snapshot(g));
    // As an old save: a Waystation at the top of phase 3, with no keys
    Object.assign(save.stage, { kind: 'waystation' });
    save.stageIndex = 10;
    delete save.keys;
    const loaded = new GameState(CANVAS, {}, { seed: 'guild-hub' });
    reset(loaded, save, undefined);
    expect(loaded.stage.kind).toBe('guild');
    expect(loaded.stageIndex).toBe(10);
    expect(loaded.regionKeys).toBe(2);
    expect(loaded.node).toBeNull();
    expect(shut(loaded)).toEqual([true, true, false]);
  });

  it('a save at the very start with no mercs still reopens the pick', () => {
    const g = new GameState(CANVAS, {}, { seed: 'guild-hub' });
    reset(g, null, 'guild-hub');
    const save = structuredClone(snapshot(g));
    const loaded = new GameState(CANVAS, {}, { seed: 'guild-hub' });
    reset(loaded, save, undefined);
    expect(loaded.picking).toBe(true);
  });
});
