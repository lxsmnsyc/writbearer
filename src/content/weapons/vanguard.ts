import type { JobWeapon } from '../../sim/weapon';

// Block stops 60% of a blocked hit at every tier
const BLOCK = 60;

// Sword and tower shield: the only weapon with armor and block. Tiers 2 and 3
// have no name in items-v2; these are placeholders.
const VANGUARD_WEAPON: JobWeapon = {
  shape: 'Tower shield',
  kind: 'sword',
  tiers: [
    {
      name: 'Sword and Tower Shield',
      damage: { min: 29, max: 36 },
      matk: 0,
      armor: 20,
      block: { chance: 35, amount: BLOCK },
      hands: 1,
      cost: 0,
    },
    {
      name: 'Sword and Tower Shield II',
      damage: { min: 36, max: 45 },
      matk: 0,
      armor: 25,
      block: { chance: 40, amount: BLOCK },
      hands: 1,
      cost: 200,
    },
    {
      name: 'Sword and Tower Shield III',
      damage: { min: 46, max: 58 },
      matk: 0,
      armor: 30,
      block: { chance: 45, amount: BLOCK },
      hands: 1,
      cost: 400,
    },
  ],
};

export default VANGUARD_WEAPON;
