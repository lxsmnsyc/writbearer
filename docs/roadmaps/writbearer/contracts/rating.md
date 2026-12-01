---
name: rating
version: 2
status: frozen
audience: public
approved: 2026-11-30
defined_by: rating-rules
---

# Contract: rating

## Purpose

The difficulty rating of doc 18 as one table every system reads, so each rating's changes are built in their own nodes. Used by rating-gen (extra Elite, extra affix), area-effects (effect counts, boss effect), merc-lives (lives), creditor-retune, trap-field-gate, event-nodes, rating-ui (picker, unlocks, display) and fit-story (runs every rating).

## Design

The content is `docs/design/18-difficulty.md` ("The rating", "Area effects", "Lives", "Opening ratings"), settled on 2026-12-01. Traps at 100% from rating 7 replace the 40% rule there only (GOAL.md, 2026-11-30).

- **Traps:** every trap deals the rating's `trapShare` of max health: spikes, vents, arrows, blades, the floor trap, the trap field's plate rocks and the Vault's ring. There is no per-trap share. From rating 7 one trap hit kills a full-health merc. Settled by the maintainer.
- **Covered traps:** the Labyrinth area's traps, the Vault's ring and the trap field (`trap-field-gate` gates where the field rolls).
- **Left out:** gold cuts and locked item slots of the Labyrinth's tiers (doc 18).

## Interface

```ts
// src/game/rating.ts (new)
export type Rating = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export const DEFAULT_RATING: Rating = 1;
export interface RatingRules {
  enemyScale: number; // 0.75 at 0, else 1: health and damage of every enemy, bosses and the Creditor included
  trapShare: number; // 0.25, 0.4 (1 and 2), 0.6 (3 to 6), 1 (7 and 8)
  fightEffects: number; // 0, 0, 1, 1, 2, 2, 3, 3, 4: per Fight area
  extraElite: boolean; // from 3: one more Elite per phase
  offerCards: number; // 3, or 2 from 5
  extraEffects: number; // 1 from 6: Elite areas roll 1 more area effect than Fight areas, on top of the Elite's usual extra one
  bossEffect: boolean; // from 7, the Creditor included (creditor-retune applies it in `reveal`)
  campHeal: number; // 1, or 0.5 from 7: share of missing health and mana a Camp's fire restores
  directorFloor: number | null; // 1 at 8, else null
  lives: number; // 4, 3, 3, 2, 2, 1, 1, 1, 0 for ratings 0 to 8 (merc-lives reads it)
}
export function rulesFor(r: Rating): RatingRules;
export function parseRating(raw: string | null | undefined): Rating | null; // a digit 0 to 8, else null
export function savedRating(saved: { rating?: number }): Rating; // absent: 1
export function setRating(sim: Sim, r: Rating): void; // the run sets it; code with only a sim reads it
export function ratingOf(sim: Sim): Rating; // 1 if never set

// src/game/game/state.ts
GameState.rating: Rating; // set when the run starts; saved
// src/game/save.ts
RunSave.rating?: Rating; // absent in old saves: 1
// run link: `&rating=N` (shareLink in src/game/game/run.ts), written only for ratings other than 1

// src/content/area-effects.ts (rating-rules writes ids, names and texts; area-effects builds the behavior in its own modules)
export type AreaEffectId =
  | 'brutal' | 'quick' | 'armored' | 'warded' | 'enraged' | 'venomous' | 'vampiric' | 'thorns'
  | 'manaBurn' | 'enchanted' | 'multishot' | 'unshaken' | 'mending' | 'crowded' // every enemy: 14
  | 'deathBurst' | 'lastCall' | 'martyr' | 'shielded' | 'bound' | 'teleport'; // large monsters only: 6
export const AREA_EFFECT_NAME: Record<AreaEffectId, string>;
export const AREA_EFFECT_TEXT: Record<AreaEffectId, string>;
```

## Behavior

- Known gap: the disguised assassin is built outside the spawn steps, so rating 0 does not cut it yet.
- Each rating keeps every change of the ratings below it; `rulesFor` is the only place the numbers live.
- Every rating change multiplies a monster's written stats; rating 0's cut, area effects and the director's scale stack on top (doc 18 "Order").
- Rating 1 adds no generation draw, so old saves and seeds keep their maps.
- Unlocks (rating-ui): ratings 0 and 1 open at the start; beating the Creditor at N opens N + 1, at 0 nothing; a link with a rating not yet open starts at the highest open one.

## Stub

Landed. `GameState.rating` is set from the run's options or save. `src/content/area-effects.ts` holds the ids, names and texts of doc 18; area-effects builds the behavior.

## Contract tests

`test/game/rating.test.ts`: the table above for every rating; `lives` for every rating; a save without a rating loads at 1; `&rating=3` sets 3.

## Changes

- v1: initial.
- v2 (2026-12-01, rating-rules): 20 area effects; `extraAffix` becomes `extraEffects`; `lives`; `savedRating`, `setRating`, `ratingOf`; trap share covers the Vault's ring and the trap field; no Ambush area; a locked link plays at the highest open rating. Frozen.
