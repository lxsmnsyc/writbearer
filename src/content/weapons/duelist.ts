import type { JobWeapon } from '../../sim/weapon';

// A rapier as long as the figure, one-handed
const DUELIST_WEAPON: JobWeapon = {
  shape: 'Rapier',
  kind: 'dagger',
  tiers: [
    { name: 'Rapier', damage: { min: 19, max: 25 }, matk: 0, hands: 1, cost: 0 },
    { name: 'Fine Rapier', damage: { min: 24, max: 31 }, matk: 0, hands: 1, cost: 200 },
    { name: "Master's Rapier", damage: { min: 30, max: 40 }, matk: 0, hands: 1, cost: 400 },
  ],
};

export default DUELIST_WEAPON;
