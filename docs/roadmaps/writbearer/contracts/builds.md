---
name: builds
version: 6
status: frozen
defined_by: ut-rules
---

# Contract: builds

## Purpose

The rules of the build model in `docs/design/16-builds.md`: each job has 4 spells, 1 innate passive and 12 elite upgrades. Shards are the stackable regular upgrades: 1 per merc level, each raising one spell a rank. Each spell holds at most one elite upgrade for the run. Used by job-registry, mastery-offers and every job and upgrade node.

## Interface

Built in `src/sim/builds.ts`.

```ts
// src/sim/builds.ts
export interface Upgrade {
  id: string;
  spell: string; // id of the spell it changes; one of the job's 4
  name: string;
  describe: (rank: number) => string; // at the spell's rank
  patch?: Partial<Skill>; // the spell cast is { ...base, ...patch, id: base.id }
  effect?: Passive; // set up at the spell's rank, again on each raise
}
export interface Build { spells: Skill[]; upgrades: Upgrade[] } // spells in cast order

export const MAX_RANK = 10;
export const rankCap = (level: number): number; // min(10, 1 + floor(level / 2))

// TEMPORARY registry, until job-registry: buildFor and upgradeById must read
// from JOBS, and registerBuild / unregisterBuild are deleted.
export function registerBuild(kind: string, build: Build): void; // by merc kind, replaces any before
export function unregisterBuild(kind: string): void; // for tests; removes its upgrades too
export const buildFor: (kind: string) => Build | undefined; // stays, reads JOBS later
export const upgradeById: (id: string) => Upgrade | undefined; // stays, reads JOBS later
export const isBuilt: (u: Upgrade) => boolean; // has patch or effect

export function giveSpells(unit: Unit, spells: readonly Skill[]): void;
export function spellOf(unit: Unit, base: Skill): Skill;
export function cannotRaise(unit: Unit, spell: string): string | null;
export function raise(unit: Unit, spell: string): string | null;
export function cannotUpgrade(unit: Unit, upgrade: Upgrade): string | null;
export function applyUpgrade(unit: Unit, upgrade: Upgrade): string | null;
export function offerUpgrades(unit: Unit, pool: readonly Upgrade[], rng: RNG, n: number): Upgrade[];
export function upgradeOf(unit: Unit, spell: string): Upgrade | undefined;

// on Unit (src/sim/unit.ts)
spells: Skill[]; // base spells in cast order; [] for a job on its tree
shards: number;
readonly upgrades: Map<string, string>; // spell id -> upgrade id
```

Ranks stay in `unit.skillRanks` and are read with `rankOf` (`src/content/skills.ts`), so skill code does not change how it reads its rank.

The registry is temporary. job-registry makes `buildFor(kind)` and `upgradeById(id)` read from JOBS, deletes `registerBuild` and `unregisterBuild`, and calls `giveSpells(unit, def.spells)` in `spawnMerc` after `skillPoints` is set.

## Behavior

- A merc knows its 4 spells at rank 1 from level 1. A level gives 1 shard. A recruit arrives with `level − 1` shards, unspent.
- A spell's rank cannot pass `rankCap(level)`.
- The AI casts the first spell in `unit.spells` that its rule wants. Spell order is the job's priority.
- No Auto spend. The player spends shards by hand in the spell panel.
- Saves add optional `shards` and `upgrades`. A loaded merc that has tree ranks but a job with spells gets one shard per spent point. `SAVE_VERSION` stays 3.
- `unit.skills` stays the list the AI casts from. `giveSpells` and `applyUpgrade` keep it equal to `unit.spells` in order, with upgrades applied.
- A saved upgrade id that no build resolves stays in `unit.upgrades`. The spell still counts as upgraded, and the next save writes the id back.
- The Town trainer (mj-trainer-synergies) resets shards only. Upgrades stay.

## Version 3 (frozen by ut-rules)

The upgrade tiers of `GOAL.md` ("Upgrade tiers") replace the one elite upgrade per spell. Spells, innates, shards and ranks stay as above. The v2 interface above stays, except `Upgrade` and `Unit.upgrades`, which change as below.

```ts
// src/sim/builds.ts
export type Tier = 'common' | 'elite' | 'legendary';
export const LEGENDARY_CAP = 3;
export const TIER_CARDS = 3;
export interface Upgrade {
  id: string;
  spell: string;
  tier?: Tier; // left out: 'elite', so the upgrades written before the tiers load as elites
  name: string;
  describe: (rank: number, count?: number) => string; // count: how many the merc holds; read as 1 when left out
  // An object is applied as is, whatever the count. A function gets the spell
  // as the lines folded before it left it, and the line's count.
  patch?: Partial<Skill> | ((spell: Skill, count: number) => Partial<Skill>);
  effect?: Passive; // restarted on each raise and each pick of the line; read the count with countOf
  damage?: boolean; // a damage line, or the damage legendary of a no-damage spell
  requires?: string; // id of a legendary on the same spell; the line waits for it
}
export interface Held { upgrade: Upgrade; count: number }

// on Unit
readonly upgrades: Map<string, string[]>; // spell id -> upgrade ids in pick order, a line repeated once per pick

export const tierOf: (u: Upgrade) => Tier; // u.tier ?? 'elite'
export function heldOn(unit: Unit, spell: string): Held[]; // fold order; unknown ids left out
export function countOf(unit: Unit, upgrade: string): number;
export function legendariesOf(unit: Unit, spell?: string): Upgrade[];
export function cannotPick(unit: Unit, upgrade: Upgrade): string | null;
export function pickUpgrade(unit: Unit, upgrade: Upgrade): string | null; // any tier
export function offerTier(unit: Unit, tier: Tier, rng: RNG, n?: number): Upgrade[]; // default n = TIER_CARDS
export function restoreUpgrades(unit: Unit, spell: string, ids: readonly string[]): void; // for loading saves

// Link legendaries: fires one of the unit's 4 spells free. Emits only
// UnitSkillRelease, at once, with spellOf(unit, base) at its own rank. No
// mana, no cooldown, the cast in progress untouched. Target: `target`, else
// the spell's `aim`, else unit.target. False if nothing fired (dead, not its
// spell, aim found nobody, target forbidden, or the spell is already inside
// a linked release of this unit).
export function castLinked(unit: Unit, spell: string, target?: Unit | null): boolean;
export const isLinkedCast: (unit: Unit, spell: string) => boolean; // true during that release
```

`applyUpgrade`, `cannotUpgrade`, `offerUpgrades` and `upgradeOf` keep the v2 one-per-spell rule for the Mastery and Waystation offers. They are deprecated and go when ut-offers replaces their callers.

Behavior:

- Commons and elites stack with no cap. Each pick adds 1 to the line's count.
- `spellOf` folds every line the spell holds: commons and elites in first-pick order, then legendaries, each patch once with its count.
- A spell holds up to 3 legendaries, each once. A held legendary leaves the offers.
- Pool: when the merc holds a legendary, every common and elite offer has at least 1 card for a spell holding a legendary. That card's spell is drawn first, each spell holding a legendary with equal weight. The other cards are drawn at random from the rest. Legendary offers have no pull.
- Damage: a spell is a no-damage spell when its job has a built legendary with `damage: true` for it. Such a spell is offered, and can pick, no common or elite `damage` line until it holds that legendary.
- Requires: a common or elite line with `requires` grows a number only that legendary has. It is not offered, and cannot be picked, until the unit holds that legendary.
- Offers hold only built upgrades (`isBuilt`) the merc can pick, from `buildFor(unit.kind)`. `offerTier` is deterministic for a seed and draws only from the stream it is given.
- Saves: `upgrades` saves as spell id to id list. An unknown id in a list is kept and written back. An old save's single elite upgrade id is loaded with count 1 if a build resolves it; otherwise it is dropped and the merc gets +1 shard. `SAVE_VERSION` stays 3.

## Version 6 (frozen by upgrade-rarities)

Common and elite lines become 8 rarities (`GOAL.md` "Eighth round", `docs/design/16-builds.md` "Rarity tiers"). Built in `src/sim/rarity.ts`; the v3 to v5 interface stays except as below.

```ts
// src/sim/rarity.ts
export const RARITIES: readonly ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythical', 'ancient', 'primordial'];
export type Rarity = (typeof RARITIES)[number];
export const RARITY_SCALE: Record<Rarity, { lines: number | 'all'; scale: number }>; // x1, x1.5, x2; 2 lines x2; 2 x3; 3 x3; all x1.5; all x3
export const MAX_SCALE = 3;
export interface RarityCard { rarity?: Rarity; spell: string; lines: string[] } // no rarity: a covenant card, one id
export function rarityWeights(rating: number): number[]; // weight ratio 0.5 + 0.012 * rating per step, each rarity rarer than the one below
export function rollRarity(rng: RNG, rating: number, shift?: number): Rarity;
export function shiftRarity(r: Rarity, by?: number): Rarity; // primordial stays
export function linesFor(unit: Unit, spell: string): Upgrade[]; // built common-tier lines the unit can pick
export function cardFor(unit: Unit, spell: string, rarity: Rarity, rng: RNG): RarityCard | null;
export function offerCards(unit: Unit, rng: RNG, rating: number, shift?: number, n?: number): RarityCard[];
export function cannotTakeCard(unit: Unit, card: RarityCard): string | null;
export function pickCard(unit: Unit, card: RarityCard): string | null;

// src/sim/builds.ts
export function pickUpgrade(unit: Unit, upgrade: Upgrade, scale?: number): string | null; // scale default 1
// src/game/offers.ts
export interface UpgradeOffer { title: string; tier: Tier; merc: number; cards: RarityCard[] }
export function offersFor(mercs, tier, rng, n?, rating?): UpgradeOffer[];
```

Behavior:

- `Tier` and the `tier` tags on upgrades stay `'common' | 'elite' | 'covenant'` as data. `'common'` marks a line at its x1 size. `'elite'` marks the old x2 twin: it still loads from saves and counts, but is no longer offered (a rare card is the common line at x2). The 9 elite lines with no common twin (`ELITE_ONLY` in `src/sim/rarity.ts`) stay in the pool and a card applies them at half scale.
- A card is one spell. Its lines are drawn at random from the spell's open common lines, none twice: 1, 1, 1, 2, 2, 3 lines for common to mythical, every open line for ancient and primordial. Picking applies each line at the rarity's scale.
- A pick of scale s holds `floor(s)` entries `id` and, for a part, one entry `id*part` in `unit.upgrades` (x1.5 is `id`, `id*0.5`). `countOf` and `heldOn` sum the weights, so counts can be fractional. `splitHeld` in `src/sim/links.ts` reads an entry.
- An offer is up to `n` cards, each for a different spell with an open line, each rolling its own rarity. A unit holding a covenant gets a first card for a spell that holds one. Elite and Labyrinth offers (`offersFor` with tier `'elite'`) shift each rarity up one. Covenant offers (`'covenant'`) are unchanged and have no rarity.
- `offerTier` stays for covenants and for the legacy tiers.
- Saves: `SAVE_VERSION` unchanged. Held entries save as before. An offer saved with card ids loads each as a common card (a common line), a rare card (an elite line) or a covenant card.

## Stub

None usable before build-rules: nodes that need it start after it is frozen.

## Contract tests

- `test/sim/builds.test.ts`: rank cap by level; `raise` fails at the cap and with no shards; `applyUpgrade` fails on a spell that holds one; `spellOf` applies the patch; `offerUpgrades` skips spells that hold one and is deterministic for a seed; the save round trip keeps shards and upgrades; an old save refunds tree ranks.
- v3, same file: a common stacks 5 times and its patch grows with the count; fold order; a fourth legendary is refused; an offer for a merc holding a legendary has a card for that spell (1,000 seeds); equal pull between two such spells; no `damage` line before the damage legendary; no `requires` line before its legendary; an unbuilt damage legendary gates nothing; `castLinked` fires free with the spell's lines and refuses a link back; same seed, same offer; save round trip of lines and legendaries; unknown ids kept; an old save's elite loads once or pays 1 shard; the jobs' 84 upgrades load as elites.

## Changes

- v1: initial.
- v2 (2026-10-27, frozen by build-rules): the final shape, with the temporary build registry and the helpers `giveSpells`, `cannotRaise`, `cannotUpgrade`, `upgradeOf` and `isBuilt`.
- v3 (2026-11-30, frozen by ut-rules): upgrade tiers, stacking lines, pooled offers. Refined from the draft: `tier` optional (default elite), `describe`'s count optional, `patch` an object or a function, the damage rule keyed on a spell's damage legendary, the `requires` gate (asked for by tier-lines), and the added names `LEGENDARY_CAP`, `TIER_CARDS`, `tierOf`, `Held`, `heldOn`, `cannotPick`, `pickUpgrade`, `restoreUpgrades`, `castLinked` and `isLinkedCast`.
- v4 (2026-11-30, change request from vanguard-tiers, accepted): `castLinked`, `isLinkedCast` and `countOf` live in `src/sim/links.ts`, which does not import the job registry. Job modules import them from there; `builds.ts` re-exports them. `castLinked` reads the folded spell from `unit.skills`.
- v5 (2026-11-30, run-sim-tiers): `cannotUpgrade`, `applyUpgrade`, `offerUpgrades` and `upgradeOf` are deleted. Use `cannotPick`, `pickUpgrade` and `offerTier`. Mentions of them above are history.
- v6 (2026-12-12, frozen by upgrade-rarities): the 8 rarities, cards of 1 to all lines of a spell, rolled by weights from the rating, shifted up one by Elite and Labyrinth offers, fractional line counts, `pickUpgrade` takes a scale.
