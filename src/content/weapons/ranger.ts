import type { JobWeapon } from '../../sim/weapon';

// A bow as tall as the figure, two-handed
const RANGER_WEAPON: JobWeapon = {
  shape: 'Bow',
  kind: 'bow',
  tiers: [
    { name: 'Hunting Bow', damage: { min: 24, max: 32 }, matk: 0, hands: 2, cost: 0 },
    { name: 'Longbow', damage: { min: 30, max: 40 }, matk: 0, hands: 2, cost: 200 },
    { name: 'Warbow', damage: { min: 38, max: 51 }, matk: 0, hands: 2, cost: 400 },
  ],
};

export default RANGER_WEAPON;
