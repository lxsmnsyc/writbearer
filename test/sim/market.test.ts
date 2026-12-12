import { describe, expect, it } from 'vitest';
import { BASE_BY_ID } from '../../src/content/items';
import RNG from '../../src/core/rng';
import { Pack } from '../../src/game/inventory';
import { WARES, buy, sell, sellValue } from '../../src/game/town';
import { plainItem, rollGold } from '../../src/gen/loot';

// The Guild stall's market, all that is left of the Town.
describe('the market', () => {
  it('sells a potion for gold and refuses without the gold', () => {
    const pack = new Pack();
    expect(buy(pack, 'healingDraught')).toContain('gold');
    pack.add(rollGold(new RNG(1), 10, 100));
    const gold = pack.gold;
    const price = WARES.find((w) => w.id === 'healingDraught')!.price;
    expect(buy(pack, 'healingDraught')).toBeNull();
    expect(pack.gold).toBe(gold - price);
    expect(pack.healingPotion()?.quantity).toBe(1);
    expect(buy(pack, 'nothing')).toBe('That is not for sale.');
  });

  it('buys an item from the pack for its value', () => {
    const pack = new Pack();
    const item = plainItem(BASE_BY_ID.get('armingSword')!);
    pack.add(item);
    const value = sellValue(item);
    expect(sell(pack, item.uid)).toBeNull();
    expect(pack.items).not.toContain(item);
    expect(pack.gold).toBe(value);
    expect(sell(pack, item.uid)).toBe('That item is gone.');
  });
});
