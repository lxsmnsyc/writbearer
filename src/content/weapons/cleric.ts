import type { JobWeapon } from '../../sim/weapon';

// A censer on a long staff, trailing smoke, two-handed. Damage stays; only
// matk grows.
const CLERIC_WEAPON: JobWeapon = {
  shape: 'Censer staff',
  kind: 'staff',
  tiers: [
    { name: 'Censer Staff', damage: { min: 10, max: 16 }, matk: 32, hands: 2, cost: 0 },
    { name: 'Silver Censer Staff', damage: { min: 10, max: 16 }, matk: 40, hands: 2, cost: 200 },
    { name: 'Gilded Censer Staff', damage: { min: 10, max: 16 }, matk: 51, hands: 2, cost: 400 },
  ],
};

export default CLERIC_WEAPON;
