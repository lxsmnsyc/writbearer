import { describe, expect, it, vi } from 'vitest';
import { advance } from '../../src/game/game/tick';
import { closeMerchant } from '../../src/game/game/merchant';
import { closeStation } from '../../src/game/game/station';
import { openPost, postNear, postsOf } from '../../src/game/game/posts';
import { reset } from '../../src/game/game/run';
import GameState from '../../src/game/game/state';

vi.mock('../../src/render/renderer', () => ({
  default: class {
    snapCamera = vi.fn();
  },
  H: 1,
  W: 1,
  SCALE: 1,
  labelColor: () => '#fff',
}));

const CANVAS = {} as HTMLCanvasElement; // oxlint-disable-line typescript/no-unsafe-type-assertion

function guild(): GameState {
  const g = new GameState(
    CANVAS,
    {},
    { seed: 'posts', party: ['vanguard', 'ranger'], area: 1, station: true },
  );
  reset(g, null, 'posts');
  return g;
}

describe('the Guild House posts', () => {
  it('stand three, and a click near each names it', () => {
    const g = guild();
    expect(postsOf(g).map((p) => p.kind)).toEqual(['merchant', 'town', 'station']);
    for (const { kind, at } of postsOf(g)) {
      expect(postNear(g, at.x, at.z)?.kind).toBe(kind);
    }
    // Open floor is no post
    expect(postNear(g, 2, 2)).toBeNull();
  });

  it('do not open when the bearer walks up', () => {
    const g = guild();
    for (const { at } of postsOf(g)) {
      g.bearer.x = at.x;
      g.bearer.z = at.z;
      advance(g, 0.2);
      expect(g.merchantOpen || g.townOpen || g.stationOpen).toBe(false);
    }
  });

  it('open by a click from anywhere, and the bearer stops', () => {
    const g = guild();
    g.bearer.x = 2;
    g.bearer.z = 2;
    g.bearer.order = { x: 5, z: 5 };
    openPost(g, 'merchant');
    expect(g.merchantOpen).toBe(true);
    expect(g.paused).toBe(true);
    expect(g.bearer.order).toBeNull();
    // One panel at a time
    openPost(g, 'town');
    expect(g.townOpen).toBe(false);
    closeMerchant(g);
    openPost(g, 'station');
    expect(g.stationOpen).toBe(true);
    closeStation(g);
    openPost(g, 'town');
    expect(g.townOpen).toBe(true);
  });
});
