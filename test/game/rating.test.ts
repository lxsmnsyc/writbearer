import { afterEach, describe, expect, it, vi } from 'vitest';
import { reveal } from '../../src/content/creditor';
import { JOBS } from '../../src/content/jobs';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import { RunStreams } from '../../src/core/seed';
import Director from '../../src/game/director';
import { shareLink } from '../../src/game/game/run';
import { rest } from '../../src/game/game/station';
import type GameState from '../../src/game/game/state';
import Hazards from '../../src/game/hazards';
import { OFFER_STREAM, queueOffers } from '../../src/game/offers';
import {
  DEFAULT_RATING,
  type Rating,
  parseRating,
  rulesFor,
  savedRating,
  setRating,
} from '../../src/game/rating';
import dropRocks from '../../src/game/rocks';
import type { Hazard } from '../../src/gen/stage';
import { spawnParty } from '../../src/game/stage';
import { generateStage } from '../../src/gen/stage';
import Sim from '../../src/sim/sim';
import type Unit from '../../src/sim/unit';
import { updateWarnings } from '../../src/sim/warning';
import { tierLines } from '../support/build';

const RATINGS: readonly Rating[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];

function simAt(r: Rating): Sim {
  const sim = new Sim(1);
  setRating(sim, r);
  return sim;
}

describe('rulesFor', () => {
  it('matches doc 18 for every rating', () => {
    const lives = [4, 3, 3, 2, 2, 1, 1, 1, 0];
    const trap = [0.25, 0.4, 0.4, 0.6, 0.6, 0.6, 0.6, 1, 1];
    const effects = [0, 0, 1, 1, 2, 2, 3, 3, 4];
    for (const r of RATINGS) {
      const rules = rulesFor(r);
      expect(rules.lives).toBe(lives[r]);
      expect(rules.trapShare).toBe(trap[r]);
      expect(rules.fightEffects).toBe(effects[r]);
      expect(rules.enemyScale).toBe(r === 0 ? 0.75 : 1);
      expect(rules.extraElite).toBe(r >= 3);
      expect(rules.offerCards).toBe(r >= 5 ? 2 : 3);
      expect(rules.extraEffects).toBe(r >= 6 ? 1 : 0);
      expect(rules.bossEffect).toBe(r >= 7);
      expect(rules.campHeal).toBe(r >= 7 ? 0.5 : 1);
      expect(rules.directorFloor).toBe(r === 8 ? 1 : null);
    }
  });

  it('reads a rating from a link or a save', () => {
    expect(parseRating('3')).toBe(3);
    expect(parseRating('0')).toBe(0);
    expect(parseRating('9')).toBeNull();
    expect(parseRating('x')).toBeNull();
    expect(parseRating(null)).toBeNull();
    expect(savedRating({})).toBe(DEFAULT_RATING);
    expect(savedRating({ rating: 5 })).toBe(5);
  });
});

describe('rating 0', () => {
  const stats = (u: Unit): number[] => [u.derived.maxHp, u.derived.atkMin, u.derived.atkMax];

  it('cuts a placed monster, a boss and the Creditor to 75%, and rating 1 changes nothing', () => {
    for (const kind of ['hollowed', 'hollowedSaint', 'creditor'] as const) {
      const base = stats(spawnMonster(simAt(1), kind, 5, 5));
      const cut = spawnMonster(simAt(0), kind, 5, 5);
      expect(cut.hp).toBe(cut.derived.maxHp);
      for (const [i, v] of stats(cut).entries()) {
        expect(Math.abs(v - base[i] * 0.75)).toBeLessThanOrEqual(1);
      }
    }
    const plain = spawnMonster(new Sim(1), 'hollowed', 5, 5);
    expect(stats(plain)).toEqual(stats(spawnMonster(simAt(1), 'hollowed', 5, 5)));
  });

  it('cuts the Creditor made by reveal', () => {
    const at = (r: Rating): number => {
      const sim = simAt(r);
      const bearer = spawnBearer(sim, 5, 5);
      return reveal(sim, bearer, 0).creditor.derived.maxHp;
    };
    expect(Math.abs(at(0) - at(1) * 0.75)).toBeLessThanOrEqual(1);
  });
});

// A spike under the bearer, struck once: the share of max health it took
function trapShare(r: Rating, kind: 'spikes' | 'arrows' | 'blade' | 'vent' | 'floor'): number {
  const stage = generateStage(new RNG(3), 5, {
    kind: 'combat',
    ahead: ['combat', 'camp'],
    objective: 'maze',
  });
  const found = stage.hazards!.find((h) => h.kind === 'spikes')!;
  stage.hazards = [{ ...found, kind, phase: 0 }];
  const sim = simAt(r);
  const bearer = spawnParty(sim, stage, []);
  bearer.x = found.x;
  bearer.z = found.z;
  const traps = new Hazards(stage);
  for (let t = 0; t < 400 && sim.warnings.length === 0; t++) {
    traps.update(sim, 0.05);
  }
  for (let t = 0; t < 40; t++) {
    updateWarnings(sim, 0.05);
  }
  return (bearer.derived.maxHp - bearer.hp) / bearer.derived.maxHp;
}

// A plate rock under the bearer: the share of max health it took
function rockShare(r: Rating): number {
  const sim = simAt(r);
  sim.setWorld([{ x0: 0, z0: 0, x1: 20, z1: 20 }]);
  const bearer = spawnBearer(sim, 5, 5);
  const plate = { kind: 'plate', x: 5, z: 5, phase: 0, period: 1 } as unknown as Hazard; // oxlint-disable-line typescript/no-unsafe-type-assertion
  const g = { sim, stage: { hazards: [plate], props: [] } } as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
  dropRocks(g);
  for (let t = 0; t < 40; t++) {
    updateWarnings(sim, 0.05);
  }
  return (bearer.derived.maxHp - bearer.hp) / bearer.derived.maxHp;
}

describe('traps by rating', () => {
  it('every trap deals the rating share: a plate rock takes 40% at 1 and a full-health unit dies at 7', () => {
    expect(rockShare(1)).toBeCloseTo(0.4, 1);
    expect(rockShare(7)).toBe(1);
    expect(trapShare(7, 'arrows')).toBe(1);
    expect(trapShare(1, 'arrows')).toBeCloseTo(0.4, 1);
  });

  it('a spike takes 25%, 40%, 60% and 100% of max health at ratings 0, 1, 3 and 7', () => {
    const want: [Rating, number][] = [
      [0, 0.25],
      [1, 0.4],
      [3, 0.6],
      [7, 1],
    ];
    for (const [r, share] of want) {
      expect(trapShare(r, 'spikes')).toBeCloseTo(share, 1);
    }
  });
});

const REAL = JOBS.vanguard.upgrades;

function stand(r: Rating): GameState {
  JOBS.vanguard.upgrades = tierLines(JOBS.vanguard.spells);
  const sim = simAt(r);
  const mercs = [spawnMerc(sim, 'vanguard', 5, 0, 0)];
  const g = {
    rating: r,
    offers: [],
    streams: new RunStreams('RATING'),
    mercs: () => mercs,
    say: () => {},
    itemsChanged: () => {},
  };
  return g as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
}

describe('offers by rating', () => {
  afterEach(() => {
    JOBS.vanguard.upgrades = REAL;
  });

  it('hold 3 cards below rating 5 and 2 from it', () => {
    for (const [r, cards] of [
      [4, 3],
      [5, 2],
      [8, 2],
    ] as const) {
      const g = stand(r);
      queueOffers(g, 'common', OFFER_STREAM.start);
      expect(g.offers[0].cards).toHaveLength(cards);
    }
  });
});

describe('Camps by rating', () => {
  function camp(r: Rating): { hp: number; max: number; mana: number; maxMana: number } {
    const sim = simAt(r);
    const bearer = spawnBearer(sim, 5, 5);
    const merc = spawnMerc(sim, 'vanguard', 5, 5, 5);
    merc.hp = 10;
    merc.mana = 0;
    const g = {
      rating: r,
      sim,
      bearer,
      objective: null,
      rested: false,
      say: () => {},
      stage: { rest: { x: 5, z: 5 } },
    };
    rest(g as unknown as GameState); // oxlint-disable-line typescript/no-unsafe-type-assertion
    return {
      hp: merc.hp,
      max: merc.derived.maxHp,
      mana: merc.mana,
      maxMana: merc.derived.maxMana,
    };
  }

  it('restore all below rating 7 and half of what is missing from it', () => {
    const full = camp(6);
    expect(full.hp).toBe(full.max);
    expect(full.mana).toBe(full.maxMana);
    const half = camp(7);
    expect(half.hp).toBe(10 + Math.ceil((half.max - 10) / 2));
    expect(half.mana).toBe(Math.ceil(half.maxMana / 2));
  });
});

describe('director floor', () => {
  it('never scales below 1 at rating 8', () => {
    const eased = (r: Rating): number => {
      const director = new Director(simAt(r), new RNG(3));
      director.standing = -1;
      return director.scale(false);
    };
    expect(eased(7)).toBeLessThan(1);
    expect(eased(8)).toBe(1);
  });
});

describe('the run link', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('carries the rating, and rating 1 adds nothing', () => {
    vi.stubGlobal('location', { origin: 'http://x', pathname: '/' });
    const link = (rating: Rating): string =>
      shareLink({ rating, endless: false, streams: { seed: 'ASHEN' } } as unknown as GameState); // oxlint-disable-line typescript/no-unsafe-type-assertion
    expect(link(3)).toBe('http://x/?seed=ASHEN&rating=3');
    expect(link(1)).toBe('http://x/?seed=ASHEN');
    expect(parseRating(new URLSearchParams('seed=A&rating=3').get('rating'))).toBe(3);
  });
});
