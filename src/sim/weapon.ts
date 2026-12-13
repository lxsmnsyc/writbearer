import type { Modifier, Weapon } from './stats';
import type { WeaponKind } from './item';
import WEAPON_LINES from '../content/weapons';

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

/** A job's weapon line: its shape and 3 tiers. Lives in the job's module. */
export interface JobWeapon {
  shape: string;
  // How the figure draws it
  kind: WeaponKind;
  tiers: readonly [WeaponTier, WeaponTier, WeaponTier];
}

export type WeaponLevel = 1 | 2 | 3;

export const WEAPON_LEVELS: readonly WeaponLevel[] = [1, 2, 3];

/** Whether a job has a weapon line, which is what makes a unit a merc. */
export const hasWeapon = (job: string): boolean => Object.hasOwn(WEAPON_LINES, job);

/** The tier of a job's weapon. */
export function weaponOf(job: string, level: WeaponLevel): WeaponTier {
  return WEAPON_LINES[job].tiers[level - 1];
}

/** Gold for the next tier, or null at tier 3. */
export function nextWeaponCost(job: string, level: WeaponLevel): number | null {
  return level === 3 ? null : weaponOf(job, level === 1 ? 2 : 3).cost;
}

/** The weapon kind a job's figure holds, or undefined for a unit with no weapon line. */
export function weaponKindOf(job: string): WeaponKind | undefined {
  return Object.hasOwn(WEAPON_LINES, job) ? WEAPON_LINES[job].kind : undefined;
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
