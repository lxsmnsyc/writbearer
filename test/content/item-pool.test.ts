import { describe, expect, it } from 'vitest';
import { ITEM_ABILITIES } from '../../src/content/item-abilities';
import { hiddenOf, statsOf } from '../../src/content/item-pool/make';
import { BASE_BY_ID, ITEM_POOL } from '../../src/content/items';
import type { JobKind } from '../../src/content/jobs';
import { spawnMerc } from '../../src/content/roster';
import { makeItem, priceOf } from '../../src/game/recipes';
import { CONTROL_STATUSES, type ItemBase, type ItemRole, ItemTier } from '../../src/sim/item';
import Sim from '../../src/sim/sim';
import { Category, type Derived, type Modifier } from '../../src/sim/stats';
import { DamageKind, Range } from '../../src/sim/types';

// items-v2 v7, copied from the contract's tables

const C = CONTROL_STATUSES;
const PHYS: Modifier = { reduce: Category.Kind, key: DamageKind.Physical, percent: 5 };
const MAG: Modifier = { reduce: Category.Kind, key: DamageKind.Magical, percent: 5 };
const RANGED: Modifier = { amplify: Category.AttackRange, key: Range.Ranged, percent: 8 };

const atk = (n: number): Modifier[] => [
  { stat: 'atkMin', add: n },
  { stat: 'atkMax', add: n },
];
const matk = (n: number): Modifier[] => [
  { stat: 'matkMin', add: n },
  { stat: 'matkMax', add: n },
];
const add = (stat: keyof Derived, n: number): Modifier => ({ stat, add: n });

interface Row {
  id: string;
  name: string;
  parts?: string[];
  roles?: ItemRole[];
  modifiers: Modifier[];
  ability?: [kind: string, id: string];
}

const COMPONENTS: Row[] = [
  { id: 'whetstone', name: 'Whetstone', modifiers: atk(10) },
  { id: 'quickGloves', name: 'Quick Gloves', modifiers: [add('attackSpeed', 15)] },
  { id: 'inkStone', name: 'Ink Stone', modifiers: matk(10) },
  { id: 'bloodstone', name: 'Bloodstone', modifiers: [add('maxHp', 80)] },
  { id: 'mendingMoss', name: 'Mending Moss', modifiers: [add('hpRegen', 2)] },
  { id: 'manaCrystal', name: 'Mana Crystal', modifiers: [add('maxMana', 40)] },
  { id: 'sagesPearl', name: "Sage's Pearl", modifiers: [add('manaRegen', 0.4)] },
  { id: 'ironPlate', name: 'Iron Plate', modifiers: [add('armor', 15)] },
  { id: 'wardingCloth', name: 'Warding Cloth', modifiers: [add('resistance', 15)] },
  { id: 'hawkLens', name: 'Hawk Lens', modifiers: [add('accuracy', 10)] },
  { id: 'featherBand', name: 'Feather Band', modifiers: [add('evasion', 10)] },
  { id: 'luckyCoin', name: 'Lucky Coin', modifiers: [add('crit', 5)] },
];

const PAIRS: Row[] = [
  {
    id: 'vitalCharm',
    name: 'Vital Charm',
    parts: ['bloodstone', 'mendingMoss'],
    roles: ['support', 'tank'],
    modifiers: [add('maxHp', 80), add('hpRegen', 2), { heal: 'taken', percent: 10 }],
  },
  {
    id: 'chapelBell',
    name: 'Chapel Bell',
    parts: ['mendingMoss', 'sagesPearl'],
    roles: ['support'],
    modifiers: [add('hpRegen', 2), add('manaRegen', 0.4), { heal: 'dealt', percent: 10 }],
  },
  {
    id: 'prayerLocket',
    name: 'Prayer Locket',
    parts: ['manaCrystal', 'sagesPearl'],
    roles: ['support', 'caster'],
    modifiers: [add('maxMana', 40), add('manaRegen', 0.4), add('manaCostCut', 5)],
  },
  {
    id: 'spikedPlate',
    name: 'Spiked Plate',
    parts: ['ironPlate', 'bloodstone'],
    roles: ['tank'],
    modifiers: [add('armor', 15), add('maxHp', 80), PHYS],
  },
  {
    id: 'wardMantle',
    name: 'Ward Mantle',
    parts: ['ironPlate', 'wardingCloth'],
    roles: ['tank'],
    modifiers: [add('armor', 15), add('resistance', 15), { buildupTaken: C, factor: 0.9 }],
  },
  {
    id: 'shadowVeil',
    name: 'Shadow Veil',
    parts: ['featherBand', 'wardingCloth'],
    roles: ['tank', 'control'],
    modifiers: [add('evasion', 10), add('resistance', 15), MAG],
  },
  {
    id: 'bladeRing',
    name: 'Blade Ring',
    parts: ['whetstone', 'quickGloves'],
    roles: ['damage'],
    modifiers: [...atk(10), add('attackSpeed', 15), add('lifesteal', 5)],
  },
  {
    id: 'killersEdge',
    name: "Killer's Edge",
    parts: ['whetstone', 'luckyCoin'],
    roles: ['damage'],
    modifiers: [...atk(10), add('crit', 5), add('critDamage', 15)],
  },
  {
    id: 'marksmansLens',
    name: "Marksman's Lens",
    parts: ['hawkLens', 'luckyCoin'],
    roles: ['damage'],
    modifiers: [add('accuracy', 10), add('crit', 5), RANGED],
  },
  {
    id: 'focusStone',
    name: 'Focus Stone',
    parts: ['inkStone', 'manaCrystal'],
    roles: ['caster'],
    modifiers: [...matk(10), add('maxMana', 40), add('cooldownCut', 5)],
  },
  {
    id: 'scholarsLocket',
    name: "Scholar's Locket",
    parts: ['inkStone', 'sagesPearl'],
    roles: ['caster'],
    modifiers: [
      ...matk(10),
      add('manaRegen', 0.4),
      { amplify: Category.Kind, key: DamageKind.Magical, percent: 5 },
    ],
  },
  {
    id: 'seersLens',
    name: "Seer's Lens",
    parts: ['hawkLens', 'inkStone'],
    roles: ['control', 'caster'],
    modifiers: [add('accuracy', 10), ...matk(10), { buildupDealt: C, percent: 10 }],
  },
  {
    id: 'snareCord',
    name: 'Snare Cord',
    parts: ['hawkLens', 'quickGloves'],
    roles: ['control', 'damage'],
    modifiers: [add('accuracy', 10), add('attackSpeed', 15), { statusTime: C, add: 0.5 }],
  },
];

const FINISHED: Row[] = [
  {
    id: 'hymnal',
    name: 'Hymnal',
    parts: ['chapelBell', 'mendingMoss'],
    roles: ['support'],
    modifiers: [add('hpRegen', 4), add('manaRegen', 0.4), { heal: 'dealt', percent: 25 }],
    ability: ['passive', 'echo'],
  },
  {
    id: 'pilgrimsLantern',
    name: "Pilgrim's Lantern",
    parts: ['vitalCharm', 'sagesPearl'],
    roles: ['support'],
    modifiers: [
      add('maxHp', 80),
      add('hpRegen', 2),
      add('manaRegen', 0.4),
      { heal: 'taken', percent: 10 },
    ],
    ability: ['aura', 'lanternLight'],
  },
  {
    id: 'sanctuaryBell',
    name: 'Sanctuary Bell',
    parts: ['prayerLocket', 'bloodstone'],
    roles: ['support'],
    modifiers: [add('maxMana', 40), add('manaRegen', 0.4), add('maxHp', 80), add('manaCostCut', 5)],
    ability: ['active', 'toll'],
  },
  {
    id: 'reaversFang',
    name: "Reaver's Fang",
    parts: ['bladeRing', 'whetstone'],
    roles: ['damage'],
    modifiers: [...atk(20), add('attackSpeed', 15), add('lifesteal', 15)],
    ability: ['passive', 'cleave'],
  },
  {
    id: 'executionersEdge',
    name: "Executioner's Edge",
    parts: ['killersEdge', 'luckyCoin'],
    roles: ['damage'],
    modifiers: [...atk(10), add('crit', 10), add('critDamage', 40)],
    ability: ['passive', 'bash'],
  },
  {
    id: 'warHorn',
    name: 'War Horn',
    parts: ['marksmansLens', 'quickGloves'],
    roles: ['damage'],
    modifiers: [add('accuracy', 10), add('crit', 5), add('attackSpeed', 15), RANGED],
    ability: ['aura', 'warCadence'],
  },
  {
    id: 'briarPlate',
    name: 'Briar Plate',
    parts: ['spikedPlate', 'ironPlate'],
    roles: ['tank'],
    modifiers: [add('armor', 30), add('maxHp', 80), { ...PHYS, percent: 10 }],
    ability: ['passive', 'briarReturn'],
  },
  {
    id: 'oathRing',
    name: 'Oath Ring',
    parts: ['vitalCharm', 'bloodstone'],
    roles: ['tank'],
    modifiers: [add('maxHp', 160), add('hpRegen', 2), add('hpRegenAmp', 200)],
    ability: ['passive', 'lastOath'],
  },
  {
    id: 'bastionShield',
    name: 'Bastion Shield',
    parts: ['wardMantle', 'ironPlate'],
    roles: ['tank'],
    modifiers: [add('armor', 30), add('resistance', 15), { buildupTaken: C, factor: 0.8 }],
    ability: ['active', 'standFast'],
  },
  {
    id: 'sorcerersCrown',
    name: "Sorcerer's Crown",
    parts: ['scholarsLocket', 'inkStone'],
    roles: ['caster'],
    modifiers: [
      ...matk(20),
      add('manaRegen', 0.4),
      { amplify: Category.Kind, key: DamageKind.Magical, percent: 15 },
    ],
    ability: ['passive', 'arc'],
  },
  {
    id: 'hourglass',
    name: 'Hourglass',
    parts: ['focusStone', 'manaCrystal'],
    roles: ['caster'],
    modifiers: [...matk(10), add('maxMana', 80), add('cooldownCut', 20)],
    ability: ['passive', 'rewind'],
  },
  {
    id: 'manaFont',
    name: 'Mana Font',
    parts: ['prayerLocket', 'sagesPearl'],
    roles: ['caster'],
    modifiers: [add('maxMana', 40), add('manaRegen', 0.8)],
    ability: ['aura', 'wellspring'],
  },
  {
    id: 'bindersChain',
    name: "Binder's Chain",
    parts: ['snareCord', 'hawkLens'],
    roles: ['control'],
    modifiers: [add('accuracy', 20), add('attackSpeed', 15), { statusTime: C, add: 1.5 }],
    ability: ['passive', 'maim'],
  },
  {
    id: 'hexingLens',
    name: 'Hexing Lens',
    parts: ['seersLens', 'inkStone'],
    roles: ['control'],
    modifiers: [add('accuracy', 10), ...matk(20), { buildupDealt: C, percent: 30 }],
    ability: ['passive', 'hexMark'],
  },
  {
    id: 'bindingBolas',
    name: 'Binding Bolas',
    parts: ['shadowVeil', 'hawkLens'],
    roles: ['control'],
    modifiers: [add('evasion', 10), add('resistance', 15), add('accuracy', 10), MAG],
    ability: ['active', 'snare'],
  },
];

const TIERS: [ItemTier, Row[]][] = [
  [ItemTier.Component, COMPONENTS],
  [ItemTier.Pair, PAIRS],
  [ItemTier.Finished, FINISHED],
];

const get = (id: string): ItemBase => BASE_BY_ID.get(id)!;

// Sums flat stat adds by stat, the way deriveStats adds them
function statSums(modifiers: readonly Modifier[]): Map<string, number> {
  const out = new Map<string, number>();
  for (const m of modifiers) {
    if ('stat' in m && m.add !== undefined) {
      out.set(m.stat, (out.get(m.stat) ?? 0) + m.add);
    }
  }
  return out;
}

const close = (a: Map<string, number>, b: Map<string, number>): void => {
  expect([...a.keys()].toSorted()).toEqual([...b.keys()].toSorted());
  for (const [k, v] of a) {
    expect(b.get(k), k).toBeCloseTo(v, 6);
  }
};

describe('item pool', () => {
  it('holds the 40 items of the contract and nothing else', () => {
    expect(ITEM_POOL).toHaveLength(40);
    const ids = ITEM_POOL.map((b) => b.id);
    expect(ids).toEqual([...COMPONENTS, ...PAIRS, ...FINISHED].map((r) => r.id));
    for (const base of ITEM_POOL) {
      expect(BASE_BY_ID.get(base.id), base.id).toBe(base);
    }
  });

  it('gives each item its name, tier, sockets, recipe, roles and modifiers', () => {
    const sockets = { [ItemTier.Component]: 3, [ItemTier.Pair]: 2, [ItemTier.Finished]: 1 };
    const fee = { [ItemTier.Component]: 0, [ItemTier.Pair]: 100, [ItemTier.Finished]: 200 };
    for (const [tier, rows] of TIERS) {
      for (const row of rows) {
        const base = get(row.id);
        expect(base.name, row.id).toBe(row.name);
        expect(base.tier, row.id).toBe(tier);
        expect(base.maxSockets, row.id).toBe(sockets[tier]);
        expect(base.roles, row.id).toEqual(row.roles);
        expect(base.modifiers, row.id).toEqual(row.modifiers);
        if (tier === ItemTier.Component) {
          expect(base.recipe, row.id).toBeUndefined();
          expect(base.price, row.id).toBe(100);
        } else {
          expect(base.recipe, row.id).toEqual({ parts: row.parts, fee: fee[tier] });
        }
      }
    }
  });

  it('builds every recipe from parts in the pool, one tier down', () => {
    const pool = new Set(ITEM_POOL);
    for (const base of ITEM_POOL) {
      for (const id of base.recipe?.parts ?? []) {
        const part = BASE_BY_ID.get(id);
        expect(part && pool.has(part), `${base.id} ${id}`).toBe(true);
      }
    }
    for (const row of FINISHED) {
      const [pairPart, comp] = row.parts!.map(get);
      expect([pairPart.tier, comp.tier], row.id).toEqual([ItemTier.Pair, ItemTier.Component]);
    }
    for (const row of PAIRS) {
      expect(
        row.parts!.map((id) => get(id).tier),
        row.id,
      ).toEqual([1, 1]);
    }
  });

  it("gives a pair its parts' stats plus one hidden modifier", () => {
    for (const row of PAIRS) {
      const base = get(row.id);
      const hidden = hiddenOf(base);
      expect(hidden, row.id).toBeDefined();
      expect(
        base.modifiers!.filter((m) => m === hidden),
        row.id,
      ).toHaveLength(1);
      const parts = row.parts!.flatMap((id) => [...get(id).modifiers!]);
      close(statSums(parts), statSums(statsOf(base)));
      expect(base.modifiers, row.id).toHaveLength(statsOf(base).length + 1);
    }
  });

  it("gives a finished item the sum of its parts' stats", () => {
    for (const row of FINISHED) {
      const base = get(row.id);
      const parts = row.parts!.flatMap((id) => statsOf(get(id)));
      close(statSums(parts), statSums(statsOf(base)));
    }
    expect(hiddenOf(get('manaFont'))).toBeUndefined();
  });

  it('gives every built item roles and each role at least 3 finished items', () => {
    const count = new Map<ItemRole, number>();
    for (const base of ITEM_POOL) {
      if (base.tier === ItemTier.Component) {
        continue;
      }
      expect(base.roles?.length, base.id).toBeGreaterThan(0);
      if (base.tier === ItemTier.Finished) {
        for (const role of base.roles!) {
          count.set(role, (count.get(role) ?? 0) + 1);
        }
      }
    }
    for (const role of ['support', 'damage', 'tank', 'caster', 'control'] as const) {
      expect(count.get(role), role).toBeGreaterThanOrEqual(3);
    }
  });

  it('prices components 100, pairs 300 and finished items 600', () => {
    const price = { [ItemTier.Component]: 100, [ItemTier.Pair]: 300, [ItemTier.Finished]: 600 };
    for (const base of ITEM_POOL) {
      expect(priceOf(base), base.id).toBe(price[base.tier!]);
    }
  });

  it("gives every finished item exactly the contract's ability, and no other tier one", () => {
    for (const row of FINISHED) {
      const base = get(row.id);
      const [kind, id] = row.ability!;
      expect(base.ability, row.id).toBe(ITEM_ABILITIES[id]);
      expect(base.ability?.kind, row.id).toBe(kind);
    }
    expect(new Set(FINISHED.map((r) => r.ability![1])).size).toBe(15);
    for (const base of ITEM_POOL) {
      if (base.tier !== ItemTier.Finished) {
        expect(base.ability, base.id).toBeUndefined();
      }
    }
  });
});

// The stats a merc gains from wearing one item
function gain(job: JobKind, id: string): Record<string, number> {
  const merc = spawnMerc(new Sim(1), job, 5, 0, 0);
  const before: Record<string, number> = { ...merc.derived };
  merc.equip(0, makeItem(get(id), 0));
  const out: Record<string, number> = {};
  const after: Record<string, number> = { ...merc.derived };
  for (const [key, value] of Object.entries(before)) {
    const d = after[key] - value;
    if (Math.abs(d) > 1e-9) {
      out[key] = d;
    }
  }
  return out;
}

describe('a worn built item', () => {
  it.each([
    ['bladeRing', { atkMin: 10, atkMax: 10, attackSpeed: 15, lifesteal: 5 }],
    ['reaversFang', { atkMin: 20, atkMax: 20, attackSpeed: 15, lifesteal: 15 }],
    ['spikedPlate', { armor: 15, maxHp: 80 }],
    ['briarPlate', { armor: 30, maxHp: 80 }],
    ['chapelBell', { hpRegen: 2, manaRegen: 0.4 }],
    ['hymnal', { hpRegen: 4, manaRegen: 0.4 }],
    ['focusStone', { matkMin: 10, matkMax: 10, maxMana: 40, cooldownCut: 5 }],
    ['hourglass', { matkMin: 10, matkMax: 10, maxMana: 80, cooldownCut: 20 }],
    ['snareCord', { accuracy: 10, attackSpeed: 15 }],
    ['bindersChain', { accuracy: 20, attackSpeed: 15 }],
  ])('%s adds its summed stats', (id, want) => {
    const got = gain('sellsword', id);
    for (const [key, value] of Object.entries(want)) {
      expect(got[key], `${id} ${key}`).toBeCloseTo(value, 6);
    }
  });

  it("swings faster with Reaver's Fang and holds Briar Plate's armor and health", () => {
    expect(gain('sellsword', 'reaversFang').attackSpeed).toBe(15);
    const briar = gain('vanguard', 'briarPlate');
    expect(briar.armor).toBe(30);
    expect(briar.maxHp).toBe(80);
  });
});
