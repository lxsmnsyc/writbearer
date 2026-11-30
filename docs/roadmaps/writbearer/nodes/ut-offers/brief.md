---
id: ut-offers
title: Upgrade tiers: offers on clear, boss and run start
status: done
priority: must
type: feature
outline: false
milestone: starting-jobs
target:
from:
size: M
spike: false
verify: pnpm vitest run test/game/offers.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 480110
owns:
  - src/game/mastery.ts
  - src/game/offers.ts
  - src/ui/upgrade-offer.tsx
  - test/game/mastery.test.ts
  - test/game/offers.test.ts
  - docs/roadmaps/writbearer/nodes/ut-offers/
shared:
  - src/gen/graph.ts
  - src/game/game/rewards.ts
  - src/game/game/station.ts
  - src/game/game/saving.ts
  - src/game/game/route.ts
  - src/game/game/run.ts
  - src/game/game/state.ts
  - src/game/game.ts
  - src/game/save.ts
  - src/ui/app.tsx
  - src/render/draw/exits.ts
  - test/support/build.ts
  - docs/design/16-builds.md
  - docs/design/14-gauntlets.md
reserves: []
provides: []
depends_on:
  - on: ut-rules
    kind: contract
    via: builds
---
# Upgrade tiers: the offers in a run

## Goal

Give every living merc its own upgrade offer at the moments `GOAL.md` ("Upgrade tiers", Sources and Story count) names, and remove the old offers.

- Clearing a Fight area opens a common offer, then its chest drops. An Elite area and the Labyrinth objective give an elite instead.
- Clearing the boss of phase 1 or 2 gives a legendary offer. Later bosses give none in story.
- The run's start gives a legendary offer, before the first area.
- Waystations offer no upgrades. The Mastery road reward is no longer generated.
- An Elite area doubles its road reward.

## Context

- Today's offers: `src/game/mastery.ts`, `src/ui/upgrade-offer.tsx`, the Waystation hook `visitStation` in `src/game/game/station.ts`, the `mastery` entry of `REWARDS` in `src/game/game/rewards.ts`, and the forced Mastery node in `src/gen/graph.ts` (around line 504).
- Rules: `contracts/builds.md` version 3 (`offerTier`).
- Area clear and chest: `REWARDS[...].done(g, better)` in `src/game/game/rewards.ts`. Area kinds: `NodeKind` in `src/gen/graph.ts`. Boss areas: `src/game/game/route.ts`.
- The open offer joins the run snapshot (`src/game/game/saving.ts`), as mastery-offers did.

## Steps

- [ ] Rename `src/game/mastery.ts` to `src/game/offers.ts`. One queue of offers, one per living merc, shown one after another on `src/ui/upgrade-offer.tsx`.
- [ ] Queue the offers on area clear, on boss clear in phases 1 and 2, and at the run start.
- [ ] Stop generating `mastery` road rewards. Keep `mastery` in the `Reward` type so old saves load, and treat a loaded one as `gold`.
- [ ] Remove the Waystation offers.
- [ ] Double an Elite area's road reward: twice the gold, or two chests' worth of items.
- [ ] Update `docs/design/16-builds.md` and `docs/design/14-gauntlets.md` where they describe the old offers.

## Acceptance

- [ ] `test/game/offers.test.ts`: a cleared Fight area offers each living merc 3 commons; an Elite area and a Labyrinth offer elites; a phase-1 boss offers legendaries and a phase-3 boss none; the run start offers legendaries; an open queue survives save and load.
- [ ] No graph over 200 seeds holds a `mastery` reward.
- [ ] A dead merc gets no offer.
- [ ] Fast check passes.

## Sizing

Moves and rewires one feature across rewards, station and graph. M.

## Notes for the worker

- New RNG draws go last in their stream so existing seeds keep their maps.
- The test job in `test/support/build.ts` needs lines of all three tiers. Add them there.
