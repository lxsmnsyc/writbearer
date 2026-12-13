import type { JobWeapon } from '../../sim/weapon';

// A sword longer than the figure, two-handed, no buckler and no block
const SELLSWORD_WEAPON: JobWeapon = {
  shape: 'Greatsword',
  kind: 'sword',
  tiers: [
    { name: 'Greatsword', damage: { min: 34, max: 42 }, matk: 0, hands: 2, cost: 0 },
    { name: 'Steel Greatsword', damage: { min: 42, max: 53 }, matk: 0, hands: 2, cost: 200 },
    { name: "Knight's Greatsword", damage: { min: 54, max: 68 }, matk: 0, hands: 2, cost: 400 },
  ],
};

export default SELLSWORD_WEAPON;
