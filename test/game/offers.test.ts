import { afterEach, describe, expect, it } from 'vitest';
import { JOBS } from '../../src/content/jobs';
import { spawnMerc } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import { RunStreams } from '../../src/core/seed';
import { AREAS_PER_LAYER, typicalLevel } from '../../src/gen/layers';
import { generateLayerMap } from '../../src/gen/graph';
import { checkBoss, checkObjective } from '../../src/game/game/fight';
import { markEntry } from '../../src/sim/progress';

import { LabyrinthGold } from '../../src/game/bonus';
import { spoilsOf } from '../../src/game/game/rewards';
import { pickCard } from '../../src/game/game/station';
import type GameState from '../../src/game/game/state';
import {
  OFFER_STREAM,
  type UpgradeOffer,
  clearTier,
  loadOffers,
  offersFor,
  queueOffers,
} from '../../src/game/offers';
import { RARITIES, type Rarity } from '../../src/sim/rarity';
import { TIER_CARDS, type Tier, countOf, tierOf, upgradeById } from '../../src/sim/builds';
import Sim from '../../src/sim/sim';
import type Unit from '../../src/sim/unit';
import { tierLines } from '../support/build';

// The Vanguard's own upgrades, put back after each test
const REAL = JOBS.vanguard.upgrades;

// Vanguards with lines of all three tiers standing in for the job's
function party(n: number): Unit[] {
  JOBS.vanguard.upgrades = tierLines(JOBS.vanguard.spells);
  const sim = new Sim(1);
  return Array.from({ length: n }, () => spawnMerc(sim, 'vanguard', 5, 0, 0));
}

// Just what queueOffers, checkBoss and pickCard read and change
function stand(mercs: Unit[], stageIndex = 0, kind = 'boss'): GameState {
  const g = {
    offers: [] as UpgradeOffer[],
    offeredAt: -1,
    stageIndex,
    stage: { exits: [] },
    regionKeys: 0,
    streams: new RunStreams('OFFERS'),
    saving: false,
    over: false,
    boss: { alive: false },
    bearer: { alive: true },
    node: { column: 0, row: 0 },
    map: { columns: [[{ kind }]] },
    mercs: () => mercs,
    say: () => {},
    itemsChanged: () => {},
    effects: { levelUp: () => {} },
    hooks: {},
  };
  return g as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
}

// A stand-in that also holds what checkObjective, layChest and reportArea read
function field(mercs: Unit[], kind: string): GameState {
  const g = stand(mercs, 0, 'combat');
  Object.assign(g, {
    objective: {
      done: false,
      failed: false,
      kind: 'hunt',
      hidden: () => false,
      update: () => true,
    },
    bonus: null,
    bonusMet: null,
    prize: 'gold',
    shake: 0,
    views: { snap: () => {} },
    director: { endArea: () => {} },
    pack: { items: [] },
    sim: { living: () => [], units: [], obstacles: [], setWorld: () => {}, floor: null },
    // No exit to a fork room: a save from before pays at the clear
    stage: { kind, reward: { x: 1, z: 1 }, props: [], exits: [] },
    scatter: () => {},
  });
  return g;
}

const tiers = (g: GameState): Tier[] => g.offers.map((o) => o.tier);

describe('upgrade offers', () => {
  afterEach(() => {
    JOBS.vanguard.upgrades = REAL;
  });

  it('offers each living merc 3 commons for a cleared Fight area', () => {
    const mercs = party(3);
    mercs[1].alive = false;
    const offers = offersFor(mercs, clearTier('combat'), new RNG(7));
    expect(offers.map((o) => o.merc)).toEqual([0, 2]);
    for (const offer of offers) {
      expect(offer.tier).toBe('common');
      expect(offer.cards).toHaveLength(TIER_CARDS);
      for (const card of offer.cards) {
        expect(card.rarity).toBeDefined();
        for (const id of card.lines) {
          expect(tierOf(upgradeById(id)!)).toBe('common');
        }
      }
    }
  });

  it('gives an Elite area and a Labyrinth a shifted offer, a Vault an unshifted one', () => {
    expect(clearTier('elite')).toBe('elite');
    expect(clearTier('labyrinth')).toBe('elite');
    expect(clearTier('combat')).toBe('common');
    // The same seed rolls the same rarities, one step higher
    const mercs = party(1);
    const [plain] = offersFor(mercs, 'common', new RNG(1));
    const [shifted] = offersFor(mercs, 'elite', new RNG(1));
    const up = (r: Rarity | undefined): number => (r ? RARITIES.indexOf(r) + 1 : 0);
    expect(shifted.cards.map((c) => RARITIES.indexOf(c.rarity!))).toEqual(
      plain.cards.map((c) => Math.min(7, up(c.rarity))),
    );
  });

  it('gives a cleared Labyrinth area the elite offer, 2 levels and its bonus gold', () => {
    const gold = (
      down: boolean,
      trapped: boolean,
    ): { tiers: Tier[]; levels: number; gold: number } => {
      const mercs = party(2);
      for (const m of mercs) {
        markEntry(m);
      }
      const before = mercs[0].level;
      const g = field(mercs, 'labyrinth');
      const labyrinth = new LabyrinthGold();
      if (down) {
        labyrinth.lost();
      }
      if (trapped) {
        labyrinth.struck();
      }
      let paid = 0;
      Object.assign(g, {
        objective: {
          done: false,
          failed: false,
          kind: 'labyrinth',
          hidden: () => false,
          update: () => true,
        },
        labyrinthGold: labyrinth,
        scatter: (piles: { quantity: number }[]) => {
          paid = piles[0].quantity;
        },
      });
      checkObjective(g);
      return { tiers: tiers(g), levels: mercs[0].level - before, gold: paid };
    };
    const clean = gold(false, false);
    expect(clean.tiers).toEqual(['elite', 'elite']);
    expect(clean.levels).toBe(2);
    const down = gold(true, false);
    const trapped = gold(false, true);
    const both = gold(true, true);
    // +50% for no merc down, +25% for no trap hit, of the same road gold
    expect(clean.gold).toBeGreaterThan(both.gold);
    expect(clean.gold / both.gold).toBeCloseTo(1.75, 1);
    expect(trapped.gold / both.gold).toBeCloseTo(1.5, 1);
    expect(down.gold / both.gold).toBeCloseTo(1.25, 1);
    expect(down.levels).toBe(2);
  });

  it('adds the bonus to a Labyrinth chest’s gold and not to a normal fight’s', () => {
    const paid = (kind: string, labyrinth: LabyrinthGold | null): number => {
      const mercs = party(1);
      markEntry(mercs[0]);
      const g = field(mercs, kind);
      let gold = 0;
      Object.assign(g, {
        labyrinthGold: labyrinth,
        scatter: (piles: { quantity: number }[]) => {
          gold = piles[0].quantity;
        },
      });
      checkObjective(g);
      return gold;
    };
    const normal = paid('combat', null);
    const spoiled = new LabyrinthGold();
    spoiled.lost();
    spoiled.struck();
    // A Labyrinth with both lost pays what a normal fight does; a clean one pays 75% more
    expect(paid('labyrinth', spoiled)).toBe(normal);
    expect(paid('labyrinth', new LabyrinthGold())).toBe(Math.round(normal * 1.75));
  });

  it('draws the same offers for the same seed', () => {
    expect(offersFor(party(2), 'common', new RNG(3))).toEqual(
      offersFor(party(2), 'common', new RNG(3)),
    );
  });

  it('offers a covenant at the run start, for each living merc', () => {
    const mercs = party(2);
    mercs[0].alive = false;
    const g = stand(mercs);
    queueOffers(g, 'covenant', OFFER_STREAM.start);
    expect(g.offers).toHaveLength(1);
    expect(g.offers[0].merc).toBe(1);
    expect(
      g.offers[0].cards.every((c) =>
        c.lines.every((id) => tierOf(upgradeById(id)!) === 'covenant'),
      ),
    ).toBe(true);
  });

  it('offers covenants for the boss of phases 1 and 2, and none after', () => {
    for (const layer of [0, 1]) {
      const g = stand(party(2), layer * AREAS_PER_LAYER + AREAS_PER_LAYER - 1);
      checkBoss(g);
      expect(tiers(g)).toEqual(['covenant', 'covenant']);
      // Checking again pays nothing more
      checkBoss(g);
      expect(g.offers).toHaveLength(2);
    }
    for (const layer of [2]) {
      const g = stand(party(2), layer * AREAS_PER_LAYER + AREAS_PER_LAYER - 1);
      checkBoss(g);
      expect(g.offers).toHaveLength(0);
    }
  });

  it('waits for the boss to fall, and gives nothing for an ordinary area', () => {
    const alive = stand(party(1));
    alive.boss = { alive: true } as unknown as GameState['boss']; // oxlint-disable-line typescript/no-unsafe-type-assertion
    checkBoss(alive);
    expect(alive.offers).toHaveLength(0);
    const plain = stand(party(1), 0, 'combat');
    checkBoss(plain);
    expect(plain.offers).toHaveLength(0);
  });

  it('gives a dead merc no offer, and refuses a card for one who died since', () => {
    const mercs = party(1);
    const g = stand(mercs);
    queueOffers(g, 'common', OFFER_STREAM.clear);
    mercs[0].alive = false;
    expect(pickCard(g, 0)).toBe('That merc is gone.');
    expect(offersFor(mercs, 'common', new RNG(1))).toEqual([]);
  });

  it('sets the picked upgrade on the merc, and the offers go one after another', () => {
    const mercs = party(2);
    const g = stand(mercs);
    queueOffers(g, 'common', OFFER_STREAM.clear);
    const first = g.offers[0].cards[0];
    expect(pickCard(g, 0)).toBeNull();
    expect(g.offers).toHaveLength(1);
    expect(countOf(mercs[0], first.lines[0])).toBeGreaterThanOrEqual(1);
    expect(mercs[1].upgrades.size).toBe(0);
    expect(pickCard(g, 0)).toBeNull();
    expect(g.offers).toHaveLength(0);
  });

  it('keeps an open queue through a save and load', () => {
    const mercs = party(2);
    const g = stand(mercs);
    queueOffers(g, 'elite', OFFER_STREAM.clear);
    const loaded = loadOffers(structuredClone(g.offers), mercs);
    expect(loaded).toEqual(g.offers);
    // A card gone since, and an offer of the old shape, are dropped
    const old = [{ title: 'x', cards: [{ merc: 0, upgrade: 'no-such' }] }];
    expect(loadOffers(old as unknown as UpgradeOffer[], mercs)).toEqual([]); // oxlint-disable-line typescript/no-unsafe-type-assertion
    const gone = [{ ...g.offers[0], cards: [{ spell: 'crush', lines: ['no-such'] }] }];
    expect(loadOffers(gone, mercs)).toEqual([]);
  });

  it('loads an offer saved with the old legendary tier as a covenant', () => {
    const mercs = party(2);
    const g = stand(mercs);
    queueOffers(g, 'covenant', OFFER_STREAM.clear);
    const old = structuredClone(g.offers).map((o) => ({ ...o, tier: 'legendary' }));
    const loaded = loadOffers(old as unknown as UpgradeOffer[], mercs); // oxlint-disable-line typescript/no-unsafe-type-assertion
    expect(loaded).toEqual(g.offers);
    expect(loaded[0].tier).toBe('covenant');
  });

  it('loads a card id saved before the rarities as a common or a rare card', () => {
    const mercs = party(1);
    const g = stand(mercs);
    queueOffers(g, 'common', OFFER_STREAM.clear);
    const lines = JOBS.vanguard.upgrades.filter((u) => tierOf(u) !== 'covenant');
    const [common] = lines.filter((u) => tierOf(u) === 'common');
    const [elite] = lines.filter((u) => tierOf(u) === 'elite');
    const old = [{ title: 'x', tier: 'common', merc: 0, cards: [common.id, elite.id] }];
    const [loaded] = loadOffers(old as unknown as UpgradeOffer[], mercs); // oxlint-disable-line typescript/no-unsafe-type-assertion
    expect(loaded.cards.map((c) => c.rarity)).toEqual(['common', 'rare']);
  });

  it('offers the Vanguard’s own built commons', () => {
    JOBS.vanguard.upgrades = REAL;
    const mercs = [spawnMerc(new Sim(1), 'vanguard', 5, 0, 0)];
    const offers = offersFor(mercs, 'elite', new RNG(4));
    for (const offer of offers) {
      expect(offer.cards.length).toBeGreaterThan(0);
    }
  });

  describe('clearing an area', () => {
    it('offers a common for a Fight area and an elite for an Elite area, then lays the chest', () => {
      for (const [kind, tier] of [
        ['combat', 'common'],
        ['elite', 'elite'],
      ] as const) {
        const g = field(party(2), kind);
        checkObjective(g);
        expect(tiers(g)).toEqual([tier, tier]);
        expect(g.stage.props.some((p) => p.kind === 'chest')).toBe(true);
      }
    });

    it('pays an Elite area’s gold as a Fight area’s', () => {
      // The chest's gold pile is the first item
      const gold = (kind: string): number => {
        const g = { sim: new Sim(1), mercs: () => [], stage: { kind } };
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion
        return spoilsOf(g as unknown as GameState, 'gold', new RNG(5), 6, false)[0].quantity;
      };
      expect(gold('elite')).toBe(gold('combat'));
    });

    it('draws no new offers when a loaded area is cleared again', () => {
      const mercs = party(2);
      const g = field(mercs, 'combat');
      checkObjective(g);
      const first = structuredClone(g.offers);
      // The entrance save holds no offers, so a load starts with none
      g.offers = loadOffers([], mercs);
      expect(g.offers).toEqual([]);
      g.objective = field(mercs, 'combat').objective;
      checkObjective(g);
      expect(g.offers).toEqual(first);
    });
  });

  it('puts no Mastery reward on any road over 200 seeds', () => {
    for (let seed = 1; seed <= 200; seed++) {
      for (const node of generateLayerMap(new RNG(seed)).columns.flat()) {
        expect(node.reward).not.toBe('mastery');
      }
    }
  });

  it('reads a party on the level curve as 0 ahead, though kills paid levels in the area', () => {
    for (const index of [0, 3, 6, 11]) {
      const mercs = party(2);
      for (const m of mercs) {
        m.level = typicalLevel(index);
        markEntry(m);
        // The area's kill shares have paid since the party came in
        m.level += 2;
      }
      const g = field(mercs, 'combat');
      g.stageIndex = index;
      let ahead = NaN;
      Object.assign(g, {
        director: {
          endArea: (score: { levelAhead: number }) => {
            ahead = score.levelAhead;
          },
        },
      });
      checkObjective(g);
      expect(ahead, `index ${index}`).toBe(0);
    }
  });
});
