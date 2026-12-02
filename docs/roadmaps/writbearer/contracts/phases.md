---
name: phases
version: 2
status: frozen
audience: internal
approved:
defined_by: phases-core-3
---

# Contract: phases

## Purpose

Where an area stands in the run, read one way everywhere, now that monster level no longer stands in for depth (doc 18, "Monster strength"). Replaces `monsterLevel(index)` as the depth signal for item levels and the director. Used by area-xp, monster-stats, boss-stats, pair-packs, encounter-roll-16, boss-pools, rating-gen, labyrinth-area, road-rewards, creditor-retune and fit-story.

## Interface

```ts
// src/gen/layers.ts
export const PHASES: readonly Phase[]; // 3, doc 17 order
export interface Phase { name: string; ground: Ground } // name is the HUD's region text
export const AREAS_PER_LAYER = 5; // 4 fight columns, then the boss's column (phases 1 and 2) or the tomb (phase 3)
export const phaseOf: (index: number) => number; // 0 to 2
export const columnOf: (index: number) => number; // 1 to 5 within the phase
export const itemLevel: (index: number) => number; // 2 + index, for loot, the smith and Events
export const typicalLevel: (index: number) => number; // doc 18 "Levels over a run": 1 + 10 x phase + 2 x (column - 1)
export const TOMB_PHASE = 2; // phase 3 ends at the tomb and has no boss
// layerOf, layerIndexOf, areaOf and leadsDown stay as aliases until no caller is left.
```

## Behavior

- A stage index is `phaseOf x 5 + column - 1`. The Waystation before phases 2 and 3 is not an area: it shares the index of its phase's column 1. The tomb is index 14.
- `typicalLevel`: 9 at the phase 1 boss (index 4), 19 at the phase 2 boss (index 9) and 29 at the tomb (index 14). A party gains 2 levels in every column and for every boss, and the tomb gives none.
- A map has 5 columns in phases 1 and 2, the last one the boss. In phase 3 the map has the 4 fight columns, and every area of the last one leads down to the tomb, which is not a map node. The Camp between column 4 and the tomb is `event-nodes`'.
- `itemLevel` keeps every item level a seed rolls today, so loot does not move when monster levels go.
- Saves: `SAVE_VERSION` is 4. An older save is rejected, since its stage index counts 8 areas a phase.

## Stub

None needed: the helpers are pure.

## Contract tests

`test/gen/phases.test.ts`: the values above, and `columnOf` and `phaseOf` across a whole run of 15 areas.

## Changes

- v1: initial.
- v2 (2026-12-01, phases-core-3): 3 phases of 5 areas, `TOMB_PHASE` 2, `typicalLevel` 9, 19 and 29 at the phase 1 boss, the phase 2 boss and the tomb. `repeatOf` and `endlessScale` are gone (`no-endless`).
- v2.1 (2026-12-01, affixes-to-effects): `Phase.affixes` is removed. Monsters roll no modifier.
