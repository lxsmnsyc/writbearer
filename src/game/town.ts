import { BASE_BY_ID } from '../content/items';
import { potionStack } from '../gen/loot';
import { type Item, ItemType } from '../sim/item';
import type { Pack } from './inventory';
import { isPoolItem, sellPrice } from './recipes';

// The Guild stall's market: it sells potions and buys items for gold.

/** What the Market sells, and for how much. */
export const WARES: readonly { id: string; price: number }[] = [
  { id: 'healingDraught', price: 25 },
  { id: 'manaTincture', price: 25 },
  { id: 'greaterDraught', price: 60 },
];

/** Buys a potion at the Market. Returns why it could not, or null. */
export function buy(pack: Pack, id: string): string | null {
  const ware = WARES.find((w) => w.id === id);
  const base = BASE_BY_ID.get(id);
  if (!ware || !base) {
    return 'That is not for sale.';
  }
  if (pack.gold < ware.price) {
    return `It costs ${ware.price} gold. You have ${pack.gold}.`;
  }
  const bought = potionStack(base, 1);
  const why = pack.refuses(bought);
  if (why) {
    return why;
  }
  pack.gold -= ware.price;
  pack.add(bought);
  return null;
}

/** What the Market pays for an item: more for the base's level. */
export function sellValue(item: Item): number {
  if (item.base.type === ItemType.Gold) {
    return 0;
  }
  if (item.base.type === ItemType.Potion) {
    return 8 * item.quantity;
  }
  if (item.base.type === ItemType.Card) {
    return 30;
  }
  // The merchant's items sell for half here; only the merchant refunds in full
  if (isPoolItem(item.base)) {
    return sellPrice(item, 0);
  }
  return 8 * Math.max(1, item.base.level);
}

/** Sells a pack item. Returns why it could not, or null. */
export function sell(pack: Pack, uid: number): string | null {
  const item = pack.items.find((i) => i.uid === uid);
  if (!item) {
    return 'That item is gone.';
  }
  pack.take(uid);
  pack.gold += sellValue(item);
  return null;
}
