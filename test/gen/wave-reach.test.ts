import { expect, it } from 'vitest';
import RNG from '../../src/core/rng';
import { generateStage } from '../../src/gen/stage';
import { navFor, rectOf } from '../../src/gen/stage/reach';
import Flow from '../../src/sim/flow';

// The waves of a stage that come from a place the party cannot walk to
function countCutOffWaves(seed: number, index: number, objective: 'horde' | 'ritual'): number {
  const stage = generateStage(new RNG(seed), index, {
    kind: 'combat',
    ahead: ['combat'],
    objective,
    rating: 1,
  });
  const nav = navFor(stage);
  const flow = new Flow(rectOf(stage), stage.entrance, (x, z) => nav.walkable(x, z));
  let cut = 0;
  for (const wave of stage.waves ?? []) {
    cut += Number.isFinite(flow.at(wave.from)) ? 0 : 1;
  }
  return cut;
}

// A wave that came from a pocket the party could not walk to left a Horde
// that could not be finished (S9, area 1:3 of the run sim).
// One test per objective and stage index, so each stays well inside the 5 s limit on a busy machine
for (const objective of ['horde', 'ritual'] as const) {
  for (const index of [0, 3, 8]) {
    it(`every wave of a ${objective} at index ${index} comes from a place the party can walk to`, () => {
      const cutOff: string[] = [];
      for (let seed = 1; seed <= 120; seed++) {
        if (countCutOffWaves(seed, index, objective) > 0) {
          cutOff.push(`${objective} ${seed}:${index}`);
        }
      }
      expect(cutOff).toEqual([]);
    });
  }
}

// Seeds 4 and 9 at index 8 laid props over the east edge, and their Hordes had
// waves standing in the sealed pocket before such a wave was moved
it('moves the waves of a Horde whose spawn points were sealed off', () => {
  expect(countCutOffWaves(4, 8, 'horde')).toBe(0);
  expect(countCutOffWaves(9, 8, 'horde')).toBe(0);
});
