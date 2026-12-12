import { beforeAll, describe, expect, it } from 'vitest';
import RNG from '../../src/core/rng';
import { BOSS_LOOK, ENCOUNTERS, encounterById } from '../../src/gen/encounters';
import type { EncounterDef } from '../../src/gen/encounters';
import { layOut } from '../../src/gen/fields';
import { AREAS_PER_LAYER } from '../../src/gen/layers';
import { type Stage, generateStage, navFor } from '../../src/gen/stage';
import { GROUND } from '../../src/gen/stage/ground';
import { coverOf, decorOf } from '../../src/gen/stage/looks';
import type { AreaPlan } from '../../src/gen/stage/types';
import Nav, { type Spot } from '../../src/sim/nav';

const SEEDS = Array.from({ length: 24 }, (_, i) => i + 1);
const ALL = ENCOUNTERS.flat();

const indexOf = (phase: number): number => phase * AREAS_PER_LAYER + 2;

// Stages are generated once per file and shared by the tests, as generating them is the whole cost
const MADE = new Map<string, Stage>();

const makeArea = (def: EncounterDef, seed: number, objective: AreaPlan['objective']): Stage =>
  generateStage(new RNG(seed), indexOf(def.phase), {
    kind: 'combat',
    ahead: ['combat', 'camp'],
    sides: ['north', 'east'],
    biome: def.phase,
    encounter: def.id,
    objective,
  });

const areaOf = (
  def: EncounterDef,
  seed: number,
  objective: AreaPlan['objective'] = 'hunt',
): Stage => {
  const key = `${def.id} ${seed} ${objective}`;
  let stage = MADE.get(key);
  if (stage === undefined) {
    stage = makeArea(def, seed, objective);
    MADE.set(key, stage);
  }
  return stage;
};

const reaches = (nav: Nav, from: Spot, to: Spot, near = 1.5): boolean => {
  const end = nav.path(from, to).at(-1);
  return end !== undefined && Math.hypot(end.x - to.x, end.z - to.z) < near;
};

const countOf = (stage: Stage, kind: 'water' | 'embers'): number =>
  (stage.patches ?? []).filter((p) => p.kind === kind).length;

// Every place the entrance must reach: exits, sigils, rites, chests, keys, and the vault's door.
const placesOf = (stage: Stage): Spot[] => [
  ...stage.exits,
  ...stage.sigils,
  ...(stage.rites ?? []),
  ...stage.props.filter((p) => p.kind === 'chest' || p.kind === 'key'),
  ...(stage.vault ? [stage.vault.door] : []),
];

function expectReached(stage: Stage, label: string): void {
  const nav = navFor(stage);
  for (const place of placesOf(stage)) {
    expect(reaches(nav, stage.entrance, place, 2), `${label} ${place.x},${place.z}`).toBe(true);
  }
}

describe('encounter looks', () => {
  // Warm the shared stages here, where the hook timeout is long, not in the first test
  beforeAll(() => {
    for (const def of ALL) {
      for (const seed of SEEDS) {
        areaOf(def, seed);
      }
      for (const objective of def.objectives) {
        for (const seed of SEEDS.slice(0, 10)) {
          areaOf(def, seed, objective);
        }
      }
    }
  }, 120_000);

  it('lays each of the 32 encounters with its layout and patch counts', () => {
    expect(ALL).toHaveLength(32);
    for (const def of ALL) {
      const { look } = def;
      const row = { ...GROUND[def.phase], ...look.patches };
      const seen = { water: 0, embers: 0, blossom: 0 };
      for (const seed of SEEDS) {
        const stage = areaOf(def, seed);
        expect(stage.layout, def.id).toBe(look.layout);
        expect(stage.encounter, def.id).toBe(def.id);
        const water = countOf(stage, 'water');
        const embers = countOf(stage, 'embers');
        const blossom = stage.props.filter((p) => p.kind === 'blossom').length;
        for (const [n, [least, most]] of [
          [water, row.water],
          [embers, row.embers],
          [blossom, row.blossoms],
        ] as const) {
          expect(n, def.id).toBeGreaterThanOrEqual(least);
          expect(n, def.id).toBeLessThanOrEqual(most);
        }
        seen.water += water;
        seen.embers += embers;
        seen.blossom += blossom;
      }
      // A range that asks for patches gets them over the seeds
      expect(seen.water > 0, def.id).toBe(row.water[1] > 0);
      expect(seen.embers > 0, def.id).toBe(row.embers[1] > 0);
      expect(seen.blossom > 0, def.id).toBe(row.blossoms[1] > 0);
    }
  });

  it('puts the look’s scenery in the field', () => {
    for (const def of ALL) {
      const kinds = new Set<string>();
      let chasm = 0;
      for (const seed of SEEDS) {
        const stage = areaOf(def, seed);
        for (const p of stage.props) {
          kinds.add(p.kind);
        }
        chasm += stage.chasm?.length ?? 0;
      }
      for (const kind of def.look.props) {
        if (kind === 'pit') {
          expect(chasm, def.id).toBeGreaterThan(0);
        } else {
          expect(kinds.has(kind), `${def.id} ${kind}`).toBe(true);
        }
      }
    }
  });

  // One test per phase, so each stays well inside the 5 s limit on a busy machine
  for (const [phase, defs] of ENCOUNTERS.entries()) {
    it(`reaches every place of every objective the encounters of phase ${phase} list`, () => {
      for (const def of defs) {
        for (const objective of def.objectives) {
          for (const seed of SEEDS.slice(0, 10)) {
            const stage = areaOf(def, seed, objective);
            expect(placesOf(stage).length, def.id).toBeGreaterThan(0);
            expectReached(stage, `${def.id} ${objective} ${seed}`);
          }
        }
      }
    });
  }

  it('reaches every place around burial pits, over many seeds', () => {
    for (const def of ALL.filter((d) => d.look.props.includes('pit'))) {
      for (const seed of SEEDS) {
        expectReached(areaOf(def, seed), `${def.id} ${seed}`);
      }
    }
  });
});

describe('ruins', () => {
  const size = 50;
  const keep = [
    { x: 2.5, z: 11, r: 5 },
    { x: 38, z: 25, r: 3.5 },
  ];

  it('lays shells with one or two gaps and no wall in a kept circle', () => {
    for (const seed of SEEDS) {
      for (const density of [undefined, 'open'] as const) {
        const out = layOut(new RNG(seed), 'ruins', size, keep, density);
        expect(out.walls.length).toBeGreaterThan(0);
        expect(out.gaps.length).toBeGreaterThan(0);
        for (const w of out.walls) {
          for (const k of keep) {
            expect(Math.hypot(w.x - k.x, w.z - k.z)).toBeGreaterThan(k.r);
          }
        }
      }
    }
  });

  it('opens more ground with the open density', () => {
    let tight = 0;
    let open = 0;
    for (const seed of SEEDS) {
      tight += layOut(new RNG(seed), 'ruins', size, keep).walls.length;
      open += layOut(new RNG(seed), 'ruins', size, keep, 'open').walls.length;
    }
    expect(open).toBeLessThan(tight);
  });

  it('reaches every gap from the entrance', () => {
    for (const seed of SEEDS) {
      const out = layOut(new RNG(seed), 'ruins', size, keep);
      const nav = new Nav(
        size,
        size,
        out.walls.map((w) => ({ ...w, r: 0.5 })),
      );
      for (const gap of out.gaps) {
        expect(nav.walkable(gap.x, gap.z), `seed ${seed}`).toBe(true);
        expect(reaches(nav, keep[0], gap), `seed ${seed}`).toBe(true);
      }
    }
  });

  it('reaches every exit of a Ruins field', () => {
    const ruined = ALL.filter((d) => d.look.layout === 'ruins');
    expect(ruined).toHaveLength(8);
    for (const def of ruined) {
      for (const seed of SEEDS) {
        const stage = areaOf(def, seed);
        const nav = navFor(stage);
        for (const exit of stage.exits) {
          expect(reaches(nav, stage.entrance, exit, 2), `${def.id} ${seed}`).toBe(true);
        }
      }
    }
  });
});

describe('looks of other areas', () => {
  it('gives a boss field the look of its BOSS_LOOK encounter', () => {
    for (const [boss, id] of Object.entries(BOSS_LOOK)) {
      const def = encounterById(id);
      const kinds = new Set<string>();
      for (const seed of SEEDS) {
        const stage = generateStage(new RNG(seed), indexOf(def.phase), {
          kind: 'boss',
          ahead: [],
          boss,
          biome: def.phase,
        });
        expectReached(stage, `${boss} ${seed}`);
        for (const p of stage.props) {
          kinds.add(p.kind);
        }
      }
      // The cover of the look, not another layer's, and its other scenery
      const cover = coverOf(def.look, def.phase);
      expect(kinds.has(cover), `${boss} ${cover}`).toBe(true);
      for (const kind of decorOf(def.look).filter((k) => k !== cover && k !== 'rubble')) {
        expect(kinds.has(kind), `${boss} ${kind}`).toBe(true);
      }
    }
  });

  it('gives a Camp the cover of its phase’s first encounter', () => {
    for (const [phase, defs] of ENCOUNTERS.entries()) {
      const cover = coverOf(defs[0].look, phase);
      const kinds = new Set<string>();
      for (const seed of SEEDS) {
        const stage = generateStage(new RNG(seed), indexOf(phase), {
          kind: 'camp',
          ahead: ['combat'],
          biome: phase,
        });
        for (const p of stage.props) {
          kinds.add(p.kind);
        }
      }
      expect(kinds.has(cover), `phase ${phase} ${cover}`).toBe(true);
    }
  });

  it('keeps the look of an area with no encounter', () => {
    const a = generateStage(new RNG(5), indexOf(0), { kind: 'combat', ahead: ['combat'] });
    const b = generateStage(new RNG(5), indexOf(0), { kind: 'combat', ahead: ['combat'] });
    expect(a).toEqual(b);
    expect(a.layout).toBe('grove');
    expect(a.encounter).toBeUndefined();
  });
});
