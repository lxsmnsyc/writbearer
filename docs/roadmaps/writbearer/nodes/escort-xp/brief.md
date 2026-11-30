---
id: escort-xp
title: A failed Escort keeps paying kill experience
status: done
priority: must
type: fix
story:
early: false
outline: false
milestone: gauntlets-stages
target:
ship: auto
land: auto
size: S
risk: low
spike: false
verify: pnpm vitest run test/sim/area-xp.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 64000
owns:
  - src/game/spawn-steps/xp.ts
  - test/sim/area-xp.test.ts
  - docs/roadmaps/writbearer/nodes/escort-xp/
shared:
  - src/game/game/fight.ts
  - test/support/run-sim.ts
reserves: []
provides: []
depends_on: []
---

# A failed Escort keeps paying kill experience

## Goal

The maintainer's rule (`GOAL.md`, "Experience per area", 2026-12-01): an area's level is split over the monsters it rolled, so a failed Escort still pays for kills. The refugees' loss costs the chest and the upgrade offers, not experience.

## Context

- `checkObjective` in `src/game/game/fight.ts`: the failed branch calls `closeArea(g.stage)`, so kills after the failure pay nothing, and no top-up happens.
- `src/game/spawn-steps/xp.ts`: `takeKillShare` caps kills at `KILLS_MOST` (just under one level); the clear's `topUp` gives the rest.
- `test/support/run-sim.ts` gives no level when `objective?.failed` (around line 1080).

## Steps

- [ ] On a failed Escort, do not close the area. Kills keep paying their share.
- [ ] When the last monster the area rolled dies after a failure (the area's whole weight is taken, waves and mobs included), top up each living merc to its next level, as a clear does, and close the area. No offers, no chest.
- [ ] Leaving the area closes it (later nothing pays; partial experience already gained stays with the mercs).
- [ ] run-sim: match the game. A failed Escort levels only if the party kills everything the area rolled.
- [ ] Changeset: `patch`.

## Acceptance

- [ ] Test: a failed Escort, then kills, raises merc experience; killing every rolled monster gives exactly one level in total for the area.
- [ ] Test: a failed Escort gives no upgrade offers and no chest.
- [ ] `pnpm typecheck`, `rtk proxy pnpm lint`, `pnpm vitest run --testTimeout 60000` pass.
