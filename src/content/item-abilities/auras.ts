import type { ItemAbility } from '../../sim/item';

type Aura = Extract<ItemAbility, { kind: 'aura' }>;

/** Pilgrim's Lantern. Allies within 4 tiles gain 3 health per second. */
export const LANTERN_LIGHT: Aura = {
  kind: 'aura',
  id: 'lanternLight',
  name: 'Lantern Light',
  describe: 'Allies within 4 tiles gain 3 health per second.',
  radius: 4,
  modifiers: [{ stat: 'hpRegen', add: 3 }],
};

/** War Horn. Allies within 5 tiles gain 15% attack speed. */
export const WAR_CADENCE: Aura = {
  kind: 'aura',
  id: 'warCadence',
  name: 'War Cadence',
  describe: 'Allies within 5 tiles gain 15% attack speed.',
  radius: 5,
  modifiers: [{ stat: 'attackSpeed', add: 15 }],
};

/** Mana Font. Spells of allies within 5 tiles cost 15% less mana. */
export const WELLSPRING: Aura = {
  kind: 'aura',
  id: 'wellspring',
  name: 'Wellspring',
  describe: 'Spells of allies within 5 tiles cost 15% less mana.',
  radius: 5,
  modifiers: [{ stat: 'manaCostCut', add: 15 }],
};
