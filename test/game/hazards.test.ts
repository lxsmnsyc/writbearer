import { describe, expect, it } from 'vitest';
import RNG from '../../src/core/rng';
import Hazards from '../../src/game/hazards';
import { spawnParty } from '../../src/game/stage';
import { generateStage } from '../../src/gen/stage';
import Sim from '../../src/sim/sim';
import { updateWarnings } from '../../src/sim/warning';

// Spring a trap of one kind under the bearer, twice, and return its hp after each hit.
function hitTwice(kind: 'spikes' | 'vent'): { max: number; hits: number[] } {
  const stage = generateStage(new RNG(3), 5, {
    kind: 'combat',
    ahead: ['combat', 'camp'],
    objective: 'maze',
  });
  const found = stage.hazards!.find((h) => h.kind === 'spikes')!;
  stage.hazards = [{ ...found, kind, phase: 0 }];
  const sim = new Sim(1);
  const bearer = spawnParty(sim, stage, []);
  bearer.x = found.x;
  bearer.z = found.z;
  const traps = new Hazards(stage);
  const hits: number[] = [];
  for (let strike = 0; strike < 2; strike++) {
    const before = sim.warnings.length;
    for (let t = 0; t < 400 && sim.warnings.length === before; t++) {
      traps.update(sim, 0.05);
    }
    for (let t = 0; t < 40; t++) {
      updateWarnings(sim, 0.05);
    }
    hits.push(bearer.hp);
  }
  return { max: bearer.derived.maxHp, hits };
}

describe('Labyrinth traps', () => {
  for (const kind of ['spikes', 'vent'] as const) {
    it(`${kind} take 40% of max health: one hit is survived, two put a full-health unit down`, () => {
      const { max, hits } = hitTwice(kind);
      expect(hits[0]).toBe(max - Math.round(max * 0.4));
      expect(hits[0]).toBeGreaterThan(0);
      expect(hits[1]).toBeLessThanOrEqual(Math.max(0, max - 2 * Math.round(max * 0.4)));
    });
  }
});
