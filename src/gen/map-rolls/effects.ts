// Rolls each fight area's effects (doc 18, "How effects roll") from the map stream.
import type { AreaEffectId } from '../../content/area-effects';
import { ALL_EFFECTS, BOSS_EFFECTS, clashesWith } from '../../content/area-effects/pools';
import type RNG from '../../core/rng';
import { DEFAULT_RATING, type Rating, rulesFor } from '../../game/rating';
import type { LayerMap, MapNode } from '../graph';
import type { MapRollContext } from './index';

const RATINGS: readonly Rating[] = [0, 1, 2, 3, 4, 5, 6, 7, 8];

// Elite areas roll this many more than Fight areas, from this rating
const ELITE_EXTRA = 1;
const ELITE_FROM = 2;
// A boss field rolls this many once the rating gives bosses an effect
const BOSS_COUNT = 1;

// What the deck reads of an area: the mutators its effects must not repeat
interface Area {
  mutators?: readonly string[];
}

// Whether a card may go to an area that holds `held`
function suits(
  card: AreaEffectId,
  held: readonly AreaEffectId[],
  node: Area,
  boss: boolean,
): boolean {
  return (
    !held.includes(card) && (!boss || BOSS_EFFECTS.has(card)) && !clashesWith(card, node.mutators)
  );
}

/** One deck for a phase: all effects shuffled, dealt in area order. */
export class EffectDeck {
  private readonly cards: AreaEffectId[] = [];

  constructor(private readonly rng: RNG) {
    this.refill();
  }

  // A fresh shuffle of all the effects, once every card of the last has been dealt
  private refill(): void {
    this.cards.push(...this.rng.shuffle([...ALL_EFFECTS]));
  }

  // A card for an area when the deck holds none that suits: a repeat from a
  // fresh shuffle. The deck is left as it is, so stranded cards stay first in line.
  private spill(held: readonly AreaEffectId[], node: Area, boss: boolean): AreaEffectId {
    for (const card of this.rng.shuffle([...ALL_EFFECTS])) {
      if (suits(card, held, node, boss)) {
        return card;
      }
    }
    throw new Error('No area effect can be dealt to this area');
  }

  // The first card an area can take, or -1
  private find(held: readonly AreaEffectId[], node: Area, boss: boolean): number {
    return this.cards.findIndex((card) => suits(card, held, node, boss));
  }

  /**
   * Deals `count` effects to one area. A card the area already holds, a card
   * that repeats a mutator and, for a boss, a card outside its pool are passed
   * over and stay in the deck, to be dealt first to the next area they fit. When the deck holds
   * none that fits, the area takes a repeat from a fresh shuffle. An empty deck is shuffled again.
   */
  deal(count: number, node: Area, boss: boolean): AreaEffectId[] {
    const held: AreaEffectId[] = [];
    while (held.length < count) {
      const at = this.find(held, node, boss);
      if (at >= 0) {
        held.push(...this.cards.splice(at, 1));
      } else if (this.cards.length === 0) {
        this.refill();
        if (this.find(held, node, boss) < 0) {
          throw new Error('No area effect can be dealt to this area');
        }
      } else {
        held.push(this.spill(held, node, boss));
      }
    }
    return held;
  }
}

// How many effects a node rolls at a rating, by its kind
function countFor(node: MapNode, rating: Rating): number {
  const rules = rulesFor(rating);
  if (node.kind === 'boss') {
    return rules.bossEffect ? BOSS_COUNT : 0;
  }
  if (node.objective === 'maze' || node.objective === 'ambush') {
    return 0;
  }
  if (node.kind === 'combat') {
    return rules.fightEffects;
  }
  if (node.kind === 'elite') {
    return rules.fightEffects + (rating >= ELITE_FROM ? ELITE_EXTRA : 0) + rules.extraEffects;
  }
  return 0;
}

/**
 * Gives every Fight, Elite and boss area its effects, column by column, rooms
 * in row order. Ratings 0 and 1 draw nothing. A Labyrinth, an Event and the
 * rest roll none.
 */
export default function rollAreaEffects(rng: RNG, map: LayerMap, ctx: MapRollContext): void {
  const rating = RATINGS[ctx.rating] ?? DEFAULT_RATING;
  const rules = rulesFor(rating);
  // Step 1: ratings with no effect anywhere draw nothing
  if (rules.fightEffects === 0 && !rules.bossEffect) {
    return;
  }
  // Step 2: deal from one deck for the phase
  const deck = new EffectDeck(rng);
  for (const column of map.columns) {
    for (const node of column) {
      const count = countFor(node, rating);
      if (count > 0) {
        node.effects = deck.deal(count, node, node.kind === 'boss');
      }
    }
  }
}
