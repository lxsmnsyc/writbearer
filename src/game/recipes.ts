// The item merchant's rules (items-v2 "Item tiers and recipes", "Prices"):
// components are bought plain, pairs and finished items are built from exact
// parts plus a fee, items sell back for half, or in full in the visit they
// were bought in, and each merc's weapon steps up a tier for gold.
import { ITEM_POOL } from '../content/items';
import { plainItem } from '../gen/loot';
import {
  type Item,
  type ItemBase,
  type ItemRole,
  type ItemSlot,
  ItemTier,
  ItemType,
  SELL_SHARE,
  SLOT_INDEXES,
  SOCKETS,
  canBuildFrom,
} from '../sim/item';
import type Unit from '../sim/unit';
import { type WeaponLevel, nextWeaponCost, weaponOf } from '../sim/weapon';
import type { Pack } from './inventory';

/** The roles in the order the shop lists them. */
export const ROLES: readonly ItemRole[] = ['tank', 'support', 'damage', 'caster', 'control'];

export const ROLE_NAMES: Record<ItemRole, string> = {
  tank: 'Tank',
  support: 'Support',
  damage: 'Damage',
  caster: 'Caster',
  control: 'Control',
};

const POOL_BY_ID = new Map(ITEM_POOL.map((b) => [b.id, b]));

/** A pool item by its id. */
export const poolItem = (id: string): ItemBase | undefined => POOL_BY_ID.get(id);

/** Whether a base belongs to the shop's pool, which has a tier and a price. */
export const isPoolItem = (base: ItemBase): boolean => base.tier !== undefined;

/** A recipe's parts, in its order. */
export function partsOf(base: ItemBase): ItemBase[] {
  const out: ItemBase[] = [];
  for (const id of base.recipe?.parts ?? []) {
    const part = POOL_BY_ID.get(id);
    if (part) {
      out.push(part);
    }
  }
  return out;
}

/** The full price: the plain price, or the parts' full prices plus the fee, all the way down. */
export function priceOf(base: ItemBase): number {
  if (!base.recipe) {
    return base.price ?? 0;
  }
  let total = base.recipe.fee;
  for (const part of partsOf(base)) {
    total += priceOf(part);
  }
  return total;
}

/** Every item whose recipe lists this one. */
export function buildsInto(base: ItemBase): ItemBase[] {
  const out: ItemBase[] = [];
  for (const b of ITEM_POOL) {
    if (b.recipe?.parts.includes(base.id)) {
      out.push(b);
    }
  }
  return out;
}

/** The shop's pool grouped as it lists it: the components, then each role's pairs and finished items. */
export function shopGroups(): { title: string; role: ItemRole | null; items: ItemBase[] }[] {
  const groups: { title: string; role: ItemRole | null; items: ItemBase[] }[] = [
    { title: 'Components', role: null, items: [] },
  ];
  for (const role of ROLES) {
    groups.push({ title: ROLE_NAMES[role], role, items: [] });
  }
  for (const base of ITEM_POOL) {
    if (base.tier === ItemTier.Component) {
      groups[0].items.push(base);
    }
  }
  // Pairs before finished items in each role; an item of two roles shows in both
  for (const tier of [ItemTier.Pair, ItemTier.Finished]) {
    for (const base of ITEM_POOL) {
      if (base.tier !== tier) {
        continue;
      }
      for (const g of groups) {
        if (g.role && base.roles?.includes(g.role)) {
          g.items.push(base);
        }
      }
    }
  }
  return groups.filter((g) => g.items.length > 0);
}

/** A new copy of a pool item, with its tier's sockets, bought in `visit`. */
export function makeItem(base: ItemBase, visit: number): Item {
  const item = plainItem(base);
  item.sockets = SOCKETS[base.tier ?? ItemTier.Component];
  item.visit = visit;
  return item;
}

/** Where a merc's or the pack's items are held, for a build. */
export interface Holdings {
  pack: Pack;
  // The merc the build is for, whose slots are searched first; null for the pack only
  merc: Unit | null;
}

// One held copy: where it is, and the item
interface Held {
  item: Item;
  slot: ItemSlot | null;
}

// Every item the merc wears, then the pack's
function heldItems(h: Holdings): Held[] {
  const out: Held[] = [];
  if (h.merc) {
    for (const slot of SLOT_INDEXES) {
      const item = h.merc.equipment.get(slot);
      if (item) {
        out.push({ item, slot });
      }
    }
  }
  for (const item of h.pack.items) {
    out.push({ item, slot: null });
  }
  return out;
}

// The copies a recipe would take, each part once, card-free copies first.
// `missing` lists parts with no copy; `carded` parts held only with cards in them.
function findParts(
  target: ItemBase,
  h: Holdings,
): { found: Held[]; missing: ItemBase[]; carded: ItemBase[] } {
  const held = heldItems(h);
  const used = new Set<Item>();
  const found: Held[] = [];
  const missing: ItemBase[] = [];
  const carded: ItemBase[] = [];
  for (const part of partsOf(target)) {
    const copies = held.filter((x) => x.item.base === part && !used.has(x.item));
    const free = copies.find((x) => canBuildFrom(x.item));
    if (free) {
      used.add(free.item);
      found.push(free);
    } else if (copies.length > 0) {
      carded.push(part);
    } else {
      missing.push(part);
    }
  }
  return { found, missing, carded };
}

// What buying `target` whole takes: the components to buy and the items to
// build, parts before what they go into. Held card-free copies are claimed
// top down, so a part the target lists itself is not spent on a sub-recipe.
interface Plan {
  buys: ItemBase[];
  builds: ItemBase[];
}

function planBuild(target: ItemBase, pool: Item[], plan: Plan): void {
  const needed: ItemBase[] = [];
  for (const part of partsOf(target)) {
    const at = pool.findIndex((i) => i.base === part && canBuildFrom(i));
    if (at >= 0) {
      pool.splice(at, 1);
    } else {
      needed.push(part);
    }
  }
  for (const part of needed) {
    if (part.recipe) {
      planBuild(part, pool, plan);
      plan.builds.push(part);
    } else {
      plan.buys.push(part);
    }
  }
}

function getPlan(target: ItemBase, h: Holdings): Plan {
  const pool: Item[] = [];
  for (const held of heldItems(h)) {
    pool.push(held.item);
  }
  const plan: Plan = { buys: [], builds: [] };
  planBuild(target, pool, plan);
  return plan;
}

/** Gold still owed to build `target`: its fee, and every missing part bought or built. */
export function costToBuild(target: ItemBase, h: Holdings): number {
  const plan = getPlan(target, h);
  let total = target.recipe?.fee ?? priceOf(target);
  for (const part of plan.buys) {
    total += priceOf(part);
  }
  for (const part of plan.builds) {
    total += part.recipe?.fee ?? 0;
  }
  return total;
}

// Puts a new item on the merc: in `slot` if given, else the first free slot;
// in the pack when there is no merc or no free slot. False if nothing has room.
function place(item: Item, h: Holdings, slot: ItemSlot | null): boolean {
  const merc = h.merc;
  if (merc) {
    const free = slot ?? SLOT_INDEXES.find((i) => !merc.equipment.has(i));
    if (free !== undefined && !merc.equipment.has(free)) {
      merc.equip(free, item);
      return true;
    }
  }
  if (h.pack.refuses(item)) {
    return false;
  }
  h.pack.add(item);
  return true;
}

/**
 * Buys a component: on the merc's first free slot, else in the pack. Returns
 * why it could not, or null.
 */
export function buyComponent(h: Holdings, base: ItemBase, visit: number): string | null {
  if (base.tier !== ItemTier.Component || base.price === undefined) {
    return `The ${base.name} is built, not bought: it needs its parts.`;
  }
  if (h.pack.gold < base.price) {
    return `The ${base.name} costs ${base.price} gold. You have ${h.pack.gold}.`;
  }
  const item = makeItem(base, visit);
  if (!place(item, h, null)) {
    return 'The pack is full.';
  }
  h.pack.gold -= base.price;
  return null;
}

/**
 * Builds a pair or finished item from its exact parts, held by the merc or in
 * the pack, and its fee. The parts go; the item takes the slot of the first
 * part the merc wore, else a free slot, else the pack. Returns why it could
 * not, or null.
 */
export function buildItem(h: Holdings, target: ItemBase, visit: number): string | null {
  const recipe = target.recipe;
  if (!recipe) {
    return `The ${target.name} is bought, not built.`;
  }
  const { found, missing, carded } = findParts(target, h);
  if (carded.length > 0) {
    return `The ${carded[0].name} holds a card, so it cannot go into a recipe.`;
  }
  if (missing.length > 0) {
    return `The ${target.name} needs ${missing.map((p) => `a ${p.name}`).join(' and ')}.`;
  }
  if (h.pack.gold < recipe.fee) {
    return `The ${target.name}'s fee is ${recipe.fee} gold. You have ${h.pack.gold}.`;
  }
  let slot: ItemSlot | null = null;
  for (const part of found) {
    if (part.slot === null) {
      h.pack.take(part.item.uid);
    } else {
      h.merc?.unequip(part.slot);
      slot ??= part.slot;
    }
  }
  h.pack.gold -= recipe.fee;
  // The parts left room behind them, so it always fits
  place(makeItem(target, visit), h, slot);
  return null;
}

/**
 * Buys an item in one step, as DotA 2's shop does: a component plain, a built
 * item by buying each missing part (and its parts) then building it, for the
 * gold `costToBuild` names. Returns why it could not, or null. A pack that
 * fills midway keeps the parts bought so far, which sell back in full.
 */
export function purchase(h: Holdings, base: ItemBase, visit: number): string | null {
  if (!base.recipe) {
    return buyComponent(h, base, visit);
  }
  const owed = costToBuild(base, h);
  if (h.pack.gold < owed) {
    return `The ${base.name} costs ${owed} gold more. You have ${h.pack.gold}.`;
  }
  // Every missing component first, then each build from the bottom up
  const plan = getPlan(base, h);
  for (const part of plan.buys) {
    const why = buyComponent(h, part, visit);
    if (why) {
      return why;
    }
  }
  for (const part of plan.builds) {
    const why = buildItem(h, part, visit);
    if (why) {
      return why;
    }
  }
  return buildItem(h, base, visit);
}

/**
 * What an item sells for: half its full price, or all of it in the Guild House
 * visit it was bought or built in. Items outside the pool keep the stall's
 * price. Cards in a sold item are lost.
 */
export function sellPrice(item: Item, visit: number): number {
  const full = priceOf(item.base);
  return item.visit === visit ? full : Math.floor(full * SELL_SHARE);
}

/** Sells a pool item from the pack or a merc's slot. Returns why it could not, or null. */
export function sellItem(
  h: Holdings,
  from: { uid: number } | { slot: ItemSlot },
  visit: number,
): string | null {
  const item =
    'uid' in from ? h.pack.items.find((i) => i.uid === from.uid) : h.merc?.equipment.get(from.slot);
  if (!item) {
    return 'That item is gone.';
  }
  if (!isPoolItem(item.base) || item.base.type !== ItemType.Gear) {
    return 'The merchant buys only the items it sells.';
  }
  if ('uid' in from) {
    h.pack.take(from.uid);
  } else {
    h.merc?.unequip(from.slot);
  }
  h.pack.gold += sellPrice(item, visit);
  return null;
}

/** The merc's next weapon tier and its cost, or null at tier 3 or for a unit with no weapon line. */
export function nextWeapon(merc: Unit): { level: WeaponLevel; name: string; cost: number } | null {
  const level = merc.weaponLevel;
  if (level === null) {
    return null;
  }
  const cost = nextWeaponCost(merc.kind, level);
  if (cost === null) {
    return null;
  }
  const next: WeaponLevel = level === 1 ? 2 : 3;
  return { level: next, name: weaponOf(merc.kind, next).name, cost };
}

/** Buys the merc's next weapon tier for gold. Not refunded. Returns why it could not, or null. */
export function buyWeaponTier(pack: Pack, merc: Unit): string | null {
  const next = nextWeapon(merc);
  if (!next) {
    return merc.weaponLevel === 3
      ? `${merc.name}'s weapon is at its last tier.`
      : `${merc.name} has no weapon to raise.`;
  }
  if (pack.gold < next.cost) {
    return `The ${next.name} costs ${next.cost} gold. You have ${pack.gold}.`;
  }
  pack.gold -= next.cost;
  merc.weaponLevel = next.level;
  merc.recalc();
  return null;
}
