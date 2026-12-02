---
name: encounter
version: 2
status: frozen
audience: public
approved: 2026-11-30
defined_by: encounter-roll
---

# Contract: encounter

## Purpose

The encounter of doc 17: an area's name, monster pair, look, layout and objectives, rolled with the layer map. Every node that builds an area from its encounter reads this shape. Used by pair-packs, large-monsters, encounter-looks, area-effects, rating-gen, the pairs nodes (monster ids), fit-story and sim-fidelity.

## Design

The content is `docs/design/17-phases.md` ("Encounters", "Choosing an area's encounter") and `docs/design/18-difficulty.md` ("Monster pairs", "Before a pair is built"), which passed the phase-themes and difficulty-design gates on 2026-11-30. This contract adds no content of its own. For the user to confirm:

- **Opening column:** `opens` counts fight columns 1 to 4 and is the value in doc 17's tables. Every fight column of every phase opens at least 3 encounters, the boss column excluded.
- **Silence:** no encounter lists the Silence objective. A Silence room picks from every encounter open at its column.
- **Left out:** the encounter's name on the map and signpost, and Ritual in the Necropolis. Both stay open choices of the phase-themes gate.

## Interface

```ts
// src/gen/encounters/types.ts (new)
export type EncounterId = 'burnedVillage' | 'blightedWood' | /* ... 32 ids, the order of the pools */ 'reliquary';
export type Layout = 'grove' | 'cavern' | 'bridges' | 'halls' | 'ruins';
export interface EncounterLook {
  ground: Ground; // 'earth' | 'rock' | 'flagstone'
  layout: Layout;
  density?: 'dense' | 'sparse' | 'open'; // "Grove, dense", "Grove, sparse", "Ruins, open"
  patches?: { water?: [number, number]; embers?: [number, number]; blossoms?: [number, number] }; // absent: the phase's GROUND row
  props: readonly PropKind[]; // scenery, existing kinds; "as rubble" reads as 'rubble'
}
export interface EncounterDef {
  id: EncounterId;
  name: string; // 'Burned Village'
  phase: 0 | 1 | 2;
  opens: number; // first fight column (1 to 4) it may roll in, as doc 17 writes it
  large: MonsterKind; // doc 18 pair, may be an unbuilt PairKind
  small: MonsterKind;
  standIn: { large: MonsterKind; small: MonsterKind }; // built monsters of the same faction (doc 18 "Before a pair is built")
  objectives: readonly Objective[]; // doc 17 "Objectives" column; never 'ambush' or 'maze'
  stone?: boolean; // stone ground: may hold a trap field (trap-field-gate)
  look: EncounterLook;
}

// src/gen/encounters/index.ts (new)
export const ENCOUNTERS: readonly (readonly EncounterDef[])[]; // 3 rows of 8, 8 and 16, by phase; order fixed, it decides seeds
export const encounterById: (id: EncounterId) => EncounterDef;
export function pairOf(def: EncounterDef, built?: (kind: string) => boolean): { large: MonsterKind; small: MonsterKind; largeStandsIn: boolean; smallStandsIn: boolean };
export const BOSS_LOOK: Readonly<Record<string, EncounterId>>; // doc 17 "Boss fields": broodMother -> blightedWood, ...

// src/gen/graph.ts
MapNode.encounter?: EncounterId; // Fight and Elite areas
MapNode.effects?: readonly string[]; // area effect ids, filled by area-effects

// src/gen/stage/types.ts
AreaPlan.encounter?: EncounterId; AreaPlan.effects?: readonly string[]; AreaPlan.rating?: number; // absent: 1
Stage.encounter?: EncounterId; Stage.effects?: readonly string[]; // optional: old saves have neither
Pack.large?: number; // index into kinds of the pack's large monster (set by pair-packs)

// src/gen/map-rolls/index.ts (new)
export interface MapRollContext { phase: number; rating: number }
export type MapRoll = (rng: RNG, map: LayerMap, ctx: MapRollContext) => void;
export const MAP_ROLLS: readonly MapRoll[] = [
  rollEncounters, // map-rolls/encounters.ts, encounter-roll
  addRatingElite, // map-rolls/rating-elite.ts, rating-gen
  // rollLabyrinth (labyrinth-area) and rollEvents (event-nodes) join here, before rollAreaEffects
  rollAreaEffects, // map-rolls/effects.ts, area-effects
];

// src/game/game/state.ts
GameState.rating: number; // 1 until rating-rules sets it from the run's options
```

## Behavior

- `rollMap` in `src/game/game/route.ts` makes the map stream's RNG once, passes it to `generateLayerMap`, then to each `MAP_ROLLS` entry in order. `rollLabyrinth` runs first (labyrinth-area, 2026-12-01): it adds the roads of each Labyrinth pair, and the encounter roll must see those roads so no path meets an encounter twice. A Labyrinth takes an encounter by steps 1 to 4 and skips the objective fit. Draws before them do not move, so every map of a saved or shared seed keeps its rooms, kinds, objectives, rewards and mutators.
- The roll follows doc 17 "Choosing an area's encounter" steps 1 to 5: column by column, rooms in row order; pool = the phase's encounters open at the column (a Silence room takes any); drop those on any path into the room, then those already in the column; pick with equal weight; refill step 3, then step 2 (the one seen longest ago on the path first). The rule never reads the pool's size.
- **Objective follows the encounter** (doc 17 step 6, maintainer 2026-12-01): a room keeps its rolled objective when the encounter lists it. Otherwise it takes one of the encounter's objectives allowed at the depth (`objectivesFor`), with equal weight, then rolls its challenge again and replaces mutators the new objective does not allow. The run's opening Hunt and Silence rooms keep their objective.
- **Opening column** and **Silence:** as in Design.
- **Ambush and Labyrinth rooms:** the map may still lay an Ambush or a Labyrinth objective. No encounter lists them, so step 6 gives the room one of the encounter's objectives.
- `buildStage` copies `node.encounter`, `node.effects` and `g.rating` into the plan, and generation copies the encounter and effects onto the stage.
- `pairOf` gives the stand-in for a monster not built. A large stand-in gets the large rules and its phase's large band (large-monsters). Stand-ins are the only exception to "a monster belongs to one encounter".
- **Crowded** (an area effect) makes every swarm and wave of the area 25% larger: pair-packs and large-monsters read `plan.effects` for it.
- Camps, Events and Towns take no encounter. They use the look of the phase's first encounter with no enemies (encounter-looks).

## Stub

encounter-roll creates `map-rolls/rating-elite.ts` and `map-rolls/effects.ts` as no-ops and sets `GameState.rating = 1`. Before encounter-looks lands an encounter's look is ignored and the area takes its layer's plan; before pair-packs lands the area's packs ignore the pair.

## Contract tests

`test/gen/encounter-roll.test.ts`: no walked path meets an encounter twice in any phase over many seeds; no column shows one twice; every fight column of every phase opens at least 3 encounters (looped over every phase and column 1 to 4); no objective list holds `ambush` or `maze`; every Fight and Elite room has an encounter that lists its objective (Silence excepted) and is open at its column; every challenge and mutator suits the final objective; adding a 9th encounter to a phase changes no rule; maps before the roll are unchanged.

## Changes

- v1: initial.
- v2 (encounter-roll-16): 3 pools of 8, 8 and 16; `opens` counts fight columns 1 to 4; no `ambush` or `maze` objectives; no `endless`; `stone` flag; `rollLabyrinth` and `rollEvents` named for the later nodes.
