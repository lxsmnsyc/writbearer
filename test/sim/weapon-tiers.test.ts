import { describe, expect, it } from 'vitest';
import { JOBS, JOB_KINDS, type JobKind } from '../../src/content/jobs';
import { type WeaponLevel, nextWeaponCost, weaponOf } from '../../src/sim/weapon';

// items-v2 v7 "Job weapons": [min, max, matk] per tier, plus armor and block
type Dmg = [min: number, max: number, matk: number];
const TABLE: Record<JobKind, { hands: 1 | 2; tiers: [Dmg, Dmg, Dmg] }> = {
  vanguard: {
    hands: 1,
    tiers: [
      [29, 36, 0],
      [36, 45, 0],
      [46, 58, 0],
    ],
  },
  warden: {
    hands: 2,
    tiers: [
      [36, 45, 0],
      [45, 56, 0],
      [58, 72, 0],
    ],
  },
  sellsword: {
    hands: 2,
    tiers: [
      [34, 42, 0],
      [42, 53, 0],
      [54, 68, 0],
    ],
  },
  ranger: {
    hands: 2,
    tiers: [
      [24, 32, 0],
      [30, 40, 0],
      [38, 51, 0],
    ],
  },
  duelist: {
    hands: 1,
    tiers: [
      [19, 25, 0],
      [24, 31, 0],
      [30, 40, 0],
    ],
  },
  arcanist: {
    hands: 2,
    tiers: [
      [12, 21, 30],
      [12, 21, 38],
      [12, 21, 48],
    ],
  },
  cleric: {
    hands: 2,
    tiers: [
      [10, 16, 32],
      [10, 16, 40],
      [10, 16, 51],
    ],
  },
};

const NAMES: Partial<Record<JobKind, [string, string, string]>> = {
  warden: ['Maul', 'Iron Maul', 'Great Maul'],
  sellsword: ['Greatsword', 'Steel Greatsword', "Knight's Greatsword"],
  ranger: ['Hunting Bow', 'Longbow', 'Warbow'],
  duelist: ['Rapier', 'Fine Rapier', "Master's Rapier"],
  arcanist: ['Orb Staff', 'Crystal Orb Staff', 'Great Orb Staff'],
  cleric: ['Censer Staff', 'Silver Censer Staff', 'Gilded Censer Staff'],
};

const LEVELS: WeaponLevel[] = [1, 2, 3];

describe('job weapon tiers', () => {
  it("returns the contract's damage and matk for every job and tier", () => {
    for (const kind of JOB_KINDS) {
      for (const level of LEVELS) {
        const tier = weaponOf(kind, level);
        const [min, max, matk] = TABLE[kind].tiers[level - 1];
        expect([tier.damage.min, tier.damage.max, tier.matk], `${kind} ${level}`).toEqual([
          min,
          max,
          matk,
        ]);
        expect(tier.hands, `${kind} ${level}`).toBe(TABLE[kind].hands);
        const names = NAMES[kind];
        if (names) {
          expect(tier.name).toBe(names[level - 1]);
        }
      }
    }
  });

  it('gives armor and block to the Vanguard only', () => {
    expect(LEVELS.map((l) => weaponOf('vanguard', l).armor)).toEqual([20, 25, 30]);
    expect(LEVELS.map((l) => weaponOf('vanguard', l).block)).toEqual([
      { chance: 35, amount: 60 },
      { chance: 40, amount: 60 },
      { chance: 45, amount: 60 },
    ]);
    expect(weaponOf('vanguard', 1).name).toBe('Sword and Tower Shield');
    for (const kind of JOB_KINDS) {
      if (kind === 'vanguard') {
        continue;
      }
      for (const level of LEVELS) {
        expect(weaponOf(kind, level).armor, kind).toBeUndefined();
        expect(weaponOf(kind, level).block, kind).toBeUndefined();
      }
    }
  });

  it('makes the Sellsword two-handed with no block', () => {
    for (const level of LEVELS) {
      expect(weaponOf('sellsword', level).hands).toBe(2);
      expect(weaponOf('sellsword', level).block).toBeUndefined();
    }
  });

  it('costs 200, then 400, then nothing more', () => {
    for (const kind of JOB_KINDS) {
      expect(
        LEVELS.map((l) => nextWeaponCost(kind, l)),
        kind,
      ).toEqual([200, 400, null]);
    }
  });

  it("reads each job's weapon from its job def", () => {
    for (const kind of JOB_KINDS) {
      for (const level of LEVELS) {
        expect(weaponOf(kind, level)).toBe(JOBS[kind].weapon.tiers[level - 1]);
      }
    }
  });
});
