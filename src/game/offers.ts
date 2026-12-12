import { Stream } from '../core/seed';
import type RNG from '../core/rng';
import { AREAS_PER_LAYER } from '../gen/layers';
import {
  TIER_CARDS,
  type Tier,
  cannotPick,
  offerTier,
  pickUpgrade,
  upgradeById,
} from '../sim/builds';
import type Unit from '../sim/unit';
import type GameState from './game/state';
import { rulesFor } from './rating';

// Upgrade offers, as `GOAL.md` ("Upgrade tiers") says: each living merc gets
// its own offer of 3 cards, pick 1, at every tier.

/** Area stream ids for each source of offers, apart from the layouts'. */
export const OFFER_STREAM = { clear: 3000, boss: 4000, start: 5000 };

/** The phases (1 and 2) whose boss gives a covenant in story. With the start offer, a run gives 3. */
export const BOSS_COVENANT_LAYERS = 2;

/** One merc's offer: the ids of its cards, and which tier they are. */
export interface UpgradeOffer {
  title: string;
  tier: Tier;
  // Index in the party's mercs, the bearer left out
  merc: number;
  cards: string[];
}

/**
 * One offer per living merc, each of the merc's own upgrades of the tier.
 * A merc with none to take gets no offer.
 */
export function offersFor(
  mercs: readonly Unit[],
  tier: Tier,
  rng: RNG,
  n = TIER_CARDS,
): UpgradeOffer[] {
  const offers: UpgradeOffer[] = [];
  for (const [i, merc] of mercs.entries()) {
    if (!merc.alive) {
      continue;
    }
    const picks = offerTier(merc, tier, rng, n);
    if (picks.length > 0) {
      offers.push({
        title: `${merc.name}, ${merc.job.name}`,
        tier,
        merc: i,
        cards: picks.map((u) => u.id),
      });
    }
  }
  return offers;
}

/**
 * Queues an offer of `tier` for every living merc, drawn from one stream of
 * the run. It does not save: a save resumes at the area's entrance, and the
 * replayed area draws the same offers from the same stream.
 */
export function queueOffers(g: GameState, tier: Tier, stream: number): void {
  const rng = g.streams.area(1, Stream.Loot, stream);
  const offers = offersFor(g.mercs(), tier, rng, rulesFor(g.rating).offerCards);
  if (offers.length > 0) {
    g.offers.push(...offers);
    g.say(`Each merc may take a ${tier} upgrade.`);
    g.itemsChanged();
  }
}

/**
 * The tier a cleared area gives: an elite for an Elite area and for a
 * Labyrinth area, the one area with no enemies, else a common.
 */
export const clearTier = (stageKind: string): Tier =>
  stageKind === 'elite' || stageKind === 'labyrinth' ? 'elite' : 'common';

/** The boss of this phase gives a covenant, in story only for phases 1 and 2. */
export const bossGives = (stageIndex: number): boolean =>
  Math.floor(stageIndex / AREAS_PER_LAYER) < BOSS_COVENANT_LAYERS;

/** Why card `i` of an offer cannot be taken, or null. */
export function cannotTake(mercs: readonly Unit[], offer: UpgradeOffer, i: number): string | null {
  const merc = mercs.at(offer.merc);
  if (!merc?.alive) {
    return 'That merc is gone.';
  }
  const id = offer.cards.at(i);
  const upgrade = id === undefined ? undefined : upgradeById(id);
  return upgrade ? cannotPick(merc, upgrade) : 'Unknown upgrade.';
}

/** Gives a merc the card `i` of its offer. Returns why it failed, or null. */
export function takeCard(mercs: readonly Unit[], offer: UpgradeOffer, i: number): string | null {
  const why = cannotTake(mercs, offer, i);
  if (why) {
    return why;
  }
  const upgrade = upgradeById(offer.cards[i]);
  return upgrade ? pickUpgrade(mercs[offer.merc], upgrade) : 'Unknown upgrade.';
}

/**
 * Offers read back from a save, once the mercs are loaded: without cards that
 * can no longer be taken, and without an offer left with none, so a stale
 * save cannot pause the game for good. An offer of the old shape is dropped.
 */
export function loadOffers(saved: readonly UpgradeOffer[], mercs: readonly Unit[]): UpgradeOffer[] {
  const offers: UpgradeOffer[] = [];
  for (const offer of saved) {
    if (typeof offer.tier !== 'string' || typeof offer.merc !== 'number') {
      continue;
    }
    // A save from before the rename names the tier 'legendary'.
    const tier = (offer.tier as string) === 'legendary' ? 'covenant' : offer.tier;
    const kept: UpgradeOffer = { ...offer, tier, cards: [] };
    for (const [i, id] of offer.cards.entries()) {
      if (typeof id === 'string' && cannotTake(mercs, { ...offer, tier }, i) === null) {
        kept.cards.push(id);
      }
    }
    if (kept.cards.length > 0) {
      offers.push(kept);
    }
  }
  return offers;
}
