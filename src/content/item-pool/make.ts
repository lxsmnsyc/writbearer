import {
  type ItemAbility,
  type ItemBase,
  type ItemRole,
  ItemTier,
  ItemType,
  type Recipe,
  SOCKETS,
} from '../../sim/item';
import type { Modifier } from '../../sim/stats';

// Builders for the shop's pool (items-v2): components bought plain, pairs
// and finished items built from exact parts plus a fee. Every copy is the same.

// The light or strong hidden stat of each built item, kept apart from its
// stats: a finished item's hidden stat replaces its pair's light one
const HIDDEN = new WeakMap<ItemBase, Modifier>();

/** A part's stats without its hidden stat. */
export function statsOf(part: ItemBase): Modifier[] {
  const hidden = HIDDEN.get(part);
  const out: Modifier[] = [];
  for (const m of part.modifiers ?? []) {
    if (m !== hidden) {
      out.push(m);
    }
  }
  return out;
}

/** The hidden stat of a pair or finished item, or undefined. */
export function hiddenOf(item: ItemBase): Modifier | undefined {
  return HIDDEN.get(item);
}

// Sums flat adds of one derived stat into one modifier, so an item counts as
// one source (crit chances of one source do not roll apart)
function sumStats(modifiers: readonly Modifier[]): Modifier[] {
  const out: Modifier[] = [];
  // Where each stat's sum sits in `out`, and the sum so far
  const sums = new Map<string, { at: number; add: number }>();
  for (const m of modifiers) {
    if ('stat' in m && m.percent === undefined && m.add !== undefined) {
      const sum = sums.get(m.stat);
      if (sum) {
        sum.add += m.add;
        out[sum.at] = { stat: m.stat, add: sum.add };
        continue;
      }
      sums.set(m.stat, { at: out.length, add: m.add });
    }
    out.push(m);
  }
  return out;
}

/** A component: one stat aspect, 100 gold, 3 sockets. */
export function component(id: string, name: string, modifiers: readonly Modifier[]): ItemBase {
  return {
    id,
    name,
    type: ItemType.Gear,
    level: 1,
    tier: ItemTier.Component,
    price: 100,
    maxSockets: SOCKETS[ItemTier.Component],
    modifiers,
  };
}

// A built item: the summed stats of its parts, then its hidden stat
function built(
  id: string,
  name: string,
  tier: ItemTier.Pair | ItemTier.Finished,
  parts: readonly ItemBase[],
  roles: readonly ItemRole[],
  hidden: Modifier | null,
): ItemBase {
  const recipe: Recipe = { parts: parts.map((p) => p.id), fee: tier === ItemTier.Pair ? 100 : 200 };
  const stats: Modifier[] = [];
  for (const part of parts) {
    stats.push(...statsOf(part));
  }
  const modifiers = sumStats(stats);
  const item: ItemBase = {
    id,
    name,
    type: ItemType.Gear,
    level: 1,
    tier,
    recipe,
    roles,
    maxSockets: SOCKETS[tier],
    modifiers,
  };
  if (hidden) {
    modifiers.push(hidden);
    HIDDEN.set(item, hidden);
  }
  return item;
}

/** A pair: two exact components plus 100, both stats and a light hidden stat. */
export function pair(
  id: string,
  name: string,
  parts: readonly [ItemBase, ItemBase],
  roles: readonly ItemRole[],
  hidden: Modifier,
): ItemBase {
  return built(id, name, ItemTier.Pair, parts, roles, hidden);
}

/**
 * A finished item: an exact pair and component plus 200, the parts' stats, a
 * strong hidden stat (or none) and one ability.
 */
export function finished(
  id: string,
  name: string,
  parts: readonly [ItemBase, ItemBase],
  roles: readonly ItemRole[],
  hidden: Modifier | null,
  ability: ItemAbility,
): ItemBase {
  const item = built(id, name, ItemTier.Finished, parts, roles, hidden);
  item.ability = ability;
  return item;
}
