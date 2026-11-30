---
id: three-phases
title: Story run of 3 phases
status: todo
priority: must
type: feature
outline: true
milestone: gauntlets-stages
target:
from:
size: M
spike: false
verify: pnpm vitest run test/gen
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent:
owns:
  - src/gen/layers.ts
  - docs/roadmaps/writbearer/nodes/three-phases/
shared:
  - src/content/bosses/index.ts
reserves: []
provides: []
depends_on:
  - on: run-sim
    kind: hard
    why: its outcome gives the areas-per-phase numbers the maintainer picks from
---
# Story run of 3 phases

## Goal

Cut the story run from 4 phases to 3, as the maintainer decided (2026-11-29, `GOAL.md` open questions, Run length).

## Open before refining

- Areas per phase: run-sim's outcome compares 6, 8 and 10. The maintainer picks.
- Which lore layer goes or merges (the Marches, the Rift Road, the Undercroft, the Sunken Crown).
- Which 3 of the 12 bosses lose their layer, and whether endless still rolls all 12.

## Context

- `LAYERS` and `AREAS_PER_LAYER` in `src/gen/layers.ts`. Boss pools in `src/content/bosses/index.ts`. Lore in `docs/design/10-lore.md`, bosses in `docs/design/13-bestiary.md`.
- Story legendaries come from the phase 1 and phase 2 bosses (ut-offers).

## Sizing

Unknown until the questions are answered. M.
