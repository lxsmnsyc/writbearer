import { describe, expect, it } from 'vitest';
import { CARDS } from '../../src/content/cards';
import { BASE_BY_ID, ITEM_POOL, POTIONS } from '../../src/content/items';
import { spawnMerc } from '../../src/content/roster';
import { RunStreams, Stream } from '../../src/core/seed';
import { Pack, Vault } from '../../src/game/inventory';
import {
  type ItemSave,
  type RunSave,
  loadItem,
  loadMerc,
  loadPack,
  saveItem,
  saveMerc,
} from '../../src/game/save';
import { plainItem } from '../../src/gen/loot';
import { raise } from '../../src/sim/builds';
import Sim from '../../src/sim/sim';

// Through a structured clone, as IndexedDB keeps it. It refuses functions.
const roundTrip = <T>(value: T): T => structuredClone(value);

describe('the save', () => {
  it('keeps an item’s base, sockets and cards, under a new id', () => {
    const item = plainItem(BASE_BY_ID.get('whetstone')!);
    item.sockets = 1;
    item.cards = [CARDS[0]];
    const loaded = loadItem(roundTrip(saveItem(item)))!;
    expect(loaded.uid).not.toBe(item.uid);
    expect({ ...loaded, uid: 0 }).toEqual({ ...item, uid: 0 });
    expect(loaded.cards[0]).toBe(CARDS[0]);
  });

  it('loads an item that carries fields of an older shape as its base, cards kept', () => {
    const sword = BASE_BY_ID.get('whetstone')!;
    const old = {
      base: 'whetstone',
      itemLevel: 30,
      quality: 4,
      rolls: { min: 99, max: 150 },
      affixes: [{ id: 'sturdy', values: [5] }],
      bonuses: [{ stat: 'armor', add: 50 }],
      sockets: 9,
      cards: [CARDS[0].id, CARDS[1].id, CARDS[2].id, CARDS[3].id, CARDS[4].id],
      unique: 'thornhide',
      uniqueValues: [3],
      piece: 'choirHood',
      name: 'Grave Fang',
      quantity: 1,
    } as ItemSave;
    const loaded = loadItem(roundTrip(old))!;
    expect(loaded.base).toBe(sword);
    expect(loaded.sockets).toBe(sword.maxSockets);
    // More cards than the capped sockets: the extra ones are dropped
    expect(loaded.cards).toEqual(CARDS.slice(0, sword.maxSockets));
    for (const key of ['rolls', 'bonuses', 'name', 'unique', 'piece', 'effect', 'quality']) {
      expect(key in loaded, key).toBe(false);
    }
  });

  it('resolves every pool item and potion by id, and loads every card and gem', () => {
    for (const base of [...ITEM_POOL, ...POTIONS]) {
      expect(BASE_BY_ID.get(base.id), base.id).toBe(base);
    }
    for (const base of CARDS) {
      expect(loadItem({ base: base.id, sockets: 0, cards: [], quantity: 1 })?.base, base.id).toBe(
        base,
      );
    }
  });

  it('calls a merc by its job, numbering a second of the same job, and ignores an old name', () => {
    const sim = new Sim(1);
    const first = spawnMerc(sim, 'vanguard', 1, 0, 0);
    const second = spawnMerc(sim, 'vanguard', 1, 0, 0);
    expect([first.name, second.name]).toEqual(['Vanguard', 'Vanguard II']);
    const old = { ...roundTrip(saveMerc(first)), name: 'Odo' };
    expect(loadMerc(new Sim(1), old, 0, 0).name).toBe('Vanguard');
  });

  it('drops an item whose base is gone', () => {
    expect(loadItem({ base: 'armingSword', sockets: 0, cards: [], quantity: 1 })).toBeNull();
  });

  it('brings a merc back as it was: level, stats, skills, gear, belt and heart', () => {
    const sim = new Sim(1);
    const merc = spawnMerc(sim, 'vanguard', 8, 0, 0, undefined, {
      traits: ['loyal'],
    });
    expect(raise(merc, 'challenge')).toBeNull();
    merc.raiseStat('str');
    merc.morale = 33;
    merc.discipline = 61;
    merc.xp = 120;
    merc.hp = 50;
    const armor = plainItem(BASE_BY_ID.get('ironPlate')!);
    merc.equip(3, armor);
    merc.belt[2] = null;

    const saved = roundTrip(saveMerc(merc));
    const back = loadMerc(new Sim(1), saved, 3, 4);
    expect(back.name).toBe('Vanguard');
    expect(back.level).toBe(8);
    expect(back.traits).toEqual(['loyal']);
    expect(back.base).toEqual(merc.base);
    expect(back.morale).toBe(33);
    expect(back.discipline).toBe(61);
    expect(back.xp).toBe(120);
    expect(back.skillPoints).toBe(merc.skillPoints);
    expect(back.statPoints).toBe(merc.statPoints);
    expect([...back.skillRanks]).toEqual([...merc.skillRanks]);
    expect(back.skills.map((s) => s.id)).toEqual(merc.skills.map((s) => s.id));
    expect(new Set(back.equipment.keys())).toEqual(new Set(merc.equipment.keys()));
    expect(back.equipment.get(3)?.base.id).toBe(armor.base.id);
    expect(back.belt.map((b) => b?.quantity ?? 0)).toEqual(merc.belt.map((b) => b?.quantity ?? 0));
    expect(back.derived).toEqual(merc.derived);
    expect(back.hp).toBe(50);
  });

  it('loads a merc saved as down, or torn, standing at full health', () => {
    const sim = new Sim(1);
    const merc = spawnMerc(sim, 'ranger', 6, 0, 0);
    merc.hp = 0;
    merc.alive = false;
    merc.torn = true;
    const back = loadMerc(new Sim(1), roundTrip(saveMerc(merc)), 0, 0);
    expect(back.alive).toBe(true);
    expect(back.torn).toBe(false);
    expect(back.hp).toBe(back.derived.maxHp);
  });

  it('keeps the job of a merc not offered at the Guild House yet', () => {
    const merc = spawnMerc(new Sim(1), 'warden', 6, 0, 0);
    const saved = roundTrip(saveMerc(merc));
    expect(saved.kind).toBe('warden');
    expect(saved.shards).toBe(5);
    expect(loadMerc(new Sim(1), saved, 0, 0).spells).toEqual(merc.spells);
  });

  it('picks the random streams up where they stood', () => {
    const run = new RunStreams('ASHEN');
    run.get(1, Stream.Loot).random();
    run.get(1, Stream.Combat).random();
    const loaded = RunStreams.load('ASHEN', roundTrip(run.save()));
    for (const stream of [Stream.Loot, Stream.Combat]) {
      expect(loaded.get(1, stream).random()).toBe(run.get(1, stream).random());
    }
  });

  it('loads a run saved with a materials pouch, dropping the pouch', () => {
    const old = {
      gold: 42,
      pack: [],
      vault: [],
      materials: [['iron', 3]],
    };
    const pack = new Pack();
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion
    loadPack(old as unknown as RunSave, pack, new Vault());
    expect(pack.gold).toBe(42);
    expect('materials' in pack).toBe(false);
  });
});
