import type { ItemBase } from '../../sim/item';
import { component } from './make';

// Tier 1: one component per stat aspect, 100 gold each (items-v2)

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

/** The 12 components, in the contract's order. */
export const COMPONENTS: readonly ItemBase[] = [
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
];
