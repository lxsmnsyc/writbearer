import { afterEach, describe, expect, it } from 'vitest';
import { JOBS } from '../../src/content/jobs';
import { spawnMerc } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import { type Upgrade, countOf, pickUpgrade, upgradeById } from '../../src/sim/builds';
import {
  ELITE_ONLY,
  MAX_SCALE,
  RARITIES,
  RARITY_SCALE,
  type Rarity,
  cardFor,
  linesFor,
  offerCards,
  pickCard,
  rarityWeights,
  rollRarity,
  roundText,
  shiftRarity,
} from '../../src/sim/rarity';
import type Unit from '../../src/sim/unit';
import Sim from '../../src/sim/sim';
import { tierLines } from '../support/build';

const REAL = JOBS.vanguard.upgrades;
const LINES = 5;

// 5 built common lines per spell, each reading its count, so a card has lines to fill
function pool(): Upgrade[] {
  const out: Upgrade[] = [];
  for (const spell of JOBS.vanguard.spells) {
    for (let n = 0; n < LINES; n++) {
      out.push({
        id: `${spell.id}-line-${n}`,
        spell: spell.id,
        tier: 'common',
        name: `${spell.id} line ${n}`,
        describe: () => 'A test line.',
        patch: { cost: 0 },
      });
    }
  }
  return [...out, ...tierLines(JOBS.vanguard.spells).filter((u) => u.tier === 'covenant')];
}

function merc(): Unit {
  JOBS.vanguard.upgrades = pool();
  return spawnMerc(new Sim(1), 'vanguard', 5, 0, 0);
}

describe('rarity weights', () => {
  afterEach(() => {
    JOBS.vanguard.upgrades = REAL;
  });

  it('fall toward the top at every rating, and every rarity can roll', () => {
    for (let rating = 0; rating <= 8; rating++) {
      const w = rarityWeights(rating);
      expect(w).toHaveLength(RARITIES.length);
      for (let i = 1; i < w.length; i++) {
        expect(w[i], `rating ${rating} rarity ${i}`).toBeLessThan(w[i - 1]);
        expect(w[i]).toBeGreaterThan(0);
      }
    }
  });

  it('move only slightly up with the rating', () => {
    const low = rarityWeights(0);
    const high = rarityWeights(8);
    expect(high[7] / high[0]).toBeGreaterThan(low[7] / low[0]);
    expect(high[1] / high[0] - low[1] / low[0]).toBeLessThan(0.15);
  });

  it('roll every rarity over many seeds, the common one most', () => {
    const seen = new Map<string, number>();
    const rng = new RNG(5);
    for (let i = 0; i < 20000; i++) {
      const r = rollRarity(rng, 1);
      seen.set(r, (seen.get(r) ?? 0) + 1);
    }
    expect(seen.size).toBe(RARITIES.length);
    for (let i = 1; i < RARITIES.length; i++) {
      expect(seen.get(RARITIES[i])!).toBeLessThan(seen.get(RARITIES[i - 1])!);
    }
  });

  it('shift up one, and leave primordial where it is', () => {
    expect(shiftRarity('rare')).toBe('epic');
    expect(shiftRarity('primordial')).toBe('primordial');
    for (let seed = 0; seed < 50; seed++) {
      const base = rollRarity(new RNG(seed), 3);
      const up = rollRarity(new RNG(seed), 3, 1);
      expect(up).toBe(shiftRarity(base));
    }
  });
});

describe('cards', () => {
  afterEach(() => {
    JOBS.vanguard.upgrades = REAL;
  });

  it('hold the lines of the table, none twice', () => {
    const m = merc();
    const counts: [Rarity, number][] = [
      ['common', 1],
      ['uncommon', 1],
      ['rare', 1],
      ['epic', 2],
      ['legendary', 2],
      ['mythical', 3],
    ];
    for (const [rarity, n] of counts) {
      const card = cardFor(m, 'crush', rarity, new RNG(2))!;
      expect(card.lines).toHaveLength(n);
      expect(new Set(card.lines).size).toBe(n);
    }
    expect(cardFor(m, 'crush', 'ancient', new RNG(2))!.lines).toHaveLength(LINES);
    expect(cardFor(m, 'crush', 'primordial', new RNG(2))!.lines).toHaveLength(LINES);
  });

  it('never grow a number past x3', () => {
    const m = merc();
    expect(Math.max(...RARITIES.map((r) => RARITY_SCALE[r].scale))).toBe(MAX_SCALE);
    for (const rarity of RARITIES) {
      const fresh = merc();
      const card = cardFor(fresh, 'crush', rarity, new RNG(3))!;
      expect(pickCard(fresh, card)).toBeNull();
      for (const id of card.lines) {
        expect(countOf(fresh, id)).toBe(RARITY_SCALE[rarity].scale);
        expect(countOf(fresh, id)).toBeLessThanOrEqual(MAX_SCALE);
      }
    }
    expect(m.upgrades.size).toBe(0);
  });

  it('stack with a later card of the same line', () => {
    const m = merc();
    const id = 'crush-line-0';
    const upgrade = upgradeById(id)!;
    expect(pickCard(m, { rarity: 'uncommon', spell: 'crush', lines: [upgrade.id] })).toBeNull();
    expect(pickCard(m, { rarity: 'rare', spell: 'crush', lines: [upgrade.id] })).toBeNull();
    expect(countOf(m, id)).toBe(3.5);
  });

  it('are offered for different spells, each rolling its own rarity, the same for a seed', () => {
    const m = merc();
    const a = offerCards(m, new RNG(9), 1);
    expect(a).toHaveLength(3);
    expect(new Set(a.map((c) => c.spell)).size).toBe(3);
    expect(offerCards(m, new RNG(9), 1)).toEqual(a);
    const rarities = new Set<string>();
    for (let seed = 0; seed < 3000; seed++) {
      for (const c of offerCards(m, new RNG(seed), 1)) {
        rarities.add(c.rarity!);
      }
    }
    expect(rarities.size).toBe(RARITIES.length);
  });

  it('move up one for an elite offer', () => {
    const m = merc();
    for (let seed = 0; seed < 50; seed++) {
      const plain = offerCards(m, new RNG(seed), 1, 0);
      const shifted = offerCards(m, new RNG(seed), 1, 1);
      expect(shifted.map((c) => c.rarity)).toEqual(plain.map((c) => shiftRarity(c.rarity!)));
    }
  });
});

describe('elite-only lines', () => {
  afterEach(() => {
    JOBS.vanguard.upgrades = REAL;
  });

  it('are all upgrades of a job', () => {
    for (const id of ELITE_ONLY) {
      expect(upgradeById(id), id).toBeDefined();
    }
  });

  it('stay in the pool at half size', () => {
    JOBS.vanguard.upgrades = REAL;
    const m = spawnMerc(new Sim(1), 'vanguard', 5, 0, 0);
    const ids = linesFor(m, 'crush').map((u) => u.id);
    expect(ids).not.toContain('vgHeavierBlow');
    for (const id of ELITE_ONLY) {
      expect(upgradeById(id), id).toBeDefined();
    }
    // vgTombBurst needs Stone Coffin, so it waits for it
    expect(ids).not.toContain('vgTombBurst');
    const coffin = REAL.find((u) => u.id === 'stoneCoffin')!;
    expect(pickUpgrade(m, coffin)).toBeNull();
    expect(linesFor(m, 'crush').map((u) => u.id)).toContain('vgTombBurst');
    const card = { rarity: 'rare' as const, spell: 'crush', lines: ['vgTombBurst'] };
    expect(pickCard(m, card)).toBeNull();
    expect(countOf(m, 'vgTombBurst')).toBe(1);
  });

  it('round the text of a part count', () => {
    expect(roundText('+22.5% damage, 0.36 tiles, 3 s')).toBe('+23% damage, 0.4 tiles, 3 s');
  });
});
