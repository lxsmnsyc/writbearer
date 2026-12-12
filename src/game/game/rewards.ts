// A fight's reward: what its chest holds, what it pays once the objective
// is done, and the chest laid before the exits.
//
// A new kind of `Reward` adds an entry to `REWARDS` (and to `BONUS_PAYS`);
// `Record<Reward, ...>` makes the compiler ask for both. A Lives chest opens
// the assign screen (`src/ui/lives.tsx`); what a life does is `merc-lives`.
import { Stream } from '../../core/seed';
import type RNG from '../../core/rng';
import { Side } from '../../sim/types';
import { type Item, ItemType } from '../../sim/item';
import { CARD_OF } from '../../content/cards';
import type { Reward, RunKind } from '../../gen/graph';
import type { Tier } from '../../sim/builds';
import { plainItem, rollGold, rollPotion } from '../../gen/loot';
import { OFFER_STREAM, clearTier, queueOffers } from '../offers';
import type GameState from './state';
import { here } from './route';

// The gold piles a Vault adds to its chest, beyond what the area pays
const VAULT_EXTRA = 2;
// A Gold chest's pile is this many times a monster's.
const GOLD_PILE = 4;
// How many lives a Lives chest gives, for the player to assign
export const LIVES_CHEST = 4;
// How far a chest blocks bodies, as the stage's chests do
const CHEST_SOLID = 0.35;

/** What meeting a bonus challenge adds, by the reward, for the badge. */
export const BONUS_PAYS: Record<Reward, string> = {
  gold: 'Twice the gold.',
  cards: 'Twice the gold.',
  lives: 'Twice the gold.',
};

/** What a reward's chest is filled with, as it opens. */
export interface ChestFill {
  g: GameState;
  rng: RNG;
  level: number;
  // Whether the bonus challenge was met
  better: boolean;
  // The chest's gold pile, and everything it holds so far
  gold: Item;
  out: Item[];
  // The kinds of monster that stood in the area, for a Cards chest
  kinds: readonly string[];
}

/** One kind of reward. */
export interface RewardDef {
  // Adds what the chest holds beyond its gold and potions.
  fill(c: ChestFill): void;
  // What the reward does the moment the objective is done, before the
  // chest is laid, if anything.
  done?(g: GameState, better: boolean): void;
}

const GOLD_REWARD: RewardDef = {
  fill({ gold }) {
    gold.quantity *= GOLD_PILE;
  },
};

/** Every reward kind, by its `Reward` id. */
export const REWARDS: Record<Reward, RewardDef> = {
  gold: GOLD_REWARD,
  cards: {
    // The cards of the monsters that stood in the area, one each
    fill({ rng, out, kinds }) {
      for (const kind of kinds) {
        const card = CARD_OF.get(kind);
        if (card) {
          out.push(plainItem(card));
        }
      }
      // A chest is never empty: with no card in the area, it holds a random one
      if (!out.some((i) => i.base.type === ItemType.Card)) {
        out.push(plainItem(rng.pick([...CARD_OF.values()])));
      }
    },
  },
  lives: {
    fill({ g }) {
      // An Elite area's chest gives the same 4 lives: it is not doubled
      g.giveSpareLives(LIVES_CHEST);
    },
  },
};

// What a fight's chest holds: gold and potions, and its reward, with its
// gold doubled if the bonus challenge was met. An Elite area's chest is the
// same. No chest holds gear. Its gold and potions take `purse`.
export function spoilsOf(
  g: GameState,
  reward: Reward,
  rng: RNG,
  level: number,
  better: boolean,
  purse = level,
  kinds: readonly string[] = monsterKinds(g),
): Item[] {
  const gold = rollGold(rng, purse);
  const out = [gold, rollPotion(rng, purse, 2)];
  // A met challenge pays twice the chest's gold, whatever the reward
  if (better) {
    gold.quantity *= 2;
  }
  REWARDS[reward].fill({ g, rng, level, better, gold, out, kinds });
  return out;
}

// The kinds of monster standing or fallen in the area, each once.
function monsterKinds(g: GameState): string[] {
  const seen = new Set<string>();
  for (const u of g.sim.units) {
    if (u.side === Side.Monster && !u.still) {
      seen.add(u.kind);
    }
  }
  return [...seen];
}

/** What a cleared area owes the party: its chest, its bonus gold and each merc's upgrade offer. */
export interface Owed {
  kind: RunKind;
  reward: Reward | null;
  better: boolean;
  // The area's mutator count, which adds items to the chest
  mutators: number;
  // A Labyrinth area's bonus gold share
  share: number;
  // The monsters of the area, for a Cards chest
  kinds: string[];
  // The offer tier, and the stream it draws from
  tier: Tier;
  stream: number;
  // A boss reward room: the region's key, and no chest
  key?: boolean;
}

/** The name of each region key, by how many the party holds once it is taken. */
export const KEY_NAME = ['', 'The first key', 'The second key'];

/** What a boss of phase 1 or 2 owes: each merc's covenant offer and the region's key. */
export function oweBoss(g: GameState): Owed {
  return {
    kind: 'hunt',
    reward: null,
    better: false,
    mutators: 0,
    share: 0,
    kinds: [],
    tier: 'covenant',
    stream: OFFER_STREAM.boss + g.stageIndex,
    key: true,
  };
}

/** Notes what the area just cleared owes, before its monsters and objective are gone. */
export function owe(g: GameState, kind: RunKind, better: boolean): Owed {
  return {
    kind,
    reward: g.prize,
    better,
    mutators: here(g)?.mutators?.length ?? 0,
    share: g.labyrinthGold?.share ?? 0,
    kinds: monsterKinds(g),
    tier: clearTier(g.stage.kind),
    stream: OFFER_STREAM.clear + g.stageIndex,
  };
}

/**
 * Pays what an area owes: each living merc's upgrade offer, then the chest
 * with its gold beside it. Done where the party stands, the fork room.
 */
export function pay(g: GameState, owed: Owed): void {
  queueOffers(g, owed.tier, owed.stream);
  if (owed.key) {
    g.regionKeys = Math.min(g.regionKeys + 1, KEY_NAME.length - 1);
    g.say(`${KEY_NAME[g.regionKeys]} is yours.`);
    return;
  }
  layChest(g, owed);
}

// Lays the fight's chest at the stage's reward spot, with gold beside it.
export function layChest(g: GameState, owed: Owed): void {
  const at = g.stage.reward;
  if (!at) {
    return;
  }
  g.stage.props.push({
    kind: 'chest',
    x: at.x,
    z: at.z,
    r: CHEST_SOLID,
    seed: 0.5,
    holds: owed.reward ?? undefined,
    better: owed.better,
    extra: owed.mutators + (owed.kind === 'vault' ? VAULT_EXTRA : 0),
    kinds: owed.kinds,
  });
  g.sim.obstacles.push({ x: at.x, z: at.z, r: CHEST_SOLID });
  // The floor stays as it is, with this area and any joined to it.
  g.sim.setWorld(g.sim.floor);
  const loot = g.streams.get(1, Stream.Loot);
  const gold = Array.from({ length: owed.kind === 'vault' ? 2 : 1 }, () =>
    rollGold(loot, 6 + g.stageIndex),
  );
  // A Labyrinth area pays more of the road gold for a clean run.
  for (const pile of gold) {
    pile.quantity = Math.round(pile.quantity * (1 + owed.share));
  }
  g.scatter(gold, { x: at.x - 1, z: at.z });
}

/** Lives from a chest wait for the player to give them, and the screen opens. */
export function giveSpareLives(g: GameState, n: number): void {
  g.spareLives += n;
  g.livesOpen = true;
  g.keys.clear();
  g.say(`The chest holds ${n} lives. Give them to the mercs.`);
  g.itemsChanged();
}

/** Gives one spare life to merc `i`, counting from the first merc. Returns why it failed, or null. */
export function giveLife(g: GameState, i: number): string | null {
  const merc = g.mercs().at(i);
  if (!merc) {
    return 'No such merc.';
  }
  if (g.spareLives <= 0) {
    return 'No lives to give.';
  }
  g.spareLives--;
  merc.addLife();
  g.itemsChanged();
  return null;
}

/** Closes the screen that gives lives. The rest wait for the pause menu. */
export function setLivesOpen(g: GameState, open: boolean): void {
  g.livesOpen = open && g.spareLives > 0;
  g.keys.clear();
  g.itemsChanged();
}
