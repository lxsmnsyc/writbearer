import { beforeEach, describe, expect, it, vi } from 'vitest';
import { spawnMonster } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import { type SpawnContext, spawnTagged } from '../../src/game/area-spawn';
import Captains, { FIRST_CALL } from '../../src/game/captains';
import { enterStage } from '../../src/game/stage';
import { generateStage } from '../../src/gen/stage';
import Sim from '../../src/sim/sim';

// Five recording steps stand in for the five no-op modules
const seen = vi.hoisted(() => ({
  calls: [[], [], [], [], []] as { ctx: SpawnContext }[][],
}));

vi.mock('../../src/game/spawn-steps', () => ({
  AREA_SPAWN_STEPS: [0, 1, 2, 3, 4].map((i) => (_unit: unknown, ctx: SpawnContext) => {
    seen.calls[i].push({ ctx });
  }),
}));

const DT = 0.05;

function clear(): void {
  for (const list of seen.calls) {
    list.length = 0;
  }
}

beforeEach(clear);

describe('area spawn steps', () => {
  it('pass a placed pack monster through every step, tagged placed', () => {
    const sim = new Sim(1);
    const stage = generateStage(new RNG(3), 2, { kind: 'combat', ahead: ['combat'] });
    enterStage(sim, stage);
    const first = seen.calls[0];
    expect(first.length).toBeGreaterThan(0);
    for (const list of seen.calls) {
      expect(list.length).toBe(first.length);
    }
    const packed = first.filter((c) => c.ctx.pack !== undefined);
    expect(packed.length).toBeGreaterThan(0);
    for (const { ctx } of packed) {
      expect(ctx.source).toBe('placed');
      expect(ctx.stage).toBe(stage);
      expect(ctx.pack?.kinds[ctx.index ?? -1]).toBeDefined();
    }
  });

  it('pass a captain call through every step, tagged made', () => {
    const sim = new Sim(1);
    sim.setWorld([{ x0: 0, z0: 0, x1: 40, z1: 40 }]);
    const captain = spawnMonster(sim, 'hollowSoldier', 6, 20, 20);
    captain.calls = ['husk', 'husk', 'husk'];
    captain.aware = true;
    clear();
    const captains = new Captains();
    for (let t = 0; t < FIRST_CALL + 3; t += DT) {
      captains.update(sim, DT);
      sim.tick(DT);
    }
    for (const list of seen.calls) {
      expect(list.length).toBe(3);
      for (const { ctx } of list) {
        expect(ctx.source).toBe('made');
        expect(ctx.pack).toBeUndefined();
      }
    }
  });

  it('tags a spawn with its source only while the site runs', () => {
    const sim = new Sim(1);
    spawnTagged('placed', () => spawnMonster(sim, 'husk', 1, 5, 5));
    spawnMonster(sim, 'husk', 1, 6, 6);
    expect(seen.calls[4].map((c) => c.ctx.source)).toEqual(['placed', 'made']);
  });

  it('keeps the source but not the pack for a second spawn inside one site', () => {
    const sim = new Sim(1);
    const stage = generateStage(new RNG(3), 2, { kind: 'combat', ahead: ['combat'] });
    const pack = stage.packs[0];
    spawnTagged(
      'placed',
      () => {
        spawnMonster(sim, 'husk', 1, 5, 5);
        return spawnMonster(sim, 'husk', 1, 6, 6);
      },
      { pack, index: 0 },
    );
    const [first, second] = seen.calls[0].map((c) => c.ctx);
    expect(first.pack).toBe(pack);
    expect(first.index).toBe(0);
    expect(second.source).toBe('placed');
    expect(second.pack).toBeUndefined();
    expect(second.index).toBeUndefined();
  });
});
