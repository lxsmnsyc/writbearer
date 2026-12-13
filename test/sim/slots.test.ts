import { describe, expect, it, vi } from 'vitest';
import { BASE_BY_ID } from '../../src/content/items';
import { JOB_KINDS } from '../../src/content/jobs';
import { spawnBearer, spawnMerc } from '../../src/content/roster';
import { Pack, equipFromPack, unequipToPack } from '../../src/game/inventory';
import { SAVE_VERSION, isSave, loadMerc, readSave, saveMerc } from '../../src/game/save';
import { plainItem } from '../../src/gen/loot';
import * as itemModule from '../../src/sim/item';
import { ITEM_SLOTS } from '../../src/sim/item';
import type { Item } from '../../src/sim/item';
import Sim from '../../src/sim/sim';
import type Unit from '../../src/sim/unit';
import { nextWeaponCost, weaponOf } from '../../src/sim/weapon';

vi.mock('../../src/game/store', () => ({
  Store: { Run: 'run', Compendium: 'compendium' },
  readRecord: async () => await Promise.resolve({ version: 8, mercs: [{ equipment: [[0, {}]] }] }),
  writeRecord: () => undefined,
  deleteRecord: () => undefined,
}));

const make = (id: string): Item => plainItem(BASE_BY_ID.get(id)!);

function rig(): { sim: Sim; bearer: Unit; merc: Unit; pack: Pack } {
  const sim = new Sim(1);
  const bearer = spawnBearer(sim, 0, 0);
  const merc = spawnMerc(sim, 'vanguard', 5, 1, 0);
  return { sim, bearer, merc, pack: new Pack() };
}

describe('item slots', () => {
  it('has 4 slots and no slot kinds', () => {
    expect(ITEM_SLOTS).toBe(4);
    expect('EquipSlot' in itemModule).toBe(false);
    expect('slotFor' in itemModule).toBe(false);
  });

  it('starts every job with its tier-1 weapon and empty slots', () => {
    for (const kind of JOB_KINDS) {
      const merc = spawnMerc(new Sim(1), kind, 1, 0, 0);
      expect(merc.weaponLevel, kind).toBe(1);
      expect(merc.equipment.size, kind).toBe(0);
      expect(merc.derived.atkMax, kind).toBeGreaterThanOrEqual(weaponOf(kind, 1).damage.max);
    }
  });

  it('takes any item in any slot, first free slot first', () => {
    const { sim, bearer, merc, pack } = rig();
    // A weapon base, a shield and a helm: kinds no longer decide the slot
    const ids = ['armingSword', 'towerShield', 'hauberk', 'huntingBow'];
    for (const id of ids) {
      pack.add(make(id));
    }
    for (const item of pack.items.toSorted((a, b) => a.uid - b.uid)) {
      expect(equipFromPack(sim, bearer, pack, merc, item.uid)).toBeNull();
    }
    expect([...merc.equipment.keys()].toSorted((a, b) => a - b)).toEqual([0, 1, 2, 3]);
    expect(merc.equipment.get(0)?.base.id).toBe('armingSword');
    expect(merc.equipment.get(3)?.base.id).toBe('huntingBow');
    expect(pack.items).toHaveLength(0);
  });

  it('puts an item in the slot asked for and returns what it replaces', () => {
    const { sim, bearer, merc, pack } = rig();
    const a = make('hauberk');
    const b = make('hauberk');
    pack.add(a);
    pack.add(b);
    expect(equipFromPack(sim, bearer, pack, merc, a.uid, 2)).toBeNull();
    expect(merc.equipment.get(2)).toBe(a);
    expect(equipFromPack(sim, bearer, pack, merc, b.uid, 2)).toBeNull();
    expect(merc.equipment.get(2)).toBe(b);
    expect(pack.items).toEqual([a]);
    expect(equipFromPack(sim, bearer, pack, merc, a.uid, 4)).toBe('There is no such slot.');
    expect(unequipToPack(sim, bearer, pack, merc, 2)).toBeNull();
    expect(merc.equipment.size).toBe(0);
  });

  it('does not let a slot item change the job weapon', () => {
    const { merc } = rig();
    const before = { min: merc.derived.atkMin, max: merc.derived.atkMax };
    merc.equip(0, make('flangedMace'));
    expect({ min: merc.derived.atkMin, max: merc.derived.atkMax }).toEqual(before);
  });
});

describe('the job weapon', () => {
  it('grows with its tier, with armor and block on the Vanguard only', () => {
    const { merc } = rig();
    const tier1 = { atk: merc.derived.atkMax, armor: merc.derived.armor };
    expect(merc.derived.blockChance).toBe(35);
    merc.weaponLevel = 3;
    merc.recalc();
    expect(merc.derived.atkMax).toBeGreaterThan(tier1.atk);
    expect(merc.derived.armor).toBe(tier1.armor + 10);
    expect(merc.derived.blockChance).toBe(45);
    const warden = spawnMerc(new Sim(1), 'warden', 5, 0, 0);
    expect(warden.derived.blockChance).toBe(0);
  });

  it('prices the tiers: 200, then 400 more', () => {
    expect(nextWeaponCost('cleric', 1)).toBe(200);
    expect(nextWeaponCost('cleric', 2)).toBe(400);
    expect(nextWeaponCost('cleric', 3)).toBeNull();
  });
});

describe('the save', () => {
  it('keeps the weapon tier and the 4 slots, empty ones as null', () => {
    const { merc } = rig();
    merc.weaponLevel = 2;
    merc.equip(1, make('hauberk'));
    merc.equip(3, make('towerShield'));
    const saved = structuredClone(saveMerc(merc));
    expect(saved.weapon).toBe(2);
    expect(saved.items).toHaveLength(ITEM_SLOTS);
    expect(saved.items.map((s) => s === null)).toEqual([true, false, true, false]);
    expect('equipment' in saved).toBe(false);
    const back = loadMerc(new Sim(1), saved, 0, 0);
    expect(back.weaponLevel).toBe(2);
    expect(back.equipment.get(1)?.base.id).toBe('hauberk');
    expect(back.equipment.get(3)?.base.id).toBe('towerShield');
    expect(back.equipment.has(0)).toBe(false);
    expect(back.derived).toEqual(merc.derived);
  });

  it('bumps the version once and refuses a save of the old one without a crash', async () => {
    expect(SAVE_VERSION).toBe(9);
    expect(isSave({ version: 8 })).toBe(false);
    expect(isSave({ version: SAVE_VERSION })).toBe(true);
    // The mocked store holds a version 8 save: the title screen sees none
    await expect(readSave()).resolves.toBeNull();
  });
});
