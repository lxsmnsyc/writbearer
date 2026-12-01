import { describe, expect, it } from 'vitest';
import { BOSS_EFFECTS } from '../../src/content/area-effects/pools';
import { effectsOf } from '../../src/content/area-effects/run';
import { SOUL_CAP, reveal, soulShare } from '../../src/content/creditor';
import type { Offer } from '../../src/content/recruits';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import { RunStreams } from '../../src/core/seed';
import '../../src/game/captains';
import { buildTomb } from '../../src/game/game/areas';
import watchSim from '../../src/game/game/listeners';
import type GameState from '../../src/game/game/state';
import { breakSeal } from '../../src/game/game/tomb';
import { Pack } from '../../src/game/inventory';
import { type Rating, setRating } from '../../src/game/rating';
import { STAND_UP_TIME } from '../../src/sim/lives';
import Sim from '../../src/sim/sim';
import { DamageKind, Side } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';
import spendAll from '../support/build';

const stats = (u: Unit): number[] => [u.derived.maxHp, u.derived.atkMin, u.derived.atkMax];

function simAt(r: Rating): Sim {
  const sim = new Sim(1);
  setRating(sim, r);
  return sim;
}

describe('the Creditor at level 29 numbers', () => {
  it('spawns with doc 18 stats at rating 1', () => {
    const sim = simAt(1);
    const c = reveal(sim, spawnBearer(sim, 10, 10), 0).creditor;
    const d = c.derived;
    expect(d.maxHp).toBe(12300);
    expect(d.atkMin).toBe(83);
    expect(d.atkMax).toBe(98);
    expect(d.armor).toBe(60);
    expect(Math.abs(d.accuracy - 41)).toBeLessThanOrEqual(1);
    expect(Math.abs(d.evasion - 33)).toBeLessThanOrEqual(1);
  });

  it('cuts to 75% health and damage at rating 0', () => {
    const base = simAt(1);
    const plain = reveal(base, spawnBearer(base, 10, 10), 0).creditor;
    const sim = simAt(0);
    const cut = reveal(sim, spawnBearer(sim, 10, 10), 0).creditor;
    for (const [i, v] of stats(cut).entries()) {
      expect(Math.abs(v - stats(plain)[i] * 0.75)).toBeLessThanOrEqual(1);
    }
  });
});

describe('the soul curve', () => {
  it('follows 60% x (1 - 0.96^souls)', () => {
    expect(soulShare(0)).toBe(0);
    expect(Math.abs(soulShare(1) - 2.4)).toBeLessThan(0.1);
    // The doc rounds 20.1, 33.5 and 48.3 to whole points
    expect(soulShare(10)).toBeCloseTo(60 * (1 - 0.96 ** 10), 9);
    expect(Math.abs(soulShare(10) - 20)).toBeLessThan(0.5);
    expect(Math.abs(soulShare(20) - 33)).toBeLessThan(0.5);
    expect(Math.abs(soulShare(40) - 48)).toBeLessThan(0.5);
    expect(soulShare(200)).toBeLessThan(SOUL_CAP);
    // At 1000 souls the float rounds to the cap
    expect(soulShare(1000)).toBeLessThanOrEqual(SOUL_CAP);
  });

  it('raises the Creditor by the curve', () => {
    const sim = simAt(1);
    const plain = reveal(sim, spawnBearer(sim, 10, 10), 0).creditor;
    const sim2 = simAt(1);
    const fed = reveal(sim2, spawnBearer(sim2, 10, 10), 10).creditor;
    const ratio = fed.derived.maxHp / plain.derived.maxHp;
    expect(ratio).toBeGreaterThan(1.19);
    expect(ratio).toBeLessThan(1.21);
    expect(fed.hp).toBe(fed.derived.maxHp);
  });
});

// A run state just big enough for the listeners and the seal
function runOf(sim: Sim, bearer: Unit, rating: Rating): GameState {
  const g = {
    sim,
    bearer,
    rating,
    streams: new RunStreams('RETUNE'),
    stageIndex: 14,
    stage: null,
    finale: null,
    boss: null,
    slain: 0,
    souls: 0,
    over: false,
    shake: 0,
    keys: new Set<string>(),
    pack: new Pack(),
    hooks: {},
    bonus: null,
    labyrinthGold: null,
    compendium: { end: () => undefined, beat: () => undefined },
    say: () => undefined,
    select: () => undefined,
    openInventory: () => undefined,
    views: { snap: () => undefined },
    mercs: () => [...sim.units].filter((u) => u.side === Side.Party && u !== bearer),
  } as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
  g.stage = buildTomb(g);
  watchSim(g);
  return g;
}

function fell(sim: Sim, merc: Unit): void {
  const mite = spawnMonster(sim, 'mite', merc.x, merc.z);
  mite.hit(merc, { kind: DamageKind.True, fixed: 99999 });
  sim.units.delete(mite);
}

// The seal broken at the given rating, with one merc in the party
function sealed(rating: Rating): { g: GameState; sim: Sim; merc: Unit } {
  const sim = simAt(rating);
  const bearer = spawnBearer(sim, 0, 0);
  const merc = spawnMerc(sim, 'vanguard', 6, 1, 0);
  const g = runOf(sim, bearer, rating);
  const tomb = g.stage.tomb!;
  bearer.x = tomb.x;
  bearer.z = tomb.z;
  breakSeal(g);
  return { g, sim, merc };
}

describe('a fall in the tomb', () => {
  it('leaves a merc with no life down, adds a soul and changes no side', () => {
    const { g, sim, merc } = sealed(1);
    expect(g.finale).not.toBeNull();
    merc.lives = 0;
    const before = g.souls;
    fell(sim, merc);
    expect(g.souls).toBe(before + 1);
    sim.tick(STAND_UP_TIME * 3);
    expect(merc.alive).toBe(false);
    expect(merc.side).toBe(Side.Party);
    expect(g.finale!.creditor.side).toBe(Side.Monster);
  });
});

describe('the rating 7 effect', () => {
  it('gives the Creditor one boss-pool effect at rating 7 and none at 6', () => {
    const seven = sealed(7);
    const held = effectsOf(seven.sim).of(seven.g.finale!.creditor);
    expect(held).toHaveLength(1);
    expect(BOSS_EFFECTS.has(held[0])).toBe(true);
    const six = sealed(6);
    expect(six.g.stage.effects ?? []).toHaveLength(0);
    expect(effectsOf(six.sim).of(six.g.finale!.creditor)).toHaveLength(0);
  });
});

// Four level 29 mercs against the Creditor, with the souls the run fed it
function fight(seed: number, souls: number): boolean {
  const sim = new Sim(seed);
  sim.setFloor(30, 24);
  const bearer = spawnBearer(sim, 15, 12);
  const jobs: Offer['kind'][] = ['vanguard', 'ranger', 'cleric', 'ranger'];
  for (const [i, job] of jobs.entries()) {
    const m = spawnMerc(sim, job, 29, 13 + (i % 2) * 4, 10 + i);
    spendAll(m);
  }
  const r = reveal(sim, bearer, souls);
  sim.run(300, () => !r.creditor.alive || sim.living(Side.Party).length === 0);
  return !r.creditor.alive;
}

describe('the final fight', () => {
  const SEEDS = [1, 2, 3, 4, 5, 6];

  it('is won by a level 29 party with correct picks, with and without souls', () => {
    const results: string[] = [];
    for (const souls of [0, 20, 40]) {
      let wins = 0;
      for (const s of SEEDS) {
        wins += fight(s, souls) ? 1 : 0;
      }
      results.push(`${souls} souls: ${wins}/${SEEDS.length}`);
      expect(wins).toBeGreaterThanOrEqual(SEEDS.length / 2);
    }
    expect(results).toHaveLength(3);
  });
});
