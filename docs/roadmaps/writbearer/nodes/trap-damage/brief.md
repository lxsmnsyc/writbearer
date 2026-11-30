---
id: trap-damage
title: Labyrinth traps deal 40% of max health
status: done
priority: must
type: feature
outline: false
milestone: starting-jobs
target:
from:
size: S
spike: false
verify: pnpm vitest run test/game/hazards.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 65874
owns:
  - src/game/hazards.ts
  - test/game/hazards.test.ts
  - docs/roadmaps/writbearer/nodes/trap-damage/
shared:
  - docs/design/14-gauntlets.md
reserves: []
provides: []
depends_on: []
---
# Labyrinth traps deal 40% of max health

## Goal

Raise both Labyrinth trap kinds to 40% of max health per hit, as `GOAL.md` ("Upgrade tiers", Labyrinth objective) says. Two hits put down a merc or the bearer. The warnings stay as they are.

## Context

- `src/game/hazards.ts`: `SPIKES.share` is 0.12 and `VENT.share` is 0.22.
- The Labyrinth objective is `maze` in `src/game/objective.ts`.

## Acceptance

- [ ] Both shares are 0.4.
- [ ] A test in `test/game/hazards.test.ts` shows a full-health unit survives one hit and falls to the second.
- [ ] `docs/design/14-gauntlets.md` gives the new numbers.
- [ ] Fast check passes.

## Sizing

Two numbers, one test, one doc line. S.
