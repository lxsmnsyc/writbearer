import { describe, expect, it } from 'vitest';
import RNG from '../../src/core/rng';
import { setRating } from '../../src/game/rating';
import dropRocks from '../../src/game/rocks';
import { enterStage, spawnParty } from '../../src/game/stage';
import { ENCOUNTERS } from '../../src/gen/encounters';
import type { EncounterId } from '../../src/gen/encounters/types';
import { type Stage, generateStage } from '../../src/gen/stage';
import Sim from '../../src/sim/sim';
import { updateWarnings } from '../../src/sim/warning';

const STONE: readonly string[] = [
  'cliffTerraces',
  'chasmBridges',
  'emberKilns',
  'barracks',
  'armory',
  'throneHalls',
  'royalCrypts',
  'reliquary',
];
const SEEDS = Array.from({ length: 24 }, (_, i) => i + 1);

function stageOf(id: EncounterId, phase: number, seed: number): Stage {
  return generateStage(new RNG(seed), phase * 8 + 2, {
    kind: 'combat',
    ahead: ['combat', 'camp'],
    sides: ['north', 'east'],
    biome: phase,
    encounter: id,
    objective: 'hunt',
  });
}

// How many of the seeds' stages hold a trap field
function countFields(id: EncounterId, phase: number): number {
  let fields = 0;
  for (const seed of SEEDS) {
    const stage = stageOf(id, phase, seed);
    if ((stage.hazards ?? []).some((h) => h.kind === 'plate')) {
      fields++;
    }
  }
  return fields;
}

describe('trap field gate', () => {
  it('rolls a field in about 45% of fights in the stone encounters', { timeout: 120000 }, () => {
    let fields = 0;
    let total = 0;
    for (const defs of ENCOUNTERS) {
      for (const def of defs) {
        if (STONE.includes(def.id)) {
          fields += countFields(def.id, def.phase);
          total += SEEDS.length;
        }
      }
    }
    expect(total).toBe(8 * SEEDS.length);
    expect(fields / total).toBeGreaterThan(0.25);
    expect(fields / total).toBeLessThan(0.6);
  });

  it('rolls no field in any other encounter', { timeout: 120000 }, () => {
    for (const defs of ENCOUNTERS) {
      for (const def of defs) {
        if (!STONE.includes(def.id)) {
          expect(countFields(def.id, def.phase), def.id).toBe(0);
        }
      }
    }
  });
});

// Steps the bearer on a plate and returns the share of max health lost.
function stepOnPlate(rating: 1 | 7): number {
  for (const seed of SEEDS) {
    const stage = stageOf('throneHalls', 3, seed);
    const plate = (stage.hazards ?? []).find((h) => h.kind === 'plate');
    if (!plate) {
      continue;
    }
    const sim = new Sim(1);
    setRating(sim, rating);
    enterStage(sim, stage);
    const bearer = spawnParty(sim, stage, []);
    bearer.derived.maxHp = 1000;
    bearer.hp = 1000;
    bearer.x = plate.x;
    bearer.z = plate.z;
    dropRocks({ stage, sim });
    for (let t = 0; t < 60; t++) {
      updateWarnings(sim, 0.05);
    }
    return (1000 - bearer.hp) / 1000;
  }
  throw new Error('no trap field found');
}

describe('plate damage', () => {
  it('takes 40% of max health at rating 1 and 100% at rating 7', () => {
    expect(stepOnPlate(1)).toBeCloseTo(0.4, 5);
    expect(stepOnPlate(7)).toBeCloseTo(1, 5);
  });
});
