import { type ItemBase, ItemType } from '../sim/item';
import { COMPONENTS } from './item-pool/components';
import { FINISHED } from './item-pool/finished';
import { PAIRS } from './item-pool/pairs';

// First item data. A starting point for balance, not final values.

// Job names, as item bases list them. Gear for jobs not offered yet still
// drops, as the design says about half of all drops fit someone in the party.
const VANGUARD = ['Vanguard'];
const RANGER = ['Ranger'];
const ARCANIST = ['Arcanist'];
const DUELIST = ['Duelist'];
const CLERIC = ['Cleric'];
const SELLSWORD = ['Sellsword'];
const WARDEN = ['Warden'];

export const BASES: readonly ItemBase[] = [
  // Weapons
  {
    id: 'armingSword',
    name: 'Arming Sword',
    type: ItemType.Weapon,
    weapon: 'sword',
    level: 1,
    maxSockets: 3,
    requirements: { str: 8 },
    jobs: [...VANGUARD, ...SELLSWORD, ...WARDEN],
    damage: { min: { min: 25, max: 31 }, max: { min: 33, max: 39 } },
  },
  {
    id: 'flangedMace',
    name: 'Flanged Mace',
    type: ItemType.Weapon,
    weapon: 'mace',
    level: 4,
    maxSockets: 3,
    requirements: { str: 10 },
    jobs: [...VANGUARD, ...SELLSWORD, ...WARDEN],
    damage: { min: { min: 30, max: 36 }, max: { min: 38, max: 46 } },
  },
  {
    id: 'huntingBow',
    name: 'Hunting Bow',
    type: ItemType.Weapon,
    weapon: 'bow',
    level: 1,
    maxSockets: 3,
    requirements: { dex: 8 },
    jobs: RANGER,
    damage: { min: { min: 21, max: 27 }, max: { min: 29, max: 35 } },
  },
  {
    id: 'yewLongbow',
    name: 'Yew Longbow',
    type: ItemType.Weapon,
    weapon: 'bow',
    level: 5,
    maxSockets: 4,
    requirements: { dex: 12 },
    jobs: RANGER,
    damage: { min: { min: 25, max: 31 }, max: { min: 36, max: 44 } },
  },
  {
    id: 'stiletto',
    name: 'Stiletto',
    type: ItemType.Weapon,
    weapon: 'dagger',
    level: 2,
    maxSockets: 2,
    requirements: { dex: 8 },
    jobs: DUELIST,
    damage: { min: { min: 16, max: 20 }, max: { min: 22, max: 28 } },
  },
  {
    id: 'ashStaff',
    name: 'Ash Staff',
    type: ItemType.Weapon,
    weapon: 'staff',
    level: 2,
    maxSockets: 4,
    jobs: ARCANIST,
    damage: { min: { min: 10, max: 14 }, max: { min: 18, max: 24 } },
  },
  {
    id: 'pilgrimStaff',
    name: 'Pilgrim Staff',
    type: ItemType.Weapon,
    weapon: 'staff',
    level: 1,
    maxSockets: 3,
    jobs: [...CLERIC, ...ARCANIST],
    damage: { min: { min: 8, max: 12 }, max: { min: 14, max: 18 } },
    matk: { min: 28, max: 36 },
  },
  {
    id: 'censer',
    name: 'Iron Censer',
    type: ItemType.Weapon,
    weapon: 'mace',
    level: 4,
    maxSockets: 2,
    jobs: CLERIC,
    damage: { min: { min: 14, max: 18 }, max: { min: 20, max: 26 } },
    matk: { min: 36, max: 46 },
  },
  // Shields
  {
    id: 'towerShield',
    name: 'Tower Shield',
    type: ItemType.Shield,
    level: 1,
    maxSockets: 2,
    requirements: { str: 12 },
    jobs: [...VANGUARD, ...WARDEN],
    armor: { min: 16, max: 24 },
    block: { chance: 35, amount: 60 },
  },
  {
    id: 'buckler',
    name: 'Buckler',
    type: ItemType.Shield,
    level: 2,
    maxSockets: 2,
    requirements: { str: 6 },
    jobs: [...VANGUARD, ...DUELIST, ...SELLSWORD, ...WARDEN],
    armor: { min: 6, max: 10 },
    block: { chance: 20, amount: 45 },
  },
  // Armor
  {
    id: 'hood',
    name: 'Hood',
    type: ItemType.Head,
    level: 1,
    maxSockets: 2,
    armor: { min: 3, max: 6 },
  },
  {
    id: 'kettleHelm',
    name: 'Kettle Helm',
    type: ItemType.Head,
    level: 3,
    maxSockets: 2,
    requirements: { str: 8 },
    jobs: [...VANGUARD, ...SELLSWORD, ...WARDEN],
    armor: { min: 10, max: 15 },
  },
  {
    id: 'jerkin',
    name: 'Leather Jerkin',
    type: ItemType.Body,
    level: 1,
    maxSockets: 3,
    requirements: { str: 4 },
    armor: { min: 16, max: 24 },
  },
  {
    id: 'hauberk',
    name: 'Mail Hauberk',
    type: ItemType.Body,
    level: 1,
    maxSockets: 3,
    requirements: { str: 12 },
    jobs: [...VANGUARD, ...SELLSWORD, ...WARDEN],
    armor: { min: 44, max: 56 },
  },
  {
    id: 'vestments',
    name: 'Grey Vestments',
    type: ItemType.Body,
    level: 1,
    maxSockets: 3,
    jobs: CLERIC,
    armor: { min: 10, max: 16 },
  },
  {
    id: 'shroud',
    name: 'Pilgrim Shroud',
    type: ItemType.Cloak,
    level: 1,
    maxSockets: 2,
    armor: { min: 2, max: 5 },
  },
  {
    id: 'boots',
    name: 'Road Boots',
    type: ItemType.Boots,
    level: 1,
    maxSockets: 2,
    armor: { min: 3, max: 6 },
  },
  { id: 'ring', name: 'Iron Ring', type: ItemType.Accessory, level: 1, maxSockets: 1 },
  {
    id: 'amulet',
    name: 'Bone Amulet',
    type: ItemType.Accessory,
    level: 3,
    maxSockets: 1,
  },
];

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

export const BASE_BY_ID = new Map([...BASES, ...POTIONS, ...ITEM_POOL].map((b) => [b.id, b]));

/**
 * Potions the bearer arrives with in its pack. Each merc's gear and belt are
 * in its job module (src/content/jobs).
 */
export const STARTER_PACK: [string, number][] = [
  ['healingDraught', 4],
  ['manaTincture', 2],
];
