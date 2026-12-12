import { describe, expect, it } from 'vitest';
import { BASE_BY_ID } from '../../src/content/items';
import { readFileSync } from 'node:fs';
import { spawnBearer, spawnMerc, spawnMonster } from '../../src/content/roster';
import RNG from '../../src/core/rng';
import { RunStreams } from '../../src/core/seed';
import watchSim from '../../src/game/game/listeners';
import { spoilsOf } from '../../src/game/game/rewards';
import type GameState from '../../src/game/game/state';
import { enterStage } from '../../src/game/stage';
import { REWARDS, generateLayerMap } from '../../src/gen/graph';
import { MAP_ROLLS } from '../../src/gen/map-rolls';
import { type Stage, generateStage } from '../../src/gen/stage';
import { Pack, cannotHand, equipFromPack, unequipToPack } from '../../src/game/inventory';
import { plainItem, rollCardDrop, rollGoldDrop } from '../../src/gen/loot';
import { EquipSlot, type Item, ItemType } from '../../src/sim/item';
import Sim from '../../src/sim/sim';
import { DamageKind, Rank, Side } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';

describe('equipment', () => {
  it('gives the starting mercs the stats they had before gear existed', () => {
    const sim = new Sim(1);
    const vanguard = spawnMerc(sim, 'vanguard', 5, 0, 0);
    expect(vanguard.derived.armor).toBe(70);
    expect(vanguard.derived.blockChance).toBe(35);
    expect(vanguard.derived.blockAmount).toBe(60);
    expect(vanguard.derived.atkMax - vanguard.derived.atkMin).toBe(8);
    const ranger = spawnMerc(sim, 'ranger', 5, 0, 0);
    expect(ranger.derived.armor).toBe(20);
  });

  it('changes stats when worn and when taken off', () => {
    const sim = new Sim(1);
    const ranger = spawnMerc(sim, 'ranger', 5, 0, 0);
    const before = ranger.derived.armor;
    const hood = plainItem(BASE_BY_ID.get('hood')!);
    ranger.equip(EquipSlot.Head, hood);
    expect(ranger.derived.armor).toBe(before + hood.rolls.armor!);
    ranger.unequip(EquipSlot.Head);
    expect(ranger.derived.armor).toBe(before);
  });
});

describe('the pack', () => {
  it('holds 30 stacks and then refuses, with no weight limit', () => {
    const pack = new Pack();
    const hauberk = BASE_BY_ID.get('hauberk')!;
    for (let i = 0; i < pack.slots; i++) {
      expect(pack.add(plainItem(hauberk))).toBe(true);
    }
    expect(pack.add(plainItem(hauberk))).toBe(false);
  });

  it('hands gear to a merc who can use it, and puts the old piece in the pack', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 0, 0);
    const vanguard = spawnMerc(sim, 'vanguard', 5, 10, 0);
    const pack = new Pack();
    const bow = plainItem(BASE_BY_ID.get('huntingBow')!);
    const mace = plainItem(BASE_BY_ID.get('flangedMace')!);
    pack.add(bow);
    pack.add(mace);
    expect(equipFromPack(sim, bearer, pack, vanguard, bow.uid)).toMatch(/cannot use/);
    expect(equipFromPack(sim, bearer, pack, vanguard, mace.uid)).toBeNull();
    expect(vanguard.equipment.get(EquipSlot.Weapon)).toBe(mace);
    expect(pack.items.some((i) => i.base.id === 'armingSword')).toBe(true);
    expect(unequipToPack(sim, bearer, pack, vanguard, EquipSlot.Weapon)).toBeNull();
    expect(vanguard.equipment.has(EquipSlot.Weapon)).toBe(false);
  });

  it('in a fight, hands gear over only from next to the merc', () => {
    const sim = new Sim(1);
    const bearer = spawnBearer(sim, 0, 0);
    const vanguard = spawnMerc(sim, 'vanguard', 5, 6, 0);
    expect(cannotHand(sim, bearer, vanguard)).toBeNull();
    spawnMonster(sim, 'crawler', 3, 3).aware = true;
    expect(cannotHand(sim, bearer, vanguard)).toMatch(/stand next to/);
    vanguard.x = 1;
    expect(cannotHand(sim, bearer, vanguard)).toBeNull();
  });
});

// Just what the kill listener reads of a run; it records what it scatters
function dropRun(sim: Sim, bearer: Unit, stage: Stage, dropped: Item[]): GameState {
  const g = {
    sim,
    bearer,
    stage,
    slain: 0,
    stageIndex: stage.index,
    streams: new RunStreams('LOOT'),
    pack: new Pack(),
    compendium: { beat: () => undefined },
    effects: { levelUp: () => undefined },
    hooks: {},
    bonus: null,
    bonusMet: null,
    prize: null,
    shake: 0,
    souls: 0,
    over: false,
    offers: [],
    views: { snap: () => undefined },
    mercs: () => [...sim.units].filter((u) => u.side === Side.Party && u !== bearer),
    scatter: (items: Item[]) => {
      dropped.push(...items);
    },
    say: () => undefined,
    itemsChanged: () => undefined,
  } as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
  watchSim(g);
  return g;
}

function enterArea(dropped: Item[], index = 3, seed = 3): { sim: Sim; g: GameState } {
  const sim = new Sim(1);
  sim.setWorld([{ x0: 0, z0: 0, x1: 200, z1: 200 }]);
  const bearer = spawnBearer(sim, 1, 1);
  spawnMerc(sim, 'vanguard', 7, 2, 1);
  const stage = generateStage(new RNG(seed), index, { kind: 'combat', ahead: ['combat'] });
  enterStage(sim, stage);
  return { sim, g: dropRun(sim, bearer, stage, dropped) };
}

const slayAll = (sim: Sim): number => {
  const killer = [...sim.units].find((u) => u.side === Side.Party)!;
  const targets = [...sim.units].filter((u) => u.side === Side.Monster && !u.still);
  for (const m of targets) {
    killer.hit(m, { kind: DamageKind.True, fixed: 999999 });
  }
  return targets.length;
};

describe('monster drops', () => {
  it('are gold and cards only, over a thousand deaths through the kill listener', () => {
    const dropped: Item[] = [];
    let deaths = 0;
    for (let seed = 1; deaths < 1000; seed++) {
      const { sim } = enterArea(dropped, seed % 12, seed);
      deaths += slayAll(sim);
    }
    expect(deaths).toBeGreaterThanOrEqual(1000);
    for (const item of dropped) {
      expect([ItemType.Gold, ItemType.Card]).toContain(item.base.type);
      expect(item.base.potion).toBeFalsy();
    }
    expect(dropped.some((i) => i.base.type === ItemType.Gold)).toBe(true);
  });

  it('are the same draws as rollGoldDrop and rollCardDrop give', () => {
    const rng = new RNG(11);
    for (let i = 0; i < 1000; i++) {
      const rank = [Rank.Normal, Rank.Elite, Rank.Boss][i % 3];
      for (const item of [...rollGoldDrop(rng, 6, 1), ...rollCardDrop(rng, 'husk', rank)]) {
        expect([ItemType.Gold, ItemType.Card]).toContain(item.base.type);
      }
    }
  });
});

describe('a cleared area’s Cards chest', () => {
  it('holds at least one card, in every kind of area', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const { sim, g } = enterArea([], seed % 12, seed);
      slayAll(sim);
      const spoils = spoilsOf(g, 'cards', new RNG(seed), 6, false);
      expect(spoils.some((i) => i.base.type === ItemType.Card)).toBe(true);
      expect(spoils.some((i) => i.base.type < ItemType.Gold)).toBe(false);
    }
  });
});

describe('saves from before the Cards reward', () => {
  it('store no reward, so an Items road is rebuilt from the seed as Cards', () => {
    // A save holds the seed and the party's place, never a map node or its
    // reward. The road rolls the same draw over the same three kinds in the
    // same order, so the Items road of an old save is the Cards road.
    const source = readFileSync('src/game/save.ts', 'utf8').replaceAll(/\/\*[\s\S]*?\*\//g, '');
    expect(source).not.toMatch(/reward/i);
    expect(REWARDS).toEqual(['gold', 'cards', 'lives']);
    const map = (): string[] => {
      const rng = new RNG(5);
      const layer = generateLayerMap(rng, 1, 0, false);
      for (const step of MAP_ROLLS) {
        step(rng, layer, { phase: 0, rating: 1 });
      }
      return layer.columns.flat().map((n) => n.reward ?? '');
    };
    expect(map()).toEqual(map());
    expect(map()).toContain('cards');
    expect(map()).not.toContain('items');
  });
});
