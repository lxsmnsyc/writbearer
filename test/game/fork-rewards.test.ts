import { describe, expect, it, vi } from 'vitest';
import { checkObjective, exitsOpen } from '../../src/game/game/fight';
import { leave, moveOn } from '../../src/game/game/areas';
import { chooseEvent } from '../../src/game/game/encounter';
import { here } from '../../src/game/game/route';
import { reset } from '../../src/game/game/run';
import { snapshot } from '../../src/game/game/saving';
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

function started(seed: string, area = 2): GameState {
  const g = new GameState(CANVAS, {}, { seed, party: ['vanguard', 'ranger'], area });
  reset(g, null, seed);
  return g;
}

// A seed whose first area (area 2) has, or lacks, an Event of `kind`
function startedWith(pick: (e: string | undefined) => boolean, area = 2): GameState {
  for (let n = 0; n < 400; n++) {
    const g = started(`fr${n}`, area);
    if (pick(here(g)?.event)) {
      return g;
    }
  }
  throw new Error('no seed');
}

function clearArea(g: GameState): void {
  const o = g.objective!;
  o.update = (): boolean => true;
  checkObjective(g);
}

function crossInto(g: GameState): void {
  leave(g, 0);
  const r = rectOf(g.ahead!.stage);
  g.bearer.x = (r.x0 + r.x1) / 2;
  g.bearer.z = (r.z0 + r.z1) / 2;
  moveOn(g);
}

const chests = (g: GameState): number =>
  g.stage.props.filter((p) => p.kind === 'chest' && p.kinds !== undefined).length;

describe('rewards in the fork room', () => {
  it('queue no offer and lay no chest on the clear, but on entering the fork room', () => {
    const g = startedWith((e) => e === undefined);
    clearArea(g);
    expect(g.offers).toHaveLength(0);
    expect(chests(g)).toBe(0);
    expect(g.owed).not.toBeNull();
    crossInto(g);
    expect(g.stage.kind).toBe('fork');
    expect(g.owed).toBeNull();
    expect(g.offers.length).toBeGreaterThan(0);
    expect(chests(g)).toBe(1);
    // A save in the fork room keeps the offers and the chest
    const save = snapshot(g);
    expect(save.offers?.length).toBeGreaterThan(0);
    expect(save.stage.props.some((p) => p.kind === 'chest' && p.kinds !== undefined)).toBe(true);
  });

  it('pays at the clear where an old save’s area has roads and no fork room', () => {
    const g = startedWith((e) => e === undefined);
    g.stage.exits[0].ahead = 'combat';
    clearArea(g);
    expect(g.owed).toBeNull();
    expect(g.offers.length).toBeGreaterThan(0);
    expect(chests(g)).toBe(1);
  });

  it('stands an Event in the fork room, which shuts the roads until it is finished', () => {
    const g = startedWith((e) => e === 'event');
    clearArea(g);
    crossInto(g);
    expect(g.stage.kind).toBe('fork');
    expect(g.stage.event).toBeDefined();
    expect(g.encounter).not.toBeNull();
    expect(exitsOpen(g)).toBe(false);
    expect(chooseEvent(g, 0)).toBeNull();
    expect(g.encounter?.outcome).not.toBeNull();
    expect(exitsOpen(g)).toBe(true);
  });

  it('keeps an Event’s draws: the same Event as the stage after the area gave', () => {
    const g = startedWith((e) => e === 'event');
    clearArea(g);
    crossInto(g);
    expect(g.eventsSeen.size).toBe(1);
  });

  it('holds the Camp and one road down in phase 3’s last fork room', () => {
    const g = startedWith((e) => e === 'camp', 14);
    clearArea(g);
    crossInto(g);
    expect(g.stage.kind).toBe('fork');
    expect(g.stage.rest).toBeDefined();
    expect(g.stage.exits.map((e) => e.ahead)).toEqual(['down']);
  });

  // A save from before: the area's one exit leads to the Event or Camp stage
  function resumeOld(kind: 'event' | 'camp', area: number): GameState {
    const g = startedWith((e) => e === kind, area);
    const save = structuredClone(snapshot(g));
    save.stage.exits[0].ahead = kind;
    const loaded = new GameState(
      CANVAS,
      {},
      { seed: g.streams.seed, party: ['vanguard', 'ranger'] },
    );
    reset(loaded, save, undefined);
    return loaded;
  }

  it('resumes an old save, whose exit leads to an Event, through the Event to a fork room with no second Event', () => {
    const g = resumeOld('event', 2);
    expect(g.stage.exits[0].ahead).toBe('event');
    clearArea(g);
    // No fork room ahead: it pays at the clear
    expect(g.owed).toBeNull();
    crossInto(g);
    expect(g.stage.kind).toBe('event');
    expect(g.node?.inEvent).toBe(true);
    crossInto(g);
    expect(g.stage.kind).toBe('fork');
    expect(g.stage.event).toBeUndefined();
    expect(g.encounter).toBeNull();
    expect(exitsOpen(g)).toBe(true);
    expect(g.stage.exits.length).toBeGreaterThan(0);
  });

  it('resumes an old save, whose exit leads to the Camp, on to the stair down', () => {
    const g = resumeOld('camp', 14);
    clearArea(g);
    crossInto(g);
    expect(g.stage.kind).toBe('camp');
    expect(g.stage.exits.map((e) => e.ahead)).toEqual(['down']);
  });
});
