// Places the party stops at: the Guild House's post (the vault), its market stall, and a Camp's fire.
import { Side } from '../../sim/types';
import { RESTED, shiftMorale } from '../../sim/morale';
import { storeInVault, takeFromVault } from '../inventory';
import { takeCard } from '../offers';
import { buy as buyPotion, sell as sellItem } from '../town';
import type GameState from './state';
import { rulesFor } from '../rating';

// How near the fire the bearer must come for the party to rest at a Camp
const REST_REACH = 2.2;

/** Takes card `i` of the open offer, which closes it. Returns why it failed, or null. */
export function pickCard(g: GameState, i: number): string | null {
  const offer = g.offers.at(0);
  if (offer?.cards.at(i) === undefined) {
    return 'No such card.';
  }
  const why = takeCard(g.mercs(), offer, i);
  if (why === null) {
    g.offers.shift();
    g.itemsChanged();
  }
  return why;
}

/** Closes the market panel. Clicking the stall opens it again. */
export function closeTown(g: GameState): void {
  g.townOpen = false;
  g.hooks.onTown?.(false);
}

/** Closes the vault's post. Clicking it opens it again. */
export function closeStation(g: GameState): void {
  g.stationOpen = false;
  g.hooks.onStation?.(false);
}

// At a Camp, the party rests by the fire once: the living regain the rating's
// share of their missing health and mana (all of it, below rating 7). The
// dead stay dead.
export function rest(g: GameState): void {
  const fire = g.stage.rest;
  if (!fire || g.rested || Math.hypot(g.bearer.x - fire.x, g.bearer.z - fire.z) > REST_REACH) {
    return;
  }
  g.rested = true;
  const share = rulesFor(g.rating).campHeal;
  for (const u of g.sim.living(Side.Party)) {
    u.hp += Math.ceil((u.derived.maxHp - u.hp) * share);
    u.mana += Math.ceil((u.derived.maxMana - u.mana) * share);
    if (u !== g.bearer) {
      shiftMorale(u, RESTED);
    }
  }
  g.say(
    share < 1
      ? 'The party rests by the fire, and mends.'
      : 'The party rests by the fire, and rises whole.',
  );
}

/** Moves an item from the pack into the vault, at the Guild House only. */
export function store(g: GameState, uid: number): string | null {
  const why = g.stage.station
    ? storeInVault(g.pack, g.vault, uid)
    : 'The vault opens only at the Guild House.';
  g.itemsChanged();
  return why;
}

/** Moves an item from the vault into the pack, at the Guild House only. */
export function takeOut(g: GameState, uid: number): string | null {
  const why = g.stage.station
    ? takeFromVault(g.pack, g.vault, uid)
    : 'The vault opens only at the Guild House.';
  g.itemsChanged();
  return why;
}

/** The market sells a potion. */
export function buy(g: GameState, id: string): string | null {
  const why = buyPotion(g.pack, id);
  g.itemsChanged();
  return why;
}

/** The market buys a pack item. */
export function sell(g: GameState, uid: number): string | null {
  const why = sellItem(g.pack, uid);
  g.itemsChanged();
  return why;
}
