import { describe, expect, it } from 'vitest';
import { CARDS, CARD_BY_MONSTER, GEMS } from '../../src/content/cards';
import { BASE_BY_ID } from '../../src/content/items';
import { spawnMerc, spawnMonster } from '../../src/content/roster';
import { plainItem } from '../../src/gen/loot';
import { SimEvents } from '../../src/sim/events';
import { type Item, canSocket } from '../../src/sim/item';
import Sim from '../../src/sim/sim';
import { DREAD, POISON } from '../../src/sim/statuses';
import { DamageFlags, ValuePriority } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

const socketed = (id: string, card?: Item): Item => {
  const item = plainItem(BASE_BY_ID.get(id)!);
  item.sockets = 1;
  if (card) {
    item.cards.push(card.base);
  }
  return item;
};

// Wear one item with the card; the unit's stats before and after.
function wearWith(
  merc: Unit,
  slot: number,
  id: string,
  card: keyof typeof CARD_BY_MONSTER,
): { before: Unit['derived']; after: Unit['derived'] } {
  const item = socketed(id);
  merc.equip(slot, item);
  const before = { ...merc.derived };
  item.cards.push(CARD_BY_MONSTER[card]);
  merc.recalc();
  return { before, after: { ...merc.derived } };
}

describe('card fits', () => {
  it('every card goes into every item with a free socket, none into a full one', () => {
    for (const id of ['ironPlate', 'wardingCloth', 'whetstone']) {
      const open = socketed(id);
      const full = socketed(id);
      full.cards.push(GEMS[0]);
      const closed = plainItem(BASE_BY_ID.get(id)!);
      closed.sockets = 0;
      for (const base of CARDS) {
        const card = plainItem(base);
        expect(canSocket(card, open), `${base.id} into ${id}`).toBe(true);
        expect(canSocket(card, full), `${base.id} into full ${id}`).toBe(false);
        expect(canSocket(card, closed), `${base.id} into ${id} without sockets`).toBe(false);
      }
    }
    const sockets = socketed('ironPlate');
    for (const base of CARDS) {
      expect('fits' in (base.socket ?? {})).toBe(false);
      expect(canSocket(plainItem(base), sockets)).toBe(true);
    }
  });
});

describe('percent cards', () => {
  const cases: [keyof typeof CARD_BY_MONSTER, 'armor' | 'accuracy' | 'evasion', number][] = [
    ['revenantKnight', 'armor', 10],
    ['hollowArcher', 'accuracy', 10],
    ['titheTaker', 'evasion', 10],
    ['skulker', 'evasion', 8],
    ['hornBearer', 'evasion', 15],
    ['gatekeeper', 'armor', 40],
    ['gatekeeper', 'evasion', -15],
  ];

  it('are written as a percent modifier, not a flat add', () => {
    for (const [card, stat, percent] of cases) {
      expect(CARD_BY_MONSTER[card].socket?.modifiers, `${card} ${stat}`).toContainEqual({
        stat,
        percent,
      });
    }
  });

  it('give a percent of the wearer total', () => {
    for (const [card, stat, percent] of cases) {
      const sim = new Sim(1);
      const merc = spawnMerc(sim, 'vanguard', 10, 0, 0);
      const { before, after } = wearWith(merc, 0, 'ironPlate', card);
      // Derived stats are whole numbers, so the rounding is at most 1.
      expect(
        Math.abs(after[stat] - before[stat] * (1 + percent / 100)),
        `${card} ${stat}`,
      ).toBeLessThanOrEqual(1);
    }
  });

  it('change the wearer the same way in any item', () => {
    const gains: number[] = [];
    for (const id of ['ironPlate', 'whetstone', 'wardingCloth']) {
      const sim = new Sim(1);
      const merc = spawnMerc(sim, 'vanguard', 10, 0, 0);
      const { before, after } = wearWith(merc, 0, id, 'gatekeeper');
      gains.push(after.armor - before.armor - before.armor * 0.4);
    }
    // Each is 40% of what the wearer had, within rounding, whatever the item.
    for (const gain of gains) {
      expect(Math.abs(gain)).toBeLessThanOrEqual(1);
    }
  });
});

describe('buildup cards as modifiers', () => {
  it('Crawler adds 15% of the Poison threshold, Hollowed Saint 25% of Dread', () => {
    for (const [card, status, share] of [
      ['crawler', POISON, 0.15],
      ['hollowedSaint', DREAD, 0.25],
    ] as const) {
      const sim = new Sim(1);
      const merc = spawnMerc(sim, 'vanguard', 5, 0, 0);
      const target = spawnMonster(sim, 'hollowSoldier', 1, 0);
      sim.on(SimEvents.CheckHit, ValuePriority.Post, (event) => {
        event.hit = true;
      });
      const item = socketed('whetstone');
      item.cards.push(CARD_BY_MONSTER[card]);
      merc.equip(0, item);
      expect(CARD_BY_MONSTER[card].socket?.setup).toBeUndefined();
      merc.hit(target, { flags: DamageFlags.BasicAttack });
      expect(target.buildup.get(status.id) ?? 0).toBeCloseTo(status.threshold!(target) * share, 5);
    }
  });

  it('Hollowed halves Dread through a modifier, and an immunity still wins', () => {
    const sim = new Sim(1);
    const merc = spawnMerc(sim, 'vanguard', 30, 0, 0);
    const hollowed = spawnMonster(sim, 'hollowed', 9, 0);
    const helm = socketed('ironPlate');
    helm.cards.push(CARD_BY_MONSTER.hollowed);
    merc.equip(2, helm);
    expect(CARD_BY_MONSTER.hollowed.socket?.setup).toBeUndefined();
    expect(merc.stats.buildupTaken.get('dread')).toBe(0.5);
    merc.buildUp(DREAD, hollowed, 20);
    expect(merc.buildup.get(DREAD.id)).toBe(10);
    // An immunity still wins over the factor.
    merc.buildup.clear();
    merc.immunity.set(DREAD.id, 5);
    merc.buildUp(DREAD, hollowed, 20);
    expect(merc.buildup.get(DREAD.id) ?? 0).toBe(0);
    merc.unequip(2);
    expect(merc.stats.buildupTaken.get('dread')).toBeUndefined();
  });
});
