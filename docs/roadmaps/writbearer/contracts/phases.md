---
name: phases
version: 1
status: frozen
audience: internal
approved:
defined_by: phases-core
---

# Contract: phases

## Purpose

Where an area stands in the run, read one way everywhere, now that monster level no longer stands in for depth (doc 18, "Monster strength"). Replaces `monsterLevel(index)` as the depth signal for item levels, the director and the endless multiplier. Used by area-xp, monster-stats, boss-stats, pair-packs, encounter-roll and fit-story.

## Interface

```ts
// src/gen/layers.ts
export const PHASES: readonly Phase[]; // 4, doc 17 order
export interface Phase { name: string; ground: Ground; affixes: number } // name is the HUD's region text
export const AREAS_PER_LAYER = 8; // unchanged: 7 columns of areas and the boss's (or the tomb's) column
export const phaseOf: (index: number) => number; // 0 to 3 in story; endless counts on
export const columnOf: (index: number) => number; // 1 to 8 within the phase
export const repeatOf: (phase: number) => number; // endless: phase n (from 0) plays phase ((n) mod 4)
export const itemLevel: (index: number) => number; // 2 + index, today's monsterLevel, for loot, the smith and Events
export const typicalLevel: (index: number) => number; // doc 18 "Levels over a run": 5 + 6 x phase + fights a typical path has cleared before this column
export const endlessScale: (phase: number) => number; // doc 18 "Endless": (L(n) + 9) / (L(r) + 9), L(p) = 4 + 6p with p from 1; 1 in phases 0 to 3
export const TOMB_PHASE = 3; // phase 4 ends at the tomb and has no boss
// layerOf, layerIndexOf, areaOf and leadsDown stay as aliases until no caller is left.
```

## Behavior

- `typicalLevel`: phases 1 to 3 add `min(column - 1, 5)`; phase 4 adds `min(max(column - 2, 0), 5)`, since its column 1 is the Waystation. That gives 10, 16 and 22 at the bosses and 28 at the tomb.
- `itemLevel` keeps every item level a seed rolls today, so loot does not move when monster levels go.
- `endlessScale` values: 2.26 at phase 5, 1.96 at 6, 1.77 at 7, 1.65 at 8, 3.53 at 9, 2.92 at 10 (doc 18). A test checks them.

## Stub

None needed: phases-core lands in the first wave and the helpers are pure.

## Contract tests

`test/gen/phases.test.ts`: the values above, and `columnOf` and `phaseOf` across a whole run.

## Changes

- v1: initial.
