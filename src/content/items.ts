import { type ItemBase, ItemType } from '../sim/item';
import { COMPONENTS } from './item-pool/components';
import { FINISHED } from './item-pool/finished';
import { PAIRS } from './item-pool/pairs';

/** Potions, from weakest to strongest. */
export const POTIONS: readonly ItemBase[] = [
  {
    id: 'healingDraught',
    name: 'Healing Draught',
    type: ItemType.Potion,
    level: 1,
    maxSockets: 0,
    stackMax: 10,
    potion: { health: 0.35 },
  },
  {
    id: 'manaTincture',
    name: 'Mana Tincture',
    type: ItemType.Potion,
    level: 1,
    maxSockets: 0,
    stackMax: 10,
    potion: { mana: 0.4 },
  },
  {
    id: 'greaterDraught',
    name: 'Greater Healing Draught',
    type: ItemType.Potion,
    level: 7,
    maxSockets: 0,
    stackMax: 10,
    potion: { health: 0.6 },
  },
];

export const GOLD: ItemBase = {
  id: 'gold',
  name: 'Gold',
  type: ItemType.Gold,
  level: 0,
  maxSockets: 0,
};

// The shop's pool (items-v2): 12 components, 13 pairs, 15 finished items,
// one module per tier under ./item-pool
export * from './item-pool/components';
export * from './item-pool/pairs';
export * from './item-pool/finished';

/** The shop's whole pool, components first. Recipes name parts by id. */
export const ITEM_POOL: readonly ItemBase[] = [...COMPONENTS, ...PAIRS, ...FINISHED];

export const BASE_BY_ID = new Map([...POTIONS, ...ITEM_POOL].map((b) => [b.id, b]));

/**
 * Potions the bearer arrives with in its pack. Each merc's gear and belt are
 * in its job module (src/content/jobs).
 */
export const STARTER_PACK: [string, number][] = [
  ['healingDraught', 4],
  ['manaTincture', 2],
];
