---
id: four-phases
title: Story run of 4 phases
status: dropped
priority: must
type: feature
outline: true
milestone: gauntlets-stages
target:
from:
size: XL
spike: false
verify: pnpm vitest run test/gen
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent:
owns:
  - docs/roadmaps/writbearer/nodes/four-phases/
shared: []
reserves: []
provides: []
depends_on:
  - on: phase-themes
    kind: hard
    why: the approved doc 17 says what each phase and area theme holds
  - on: fit-final
    kind: hard
    why: its outcome, with the maintainer's pick, sets areas per phase and any scaling change
---

# Story run of 4 phases

Dropped 2026-11-30: refined into split-spawn, monster-registry, phases-core, encounter-roll, pair-packs, large-monsters, monster-stats, boss-stats, area-xp, rating-rules, rating-gen, area-effects, rating-ui, encounter-looks, pairs-p1a, pairs-p1b, pairs-p2a, pairs-p2b, pairs-p3a, pairs-p3b, pairs-p4a, pairs-p4b, sim-fidelity and fit-story.

## Goal

Build the four phases of `docs/design/17-phases.md` and the difficulty of `docs/design/18-difficulty.md`.

## Where docs 17 and 18 went

For `COVERAGE.md`.

| Doc item | Node |
|---|---|
| 17 Summary: 4 phases of 8 columns, grounds, elite affixes 1, 2, 2, 3 | phases-core (affix counts already built) |
| 17 Encounters: 32 as data, name, pair, look, layout, objectives, opening column | encounter-roll |
| 17 Choosing an area's encounter, at 10 areas (opening columns) | encounter-roll (10 areas: not built, 8 kept) |
| 17 Objectives by phase | already built (`objectivesFor`) |
| 17 Ruins layout, looks, boss field looks, Camps' and Towns' look | encounter-looks |
| 17 Bosses: three pools of 4, endless from all 12, fallback | phases-core |
| 17 Phase 4 and the tomb, 4 legendaries | phases-core |
| 17 Regalia by encounter | sb-regalia (outline) |
| 17 Encounter name on map and signpost | not placed: open choice of the phase-themes gate |
| 18 Pairs, exclusive, stand-ins | encounter-roll (data, stand-ins), pairs-p1a to pairs-p4b, be-deep-moth (Crown-Moth) |
| 18 Changes to designed monsters (Blight Mound, Siege Captain, Hollowed Noble, Ossuary Priest) | pairs-p2a, pairs-p4a |
| 18 Sizes: large rules, captain calls | large-monsters (runtime), pair-packs (threat 8) |
| 18 How an area forms from its pair | pair-packs (packs), large-monsters (waves, mobs) |
| 18 Mini-bosses by encounter, none in Elite areas | large-monsters |
| 18 Elite areas | pair-packs (extra large pack), large-monsters (farthest spot), area-effects (one more effect) |
| 18 Labyrinth objective | area-effects (no effects), rating-rules (traps) |
| 18 Area effects, roll, display | area-effects (roll, behavior), rating-ui (display) |
| 18 Ratings 0 to 8 | rating-rules (0, traps, 5, 7 camps, 8), rating-gen (3, 6), area-effects (2, 4, 6, 8 counts, 7 boss effect) |
| 18 Opening ratings, storage, links, end screen | rating-ui (storage, picker, clamp), rating-rules (link, save) |
| 18 Experience per area, hired mercs | area-xp |
| 18 Stat bands, no monster levels, endless | monster-stats |
| 18 Bosses, the Creditor | boss-stats |
| 18 Threat budget by column, restart | pair-packs |
| 18 Item level from phase and column | area-xp (loot, smith, Events) |
| 15 Rating 8 floor, strength signal | rating-rules, area-xp |
| 18 Sim check, sim faults first | sim-fidelity, fit-story |
