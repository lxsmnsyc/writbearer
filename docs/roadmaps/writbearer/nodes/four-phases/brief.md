---
id: four-phases
title: Story run of 4 phases
status: todo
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
  - src/gen/layers.ts
  - docs/roadmaps/writbearer/nodes/four-phases/
shared:
  - src/content/bosses/index.ts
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

## Goal

Build the four phases of `docs/design/17-phases.md`: area themes that decide enemies, look and layout, the phase themes, the 12 bosses placed in phases 1 to 3, and phase 4 ending at the Creditor. Story legendaries come from the start and the bosses of phases 1 to 3; ut-offers gives them for phases 1 and 2 only today. Areas per phase and any scaling change come from fit-final and the maintainer's pick.

## Refine when

- phase-themes is approved at its gate, and fit-final's gate has a pick.
- Then split this into briefs: the theme roll and its data, layouts for new themes, boss pools by phase, the phase 3 legendary, phase 4 and the tomb, and lore or UI that names layers.

## Context

- `LAYERS` and `AREAS_PER_LAYER` in `src/gen/layers.ts`. Boss pools in `src/content/bosses/index.ts`. Stage shapes in `src/gen/stage/`.
- `bossGives` in `src/game/offers.ts` decides which bosses give a legendary.

## Sizing

Likely XL before it is split.
