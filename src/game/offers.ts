import { Stream } from '../core/seed';
import type RNG from '../core/rng';
import { AREAS_PER_LAYER } from '../gen/layers';
import { TIER_CARDS, type Tier, offerTier, tierOf, upgradeById } from '../sim/builds';
import { type RarityCard, cannotTakeCard, offerCards, pickCard } from '../sim/rarity';
import type Unit from '../sim/unit';
import type GameState from './game/state';
import { rulesFor } from './rating';

// Upgrade offers, as `GOAL.md` ("Upgrade tiers" and "Eighth round") say: each
// living merc gets its own offer of 3 cards, pick 1. A covenant offer holds
// covenants. Any other offer holds cards that each roll a rarity
// (src/sim/rarity.ts), and an elite offer moves each one up a step.

/** Area stream ids for each source of offers, apart from the layouts'. */
export const OFFER_STREAM = { clear: 3000, boss: 4000, start: 5000 };

/** The phases (1 and 2) whose boss gives a covenant in story. With the start offer, a run gives 3. */
export const BOSS_COVENANT_LAYERS = 2;

/**
 * One merc's offer. `tier` is where it comes from: 'common' for a Fight area,
 * 'elite' for an Elite or Labyrinth area (a shift up), 'covenant' for the
 * run's start and the bosses.
 */
export interface UpgradeOffer {
  title: string;
  tier: Tier;
  // Index in the party's mercs, the bearer left out
  merc: number;
  cards: RarityCard[];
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
  rating = 1,
): UpgradeOffer[] {
  const offers: UpgradeOffer[] = [];
  for (const [i, merc] of mercs.entries()) {
    if (!merc.alive) {
      continue;
    }
    const cards =
      tier === 'covenant'
        ? offerTier(merc, tier, rng, n).map((u) => ({ spell: u.spell, lines: [u.id] }))
        : offerCards(merc, rng, rating, tier === 'elite' ? 1 : 0, n);
    if (cards.length > 0) {
      offers.push({ title: `${merc.name}, ${merc.job.name}`, tier, merc: i, cards });
    }
  }
  return offers;
}

/**
 * Queues an offer of `tier` for every living merc, drawn from one stream of
 * the run. A clear's offers queue on entering the fork room, and the save
 * taken there keeps them.
 */
export function queueOffers(g: GameState, tier: Tier, stream: number): void {
  const rng = g.streams.area(1, Stream.Loot, stream);
  const offers = offersFor(g.mercs(), tier, rng, rulesFor(g.rating).offerCards, g.rating);
  if (offers.length > 0) {
    g.offers.push(...offers);
    g.say(
      tier === 'covenant'
        ? 'Each merc may take a covenant.'
        : 'Each merc may take an upgrade card.',
    );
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
  const card = offer.cards.at(i);
  return card ? cannotTakeCard(merc, card) : 'No such card.';
}

/** Gives a merc the card `i` of its offer. Returns why it failed, or null. */
export function takeCard(mercs: readonly Unit[], offer: UpgradeOffer, i: number): string | null {
  const why = cannotTake(mercs, offer, i);
  if (why) {
    return why;
  }
  return pickCard(mercs[offer.merc], offer.cards[i]);
}

// A card of a save from before the rarities: a bare upgrade id. An elite line
// is a rare card (x2), anything else a common one.
function cardOfOldId(id: string): RarityCard | null {
  const upgrade = upgradeById(id);
  if (!upgrade) {
    return null;
  }
  const tier = tierOf(upgrade);
  const card: RarityCard = { spell: upgrade.spell, lines: [id] };
  if (tier !== 'covenant') {
    card.rarity = tier === 'elite' ? 'rare' : 'common';
  }
  return card;
}

/**
 * Offers read back from a save, once the mercs are loaded: without cards that
 * can no longer be taken, and without an offer left with none, so a stale
 * save cannot pause the game for good. An offer of the old shape is dropped.
 * A save from before the rarities holds card ids, read as common or rare.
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
    for (const raw of offer.cards as readonly (RarityCard | string)[]) {
      const card = typeof raw === 'string' ? cardOfOldId(raw) : raw;
      if (!card || !Array.isArray(card.lines)) {
        continue;
      }
      if (cannotTake(mercs, { ...offer, tier, cards: [card] }, 0) === null) {
        kept.cards.push(card);
      }
    }
    if (kept.cards.length > 0) {
      offers.push(kept);
    }
  }
  return offers;
}
