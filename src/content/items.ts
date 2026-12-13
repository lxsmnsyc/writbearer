import {
  type ItemBase,
  type ItemRole,
  ItemTier,
  ItemType,
  type Recipe,
  SOCKETS,
} from '../sim/item';
import { Category, type Modifier } from '../sim/stats';
import { DamageKind } from '../sim/types';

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

// The shop's pool (items-v2): components bought plain, pairs and finished
// items built from exact parts plus a fee. Every copy is the same.

// A component: one stat aspect, 100 gold
function component(id: string, name: string, modifiers: Modifier[]): ItemBase {
  return {
    id,
    name,
    type: ItemType.Gear,
    level: 1,
    tier: ItemTier.Component,
    price: 100,
    maxSockets: SOCKETS[ItemTier.Component],
    modifiers,
  };
}

// A built item: the stats of its parts, then its hidden stat
function built(
  id: string,
  name: string,
  tier: ItemTier.Pair | ItemTier.Finished,
  parts: readonly ItemBase[],
  roles: readonly ItemRole[],
  hidden: Modifier | null,
): ItemBase {
  const recipe: Recipe = { parts: parts.map((p) => p.id), fee: tier === ItemTier.Pair ? 100 : 200 };
  const modifiers: Modifier[] = [];
  for (const part of parts) {
    modifiers.push(...statsOf(part));
  }
  if (hidden) {
    modifiers.push(hidden);
  }
  return {
    id,
    name,
    type: ItemType.Gear,
    level: 1,
    tier,
    recipe,
    roles,
    maxSockets: SOCKETS[tier],
    modifiers,
  };
}

// A part's stats without its hidden stat: a finished item's hidden stat
// replaces its pair's light one
const HIDDEN = new WeakMap<ItemBase, Modifier>();
function statsOf(part: ItemBase): Modifier[] {
  const hidden = HIDDEN.get(part);
  return (part.modifiers ?? []).filter((m) => m !== hidden);
}

function pair(
  id: string,
  name: string,
  parts: readonly [ItemBase, ItemBase],
  roles: readonly ItemRole[],
  hidden: Modifier,
): ItemBase {
  const item = built(id, name, ItemTier.Pair, parts, roles, hidden);
  HIDDEN.set(item, hidden);
  return item;
}

function finished(
  id: string,
  name: string,
  parts: readonly [ItemBase, ItemBase],
  roles: readonly ItemRole[],
  hidden: Modifier | null,
): ItemBase {
  return built(id, name, ItemTier.Finished, parts, roles, hidden);
}

// Tier 1: one per stat aspect
export const WHETSTONE = component('whetstone', 'Whetstone', [
  { stat: 'atkMin', add: 10 },
  { stat: 'atkMax', add: 10 },
]);
export const QUICK_GLOVES = component('quickGloves', 'Quick Gloves', [
  { stat: 'attackSpeed', add: 15 },
]);
export const INK_STONE = component('inkStone', 'Ink Stone', [
  { stat: 'matkMin', add: 10 },
  { stat: 'matkMax', add: 10 },
]);
export const BLOODSTONE = component('bloodstone', 'Bloodstone', [{ stat: 'maxHp', add: 80 }]);
export const MENDING_MOSS = component('mendingMoss', 'Mending Moss', [{ stat: 'hpRegen', add: 2 }]);
export const MANA_CRYSTAL = component('manaCrystal', 'Mana Crystal', [
  { stat: 'maxMana', add: 40 },
]);
export const SAGES_PEARL = component('sagesPearl', "Sage's Pearl", [
  { stat: 'manaRegen', add: 0.4 },
]);
export const IRON_PLATE = component('ironPlate', 'Iron Plate', [{ stat: 'armor', add: 15 }]);
export const WARDING_CLOTH = component('wardingCloth', 'Warding Cloth', [
  { stat: 'resistance', add: 15 },
]);
export const HAWK_LENS = component('hawkLens', 'Hawk Lens', [{ stat: 'accuracy', add: 10 }]);
export const FEATHER_BAND = component('featherBand', 'Feather Band', [
  { stat: 'evasion', add: 10 },
]);
export const LUCKY_COIN = component('luckyCoin', 'Lucky Coin', [{ stat: 'crit', add: 5 }]);

// Tier 2. STUB (recipes-shop): only the pairs the run sim's buy rule aims
// through; job-kits adds the other 8.
export const CHAPEL_BELL = pair(
  'chapelBell',
  'Chapel Bell',
  [MENDING_MOSS, SAGES_PEARL],
  ['support'],
  { heal: 'dealt', percent: 10 },
);
export const SPIKED_PLATE = pair(
  'spikedPlate',
  'Spiked Plate',
  [IRON_PLATE, BLOODSTONE],
  ['tank'],
  {
    reduce: Category.Kind,
    key: DamageKind.Physical,
    percent: 5,
  },
);
export const BLADE_RING = pair('bladeRing', 'Blade Ring', [WHETSTONE, QUICK_GLOVES], ['damage'], {
  stat: 'lifesteal',
  add: 5,
});
export const KILLERS_EDGE = pair(
  'killersEdge',
  "Killer's Edge",
  [WHETSTONE, LUCKY_COIN],
  ['damage'],
  {
    stat: 'critDamage',
    add: 15,
  },
);
export const SCHOLARS_LOCKET = pair(
  'scholarsLocket',
  "Scholar's Locket",
  [INK_STONE, SAGES_PEARL],
  ['caster'],
  { amplify: Category.Kind, key: DamageKind.Magical, percent: 5 },
);

// Tier 3. STUB (recipes-shop): only the run sim's aims, with stats and the
// hidden stat; job-kits adds the other 10 and every item's ability.
export const HYMNAL = finished('hymnal', 'Hymnal', [CHAPEL_BELL, MENDING_MOSS], ['support'], {
  heal: 'dealt',
  percent: 25,
});
export const BRIAR_PLATE = finished(
  'briarPlate',
  'Briar Plate',
  [SPIKED_PLATE, IRON_PLATE],
  ['tank'],
  {
    reduce: Category.Kind,
    key: DamageKind.Physical,
    percent: 10,
  },
);
export const REAVERS_FANG = finished(
  'reaversFang',
  "Reaver's Fang",
  [BLADE_RING, WHETSTONE],
  ['damage'],
  { stat: 'lifesteal', add: 15 },
);
export const EXECUTIONERS_EDGE = finished(
  'executionersEdge',
  "Executioner's Edge",
  [KILLERS_EDGE, LUCKY_COIN],
  ['damage'],
  { stat: 'critDamage', add: 40 },
);
export const SORCERERS_CROWN = finished(
  'sorcerersCrown',
  "Sorcerer's Crown",
  [SCHOLARS_LOCKET, INK_STONE],
  ['caster'],
  { amplify: Category.Kind, key: DamageKind.Magical, percent: 15 },
);

/** The shop's whole pool, components first. Recipes name parts by id. */
export const ITEM_POOL: readonly ItemBase[] = [
  WHETSTONE,
  QUICK_GLOVES,
  INK_STONE,
  BLOODSTONE,
  MENDING_MOSS,
  MANA_CRYSTAL,
  SAGES_PEARL,
  IRON_PLATE,
  WARDING_CLOTH,
  HAWK_LENS,
  FEATHER_BAND,
  LUCKY_COIN,
  CHAPEL_BELL,
  SPIKED_PLATE,
  BLADE_RING,
  KILLERS_EDGE,
  SCHOLARS_LOCKET,
  HYMNAL,
  BRIAR_PLATE,
  REAVERS_FANG,
  EXECUTIONERS_EDGE,
  SORCERERS_CROWN,
];

export const BASE_BY_ID = new Map([...BASES, ...POTIONS, ...ITEM_POOL].map((b) => [b.id, b]));

/**
 * Potions the bearer arrives with in its pack. Each merc's gear and belt are
 * in its job module (src/content/jobs).
 */
export const STARTER_PACK: [string, number][] = [
  ['healingDraught', 4],
  ['manaTincture', 2],
];
