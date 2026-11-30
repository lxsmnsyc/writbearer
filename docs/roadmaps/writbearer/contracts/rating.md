---
name: rating
version: 1
status: draft
audience: public
approved: 2026-11-30
defined_by: rating-rules
---

# Contract: rating

## Purpose

The difficulty rating of doc 18 as one table every system reads, so each rating's changes are built in their own nodes. Used by rating-gen (extra Elite, extra affix), area-effects (effect counts, boss effect), rating-ui (picker, unlocks, display) and fit-story (runs every rating).

## Design

The content is `docs/design/18-difficulty.md` ("The rating", "Area effects", "Opening ratings"), which passed the difficulty-design gate on 2026-11-30 with the doc's defaults for its open choices. Traps at 100% from rating 7 replace the 40% rule there only (GOAL.md, 2026-11-30). For the user to confirm:

- **Traps below 40%:** the Labyrinth's arrows, blades and floor traps deal 10% to 14% today. This contract scales every trap share by `trapShare / 0.4`, so at rating 7 a spike or vent kills from full health and an arrow takes 25%.
- **Left out:** gold cuts, lives and locked item slots of the Labyrinth's tiers (doc 18).

## Interface

```ts
// src/game/rating.ts (new)
export type Rating = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export const DEFAULT_RATING: Rating = 1;
export interface RatingRules {
  enemyScale: number; // 0.75 at 0, else 1: health and damage of every enemy, bosses and the Creditor included
  trapShare: number; // 0.25, 0.4 (1 and 2), 0.6 (3 to 6), 1 (7 and 8)
  fightEffects: number; // 0, 0, 1, 1, 2, 2, 3, 3, 4: per Fight or Ambush area
  extraElite: boolean; // from 3: one more Elite per phase
  offerCards: number; // 3, or 2 from 5
  extraAffix: number; // 1 from 6, for elites and mini-bosses
  bossEffect: boolean; // from 7, the Creditor included
  campHeal: number; // 1, or 0.5 from 7: share of missing health and mana a Camp's fire restores
  directorFloor: number | null; // 1 at 8, else null
}
export function rulesFor(r: Rating): RatingRules;
export function parseRating(raw: string | null | undefined): Rating | null;

// src/game/game/state.ts
GameState.rating: Rating; // set when the run starts; saved
// src/game/save.ts
RunSave.rating?: Rating; // absent in old saves: 1
// run link: `&rating=N` (runLink in src/game/game/run.ts)

// src/content/area-effects.ts (rating-rules writes ids, names and texts; area-effects builds the behavior in its own modules)
export type AreaEffectId =
  | 'brutal' | 'quick' | 'armored' | 'warded' | 'enraged' | 'venomous' | 'vampiric' | 'thorns'
  | 'manaBurn' | 'unshaken' | 'mending' | 'crowded' // every enemy
  | 'deathBurst' | 'lastCall' | 'martyr' | 'shielded'; // large monsters only
export const AREA_EFFECT_NAME: Record<AreaEffectId, string>;
export const AREA_EFFECT_TEXT: Record<AreaEffectId, string>;
```

## Behavior

- Each rating keeps every change of the ratings below it; `rulesFor` is the only place the numbers live.
- Every rating change multiplies a monster's written stats; rating 0's cut, area effects and the director's scale stack on top (doc 18 "Order").
- Rating 1 adds no generation draw, so old saves and seeds keep their maps.
- Unlocks (rating-ui): ratings 0 and 1 open at the start; beating the Creditor at N opens N + 1, at 0 nothing; endless opens nothing; a link with a rating not yet open starts at the highest open one.

## Stub

Until rating-rules lands, `GameState.rating` is 1 (encounter contract stub) and consumers treat `rulesFor` as rating 1. rating-rules creates `src/content/area-effects.ts` with the ids, names and texts of doc 18, so area-effects and rating-ui build against them.

## Contract tests

`test/game/rating.test.ts`: the table above for every rating; a save without a rating loads at 1; `&rating=3` sets 3.

## Changes

- v1: initial.
