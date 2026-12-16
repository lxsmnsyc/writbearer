import { describe, expect, it, vi } from 'vitest';
import { CARDS } from '../../src/content/cards';
import {
  BLADE_RING,
  BLOODSTONE,
  BRIAR_PLATE,
  IRON_PLATE,
  ITEM_POOL,
  QUICK_GLOVES,
  REAVERS_FANG,
  SPIKED_PLATE,
  WHETSTONE,
} from '../../src/content/items';
import type { JobKind } from '../../src/content/jobs';
import { spawnMerc } from '../../src/content/roster';
import { Pack } from '../../src/game/inventory';
import {
  buildItem,
  buildsInto,
  buyComponent,
  buyWeaponTier,
  costToBuild,
  makeItem,
  priceOf,
  purchase,
  sellItem,
  sellPrice,
  shopGroups,
} from '../../src/game/recipes';
import { sellValue } from '../../src/game/town';
import { buy, visitOf } from '../../src/game/game/merchant';
import { reset } from '../../src/game/game/run';
import GameState from '../../src/game/game/state';
import { ItemTier, SOCKETS, canBuildFrom } from '../../src/sim/item';
import Sim from '../../src/sim/sim';
import { visitShop } from '../support/run-sim';

vi.mock('../../src/render/renderer', () => ({
  default: class {
    snapCamera = vi.fn();
  },
  H: 1,
  W: 1,
  SCALE: 1,
  labelColor: () => '#fff',
}));

const CANVAS = {} as HTMLCanvasElement; // oxlint-disable-line typescript/no-unsafe-type-assertion

// A merc with empty slots and a pack with gold
function shop(
  gold: number,
  job: JobKind = 'vanguard',
): { pack: Pack; merc: ReturnType<typeof spawnMerc> } {
  const sim = new Sim(1);
  const merc = spawnMerc(sim, job, 5, 3, 3);
  const pack = new Pack();
  pack.gold = gold;
  return { pack, merc };
}

describe('the item pool', () => {
  it('prices each tier flat: 100, 300, 600', () => {
    for (const base of ITEM_POOL) {
      expect(priceOf(base)).toBe({ 1: 100, 2: 300, 3: 600 }[base.tier!]);
    }
  });

  it('names only parts that exist, and derives what each part builds into', () => {
    const ids = new Set(ITEM_POOL.map((b) => b.id));
    for (const base of ITEM_POOL) {
      for (const id of base.recipe?.parts ?? []) {
        expect(ids.has(id)).toBe(true);
      }
    }
    expect(buildsInto(WHETSTONE)).toEqual(expect.arrayContaining([BLADE_RING, REAVERS_FANG]));
    expect(buildsInto(REAVERS_FANG)).toEqual([]);
  });

  it('lists the components first, then each role', () => {
    const groups = shopGroups();
    expect(groups[0].title).toBe('Components');
    expect(groups[0].items).toHaveLength(12);
    expect(groups.slice(1).map((g) => g.title)).toEqual([
      'Tank',
      'Support',
      'Damage',
      'Caster',
      'Control',
    ]);
  });
});

describe('buying and building', () => {
  it('buys a component onto a free slot, with 3 sockets', () => {
    const { pack, merc } = shop(250);
    expect(buyComponent({ pack, merc }, WHETSTONE, 1)).toBeNull();
    expect(pack.gold).toBe(150);
    const item = merc.equipment.get(0)!;
    expect(item.base).toBe(WHETSTONE);
    expect(item.sockets).toBe(3);
    expect(item.visit).toBe(1);
    // A built item cannot be bought plain
    expect(buyComponent({ pack, merc }, BLADE_RING, 1)).toMatch(/built, not bought/);
  });

  it('refuses a component it cannot pay for', () => {
    const { pack, merc } = shop(60);
    expect(buyComponent({ pack, merc }, WHETSTONE, 1)).toMatch(/costs 100 gold/);
    expect(pack.gold).toBe(60);
    expect(merc.equipment.size).toBe(0);
  });

  it('builds a pair: takes the parts and the fee and yields the item with 2 sockets', () => {
    const { pack, merc } = shop(500);
    const atk = merc.derived.atkMin;
    buyComponent({ pack, merc }, WHETSTONE, 1);
    // One part in the pack, one worn
    buyComponent({ pack, merc: null }, QUICK_GLOVES, 1);
    expect(pack.items.map((i) => i.base)).toEqual([QUICK_GLOVES]);
    expect(costToBuild(BLADE_RING, { pack, merc })).toBe(100);
    expect(buildItem({ pack, merc }, BLADE_RING, 1)).toBeNull();
    expect(pack.gold).toBe(500 - 200 - 100);
    expect(pack.items).toHaveLength(0);
    const ring = merc.equipment.get(0)!;
    expect(ring.base).toBe(BLADE_RING);
    expect(ring.sockets).toBe(SOCKETS[ItemTier.Pair]);
    expect(merc.equipment.size).toBe(1);
    // Both parts' stats and the light hidden stat
    expect(merc.derived.atkMin).toBe(atk + 10);
    expect(merc.derived.attackSpeed).toBe(15);
    expect(merc.derived.lifesteal).toBe(5);
  });

  it('builds a finished item with 1 socket, its hidden stat replacing the pair one', () => {
    const { pack, merc } = shop(2000);
    const armor = merc.derived.armor;
    for (const part of [IRON_PLATE, BLOODSTONE]) {
      buyComponent({ pack, merc }, part, 2);
    }
    expect(buildItem({ pack, merc }, SPIKED_PLATE, 2)).toBeNull();
    buyComponent({ pack, merc }, IRON_PLATE, 2);
    expect(buildItem({ pack, merc }, BRIAR_PLATE, 2)).toBeNull();
    expect(pack.gold).toBe(2000 - 600);
    const plate = [...merc.equipment.values()];
    expect(plate.map((i) => i.base)).toEqual([BRIAR_PLATE]);
    expect(plate[0].sockets).toBe(1);
    expect(merc.derived.armor).toBeGreaterThan(armor + 25);
    expect(BRIAR_PLATE.modifiers!.filter((m) => 'reduce' in m)).toHaveLength(1);
  });

  it('buys a finished item in one step: missing parts, the pair, then the build', () => {
    const { pack, merc } = shop(1000);
    // One component already held lowers what is owed
    buyComponent({ pack, merc }, WHETSTONE, 1);
    expect(costToBuild(REAVERS_FANG, { pack, merc })).toBe(500);
    expect(purchase({ pack, merc }, REAVERS_FANG, 1)).toBeNull();
    expect(pack.gold).toBe(1000 - 600);
    expect([...merc.equipment.values()].map((i) => i.base)).toEqual([REAVERS_FANG]);
    expect(pack.items).toHaveLength(0);
  });

  it('buys nothing when the whole price is short', () => {
    const { pack, merc } = shop(250);
    expect(purchase({ pack, merc }, BLADE_RING, 1)).toBe(
      'The Blade Ring costs 300 gold more. You have 250.',
    );
    expect(pack.gold).toBe(250);
    expect(merc.equipment.size).toBe(0);
  });

  it('refuses a build with a part missing and says which', () => {
    const { pack, merc } = shop(500);
    buyComponent({ pack, merc }, WHETSTONE, 1);
    expect(buildItem({ pack, merc }, BLADE_RING, 1)).toBe('The Blade Ring needs a Quick Gloves.');
    expect(costToBuild(BLADE_RING, { pack, merc })).toBe(200);
    expect(merc.equipment.get(0)!.base).toBe(WHETSTONE);
    expect(pack.gold).toBe(400);
  });

  it('refuses a part holding a card, with the reason', () => {
    const { pack, merc } = shop(500);
    buyComponent({ pack, merc }, WHETSTONE, 1);
    buyComponent({ pack, merc }, QUICK_GLOVES, 1);
    const whetstone = merc.equipment.get(0)!;
    whetstone.cards.push(CARDS[0]);
    expect(canBuildFrom(whetstone)).toBe(false);
    expect(buildItem({ pack, merc }, BLADE_RING, 1)).toBe(
      'The Whetstone holds a card, so it cannot go into a recipe.',
    );
    expect(pack.gold).toBe(300);
    expect(merc.equipment.size).toBe(2);
    // A clean copy in the pack is taken in its place
    buyComponent({ pack, merc: null }, WHETSTONE, 1);
    expect(buildItem({ pack, merc }, BLADE_RING, 1)).toBeNull();
    expect(merc.equipment.get(0)).toBe(whetstone);
  });
});

describe('selling back', () => {
  it('returns all of the price in the visit of purchase, half after', () => {
    const { pack, merc } = shop(1000);
    buyComponent({ pack, merc }, WHETSTONE, 1);
    buyComponent({ pack, merc }, QUICK_GLOVES, 1);
    buildItem({ pack, merc }, BLADE_RING, 1);
    const ring = merc.equipment.get(0)!;
    expect(sellPrice(ring, 1)).toBe(300);
    expect(sellPrice(ring, 2)).toBe(150);
    expect(sellItem({ pack, merc }, { slot: 0 }, 2)).toBeNull();
    expect(pack.gold).toBe(1000 - 300 + 150);
    expect(merc.equipment.size).toBe(0);
    // In the same visit, all of it back
    buyComponent({ pack, merc: null }, WHETSTONE, 2);
    const uid = pack.items[0].uid;
    expect(sellItem({ pack, merc }, { uid }, 2)).toBeNull();
    expect(pack.gold).toBe(850);
    // The market stall pays half, never the full refund
    expect(sellValue(makeItem(REAVERS_FANG, 2))).toBe(300);
  });
});

describe('weapon tiers', () => {
  it('raises the weapon a tier for gold, up to tier 3', () => {
    const { pack, merc } = shop(700, 'ranger');
    const atk = merc.derived.atkMax;
    expect(buyWeaponTier(pack, merc)).toBeNull();
    expect(merc.weaponLevel).toBe(2);
    expect(pack.gold).toBe(500);
    expect(merc.derived.atkMax).toBeGreaterThan(atk);
    expect(buyWeaponTier(pack, merc)).toBeNull();
    expect(merc.weaponLevel).toBe(3);
    expect(pack.gold).toBe(100);
    expect(buyWeaponTier(pack, merc)).toMatch(/last tier/);
  });

  it('refuses a tier it cannot pay for', () => {
    const { pack, merc } = shop(150);
    expect(buyWeaponTier(pack, merc)).toMatch(/costs 200 gold/);
    expect(merc.weaponLevel).toBe(1);
  });
});

describe('the merchant at the Guild House', () => {
  it('stands in the Guild House, trades only there', () => {
    const g = new GameState(
      CANVAS,
      {},
      { seed: 'recipes', party: ['vanguard', 'ranger'], area: 1, station: true },
    );
    reset(g, null, 'recipes');
    expect(g.stage.kind).toBe('guild');
    expect(visitOf(g)).toBe(1);
    // A component goes on the merc's free slot
    g.pack.gold = 300;
    const [merc] = g.mercs();
    expect(buy(g, 'whetstone', merc)).toBeNull();
    expect(merc.equipment.get(0)?.base).toBe(WHETSTONE);
    expect(g.pack.gold).toBe(200);
    // Away from the Guild House it does not trade
    g.stage.kind = 'fork';
    expect(visitOf(g)).toBe(0);
    expect(buy(g, 'whetstone', merc)).toBe('The merchant trades only at the Guild House.');
    expect(g.pack.gold).toBe(200);
  });
});

describe('the run sim buy rule', () => {
  it('buys the cheapest missing part toward each aim, merc by merc, then weapon tier 2', () => {
    const sim = new Sim(1);
    const vanguard = spawnMerc(sim, 'vanguard', 5, 3, 3);
    const ranger = spawnMerc(sim, 'ranger', 5, 3, 4);
    const pack = new Pack();
    pack.gold = 400;
    expect(visitShop(pack, [vanguard, ranger], 1)).toBe(400);
    // Two components each, toward Briar Plate and Executioner's Edge: the
    // finished item's own component first (cheaper than its pair), then the pair's
    const names = (m: typeof vanguard): string[] => [...m.equipment.values()].map((i) => i.base.id);
    expect(names(vanguard)).toEqual(['ironPlate', 'ironPlate']);
    expect(names(ranger)).toEqual(['luckyCoin', 'whetstone']);
    // Enough gold finishes both aims, then raises both weapons
    pack.gold = 2000;
    visitShop(pack, [vanguard, ranger], 2);
    expect(names(vanguard)).toEqual(['briarPlate']);
    expect(names(ranger)).toEqual(['executionersEdge']);
    expect(vanguard.weaponLevel).toBe(2);
    expect(ranger.weaponLevel).toBe(2);
    expect(pack.gold).toBe(2000 - 2 * 400 - 2 * 200);
  });
});
