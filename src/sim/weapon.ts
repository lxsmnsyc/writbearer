import type { Modifier, Weapon } from './stats';
import type { WeaponKind } from './item';

/** One weapon tier of a job. Not an item: it takes no slot. */
export interface WeaponTier {
  name: string;
  damage: { min: number; max: number };
  matk: number;
  armor?: number;
  block?: { chance: number; amount: number };
  hands: 1 | 2;
  // Gold to reach this tier from the one below; 0 for tier 1
  cost: number;
}

/** A job's weapon line: its shape and 3 tiers. */
export interface JobWeapon {
  shape: string;
  // How the figure draws it
  kind: WeaponKind;
  tiers: readonly [WeaponTier, WeaponTier, WeaponTier];
}

export type WeaponLevel = 1 | 2 | 3;

export const WEAPON_LEVELS: readonly WeaponLevel[] = [1, 2, 3];

const BLOCK = 60;

// STUB (item-slots): the tables of items-v2 "Job weapons". job-kits owns them
// and may move each line into its job's module; keep this registry's shape.
export const JOB_WEAPONS: Record<string, JobWeapon> = {
  vanguard: {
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
  },
  warden: {
    shape: 'Maul',
    kind: 'mace',
    tiers: [
      { name: 'Maul', damage: { min: 36, max: 45 }, matk: 0, hands: 2, cost: 0 },
      { name: 'Iron Maul', damage: { min: 45, max: 56 }, matk: 0, hands: 2, cost: 200 },
      { name: 'Great Maul', damage: { min: 58, max: 72 }, matk: 0, hands: 2, cost: 400 },
    ],
  },
  sellsword: {
    shape: 'Greatsword',
    kind: 'sword',
    tiers: [
      { name: 'Greatsword', damage: { min: 34, max: 42 }, matk: 0, hands: 2, cost: 0 },
      { name: 'Steel Greatsword', damage: { min: 42, max: 53 }, matk: 0, hands: 2, cost: 200 },
      {
        name: "Knight's Greatsword",
        damage: { min: 54, max: 68 },
        matk: 0,
        hands: 2,
        cost: 400,
      },
    ],
  },
  ranger: {
    shape: 'Bow',
    kind: 'bow',
    tiers: [
      { name: 'Hunting Bow', damage: { min: 24, max: 32 }, matk: 0, hands: 2, cost: 0 },
      { name: 'Longbow', damage: { min: 30, max: 40 }, matk: 0, hands: 2, cost: 200 },
      { name: 'Warbow', damage: { min: 38, max: 51 }, matk: 0, hands: 2, cost: 400 },
    ],
  },
  duelist: {
    shape: 'Rapier',
    kind: 'dagger',
    tiers: [
      { name: 'Rapier', damage: { min: 19, max: 25 }, matk: 0, hands: 1, cost: 0 },
      { name: 'Fine Rapier', damage: { min: 24, max: 31 }, matk: 0, hands: 1, cost: 200 },
      { name: "Master's Rapier", damage: { min: 30, max: 40 }, matk: 0, hands: 1, cost: 400 },
    ],
  },
  arcanist: {
    shape: 'Orb staff',
    kind: 'staff',
    tiers: [
      { name: 'Orb Staff', damage: { min: 12, max: 21 }, matk: 30, hands: 2, cost: 0 },
      { name: 'Crystal Orb Staff', damage: { min: 12, max: 21 }, matk: 38, hands: 2, cost: 200 },
      { name: 'Great Orb Staff', damage: { min: 12, max: 21 }, matk: 48, hands: 2, cost: 400 },
    ],
  },
  cleric: {
    shape: 'Censer staff',
    kind: 'staff',
    tiers: [
      { name: 'Censer Staff', damage: { min: 10, max: 16 }, matk: 32, hands: 2, cost: 0 },
      { name: 'Silver Censer Staff', damage: { min: 10, max: 16 }, matk: 40, hands: 2, cost: 200 },
      { name: 'Gilded Censer Staff', damage: { min: 10, max: 16 }, matk: 51, hands: 2, cost: 400 },
    ],
  },
};

/** Whether a job has a weapon line, which is what makes a unit a merc. */
export const hasWeapon = (job: string): boolean => Object.hasOwn(JOB_WEAPONS, job);

/** The tier of a job's weapon. */
export function weaponOf(job: string, level: WeaponLevel): WeaponTier {
  return JOB_WEAPONS[job].tiers[level - 1];
}

/** Gold for the next tier, or null at tier 3. */
export function nextWeaponCost(job: string, level: WeaponLevel): number | null {
  return level === 3 ? null : weaponOf(job, level === 1 ? 2 : 3).cost;
}

/** The weapon kind a job's figure holds, or undefined for a unit with no weapon line. */
export function weaponKindOf(job: string): WeaponKind | undefined {
  return JOB_WEAPONS[job]?.kind;
}

/** The damage a tier gives, as the stat derivation takes it. */
export function tierDamage(tier: WeaponTier): Weapon {
  return { min: tier.damage.min, max: tier.damage.max, matk: tier.matk };
}

/** The armor and block a tier adds to its wielder. */
export function tierModifiers(tier: WeaponTier): Modifier[] {
  const out: Modifier[] = [];
  if (tier.armor) {
    out.push({ stat: 'armor', add: tier.armor });
  }
  if (tier.block) {
    out.push({ stat: 'blockChance', add: tier.block.chance });
    out.push({ stat: 'blockAmount', add: tier.block.amount });
  }
  return out;
}

/** Whether a unit's weapon tier carries a shield, which the figure shows. */
export const hasShield = (unit: { kind: string; weaponLevel: WeaponLevel | null }): boolean =>
  unit.weaponLevel !== null && !!weaponOf(unit.kind, unit.weaponLevel).block;
