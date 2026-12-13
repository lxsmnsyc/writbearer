import type { JobWeapon } from '../../sim/weapon';

// A maul head as big as the chest, two-handed
const WARDEN_WEAPON: JobWeapon = {
  shape: 'Maul',
  kind: 'mace',
  tiers: [
    { name: 'Maul', damage: { min: 36, max: 45 }, matk: 0, hands: 2, cost: 0 },
    { name: 'Iron Maul', damage: { min: 45, max: 56 }, matk: 0, hands: 2, cost: 200 },
    { name: 'Great Maul', damage: { min: 58, max: 72 }, matk: 0, hands: 2, cost: 400 },
  ],
};

export default WARDEN_WEAPON;
