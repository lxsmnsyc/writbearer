// The Guild House's item merchant: its panel opens when the bearer walks up,
// and it trades only there (items-v2 "Prices", hub-run "Guild House").
import { phaseOf } from '../../gen/layers';
import type { ItemSlot } from '../../sim/item';
import type Unit from '../../sim/unit';
import {
  type Holdings,
  buildItem,
  buyComponent,
  buyWeaponTier,
  poolItem,
  sellItem,
} from '../recipes';
import type GameState from './state';
import { LEAVE_REACH, MEET_REACH } from './state';

const AWAY = 'The merchant trades only at the Guild House.';

/** The Guild House visit the party is in, from 1 (before phase 1); 0 away from it. */
export function visitOf(g: GameState): number {
  return g.stage.kind === 'guild' ? phaseOf(g.stageIndex) + 1 : 0;
}

// Opens the merchant's panel when the bearer walks up to its stall.
export function visitMerchant(g: GameState): void {
  const at = g.stage.merchant;
  if (!at || g.merchantOpen) {
    return;
  }
  const d = Math.hypot(g.bearer.x - at.x, g.bearer.z - at.z);
  if (d > LEAVE_REACH) {
    g.merchantMet = false;
  } else if (d <= MEET_REACH && !g.merchantMet && g.bearer.alive) {
    g.merchantMet = true;
    g.merchantOpen = true;
    g.keys.clear();
    g.bearer.order = null;
    g.hooks.onMerchant?.(true);
  }
}

/** Closes the merchant's panel. Walking back to it opens it again. */
export function closeMerchant(g: GameState): void {
  g.merchantOpen = false;
  g.hooks.onMerchant?.(false);
}

// The merc whose slots a trade uses, or null for the pack only
function holdings(g: GameState, merc: Unit | null): Holdings {
  return { pack: g.pack, merc: merc && g.mercs().includes(merc) ? merc : null };
}

// Runs a trade at the Guild House only, then tells the panels
function trade(g: GameState, run: (visit: number) => string | null): string | null {
  const visit = visitOf(g);
  const why = visit === 0 || !g.stage.merchant ? AWAY : run(visit);
  g.itemsChanged();
  return why;
}

/** Buys a component onto the merc's first free slot, else into the pack. */
export function buy(g: GameState, id: string, merc: Unit | null): string | null {
  const base = poolItem(id);
  return trade(g, (visit) =>
    base ? buyComponent(holdings(g, merc), base, visit) : 'That is not for sale.',
  );
}

/** Builds an item from parts the merc wears or the pack holds, and its fee. */
export function build(g: GameState, id: string, merc: Unit | null): string | null {
  const base = poolItem(id);
  return trade(g, (visit) =>
    base ? buildItem(holdings(g, merc), base, visit) : 'No such recipe.',
  );
}

/** Sells a merchant's item from the pack, or from a slot of the merc. */
export function sell(
  g: GameState,
  from: { uid: number } | { slot: ItemSlot },
  merc: Unit | null,
): string | null {
  return trade(g, (visit) => sellItem(holdings(g, merc), from, visit));
}

/** Buys a merc's next weapon tier. */
export function raiseWeapon(g: GameState, merc: Unit): string | null {
  return trade(g, () =>
    g.mercs().includes(merc) ? buyWeaponTier(g.pack, merc) : 'That merc is not in the party.',
  );
}
