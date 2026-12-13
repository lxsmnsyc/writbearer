import type { JobWeapon } from '../../sim/weapon';

// A staff topped by a large orb, two-handed. Damage stays; only matk grows.
const ARCANIST_WEAPON: JobWeapon = {
  shape: 'Orb staff',
  kind: 'staff',
  tiers: [
    { name: 'Orb Staff', damage: { min: 12, max: 21 }, matk: 30, hands: 2, cost: 0 },
    { name: 'Crystal Orb Staff', damage: { min: 12, max: 21 }, matk: 38, hands: 2, cost: 200 },
    { name: 'Great Orb Staff', damage: { min: 12, max: 21 }, matk: 48, hands: 2, cost: 400 },
  ],
};

export default ARCANIST_WEAPON;
