import { beforeAll, describe, expect, it } from 'vitest';
import RNG from '../../src/core/rng';
import { type MonsterKind, isBuilt } from '../../src/content/roster';
import {
  BOSS_LOOK,
  ENCOUNTERS,
  type EncounterId,
  encounterById,
  pairOf,
} from '../../src/gen/encounters';
import { AREAS_PER_LAYER, columnOf } from '../../src/gen/layers';
import { generateStage } from '../../src/gen/stage';
import { areaBudget } from '../../src/gen/stage/budget';
import { pairFor } from '../../src/gen/stage/factions';
import { largeCount } from '../../src/gen/stage/packs';
import { THREAT, threatOf } from '../../src/gen/stage/threat';
import type { AreaPlan, Stage } from '../../src/gen/stage/types';

const SEEDS = [1, 2, 3, 4, 5];
const built = isBuilt;

// A fight of an encounter at a column of its phase. Stages are generated once per
// file and shared by the tests, as generating them is the whole cost of the file.
const MADE = new Map<string, Stage>();

function fightAt(
  seed: number,
  phase: number,
  column: number,
  id: AreaPlan['encounter'],
  extra: Partial<AreaPlan> = {},
): Stage {
  const key = `${seed} ${phase} ${column} ${id} ${extra.kind ?? 'combat'} ${extra.objective ?? ''} ${(extra.effects ?? []).join()}`;
  let stage = MADE.get(key);
  if (stage === undefined) {
    stage = makeFight(seed, phase, column, id, extra);
    MADE.set(key, stage);
  }
  return stage;
}

function makeFight(
  seed: number,
  phase: number,
  column: number,
  id: AreaPlan['encounter'],
  extra: Partial<AreaPlan> = {},
): Stage {
  const index = phase * AREAS_PER_LAYER + column - 1;
  const plan: AreaPlan = { kind: 'combat', ahead: ['combat'], encounter: id, ...extra };
  return generateStage(new RNG(seed * 1000 + index), index, plan);
}

// The columns a phase's fights lie in
const COLUMNS = [1, 2, 3, 4];

describe('areaBudget', () => {
  it('is 24 at column 1 and 42 at column 4 of every phase', () => {
    for (let phase = 0; phase < 3; phase++) {
      expect(areaBudget(phase * AREAS_PER_LAYER, false)).toBe(24);
      expect(areaBudget(phase * AREAS_PER_LAYER + 3, false)).toBe(42);
      expect(areaBudget(phase * AREAS_PER_LAYER + 3, true)).toBeCloseTo(58.8);
    }
  });
});

// Every encounter at every column of its phase and a few seeds
function* cases(): Generator<{ phase: number; column: number; seed: number; id: EncounterId }> {
  for (const [phase, defs] of ENCOUNTERS.entries()) {
    for (const def of defs) {
      for (const column of COLUMNS) {
        for (const seed of SEEDS) {
          yield { phase, column, seed, id: def.id };
        }
      }
    }
  }
}

function checkPacks(stage: Stage, large: MonsterKind, small: MonsterKind, elite: boolean): void {
  const larges = stage.packs.filter((p) => p.large !== undefined);
  for (const pack of stage.packs) {
    for (const k of pack.kinds) {
      expect([large, small]).toContain(k);
    }
    if (pack.large === undefined) {
      expect(pack.kinds.every((k) => k === small)).toBe(true);
    } else {
      expect(pack.kinds[pack.large]).toBe(large);
      expect(pack.kinds.filter((k) => k === large)).toHaveLength(1);
      expect(pack.kinds.length - 1).toBeGreaterThanOrEqual(2);
      expect(pack.kinds.length - 1).toBeLessThanOrEqual(4);
    }
  }
  expect(larges).toHaveLength(largeCount(columnOf(stage.index), elite));
}

describe('pair packs', () => {
  // Warm the shared stages here, where the hook timeout is long, not in the first test
  beforeAll(() => {
    for (const { phase, column, seed, id } of cases()) {
      for (const kind of ['combat', 'elite'] as const) {
        fightAt(seed, phase, column, id, { kind });
      }
      fightAt(seed, phase, column, id, { objective: 'hunt' });
    }
  }, 120_000);

  it('holds only the pair, in large packs of 1 large and 2 to 4 small', () => {
    for (const { phase, column, seed, id } of cases()) {
      const { large, small } = pairOf(encounterById(id), built);
      for (const kind of ['combat', 'elite'] as const) {
        checkPacks(fightAt(seed, phase, column, id, { kind }), large, small, kind === 'elite');
      }
    }
  });

  it('counts 2, 3 and 4 large packs by column, and one more in an Elite area', () => {
    expect([1, 2, 3, 4, 5, 6, 7].map((c) => largeCount(c, false))).toEqual([2, 2, 3, 3, 3, 4, 4]);
    expect(largeCount(1, true)).toBe(3);
    expect(largeCount(7, true)).toBe(5);
  });

  it('sizes swarms by the small monster threat, a quarter more when Crowded', () => {
    const id = 'burnedVillage';
    expect(THREAT[pairFor(id)!.small]).toBe(1);
    for (const seed of SEEDS) {
      const plain = fightAt(seed, 0, 3, id).packs.filter((p) => p.large === undefined);
      const crowded = fightAt(seed, 0, 3, id, { effects: ['crowded'] }).packs.filter(
        (p) => p.large === undefined,
      );
      for (const p of plain) {
        expect(p.kinds.length).toBeGreaterThanOrEqual(6);
        expect(p.kinds.length).toBeLessThanOrEqual(12);
      }
      for (const p of crowded) {
        expect(p.kinds.length).toBeGreaterThanOrEqual(8);
        expect(p.kinds.length).toBeLessThanOrEqual(15);
      }
    }
  });

  it('costs 8 for the large monster, its own threat otherwise', () => {
    expect(threatOf('bloat', 'bloat')).toBe(8);
    expect(threatOf('bloat', 'husk')).toBe(THREAT.bloat);
    expect(threatOf('mite')).toBe(THREAT.mite);
  });

  it('never makes a small monster an elite, and the lair elite from column 4', () => {
    for (const { phase, column, seed, id } of cases()) {
      const { large } = pairOf(encounterById(id), built);
      for (const objective of [undefined, 'hunt' as const]) {
        const stage = fightAt(seed, phase, column, id, { objective });
        for (const pack of stage.packs) {
          expect(pack.elite < 0 || pack.kinds[pack.elite] === large).toBe(true);
        }
        expect(stage.packs[1].large).toBe(0);
        expect(stage.packs[1].elite >= 0).toBe(column >= 4);
      }
      expect(fightAt(seed, phase, column, id, { kind: 'elite' }).packs[1].elite).toBe(0);
    }
  });

  it('rolls no modifier on the lair elite', () => {
    const stage = fightAt(1, 1, 4, 'siegeLines');
    expect(stage.packs[1]).not.toHaveProperty('affixes');
  });

  it('keeps an area with no encounter on the layer faction packs', () => {
    const stage = generateStage(new RNG(7), 3, { kind: 'combat', ahead: ['combat'] });
    expect(stage.encounter).toBeUndefined();
    expect(stage.packs.length).toBeGreaterThan(2);
    expect(stage.packs.some((p) => p.large !== undefined)).toBe(false);
  });
});

describe('boss field strays', () => {
  it('are swarms of the small monster of the boss look', () => {
    for (const [boss, id] of Object.entries(BOSS_LOOK)) {
      const small = pairOf(encounterById(id), built).small;
      for (const seed of SEEDS) {
        const stage = generateStage(new RNG(seed), AREAS_PER_LAYER - 1, {
          kind: 'boss',
          ahead: ['down'],
          boss,
        });
        expect(stage.packs).toHaveLength(2);
        for (const pack of stage.packs) {
          expect(pack.kinds.every((k: MonsterKind) => k === small)).toBe(true);
        }
      }
    }
  });
});

describe('columns', () => {
  it('restart every phase', () => {
    expect(columnOf(AREAS_PER_LAYER)).toBe(1);
  });
});
