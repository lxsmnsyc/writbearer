---
id: six-recruits
title: "Six recruits at the Guild House"
status: done
priority: must
type: feature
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
verify: pnpm vitest run test/sim/recruits.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 188600
owns:
  - src/content/recruits.ts
  - test/sim/recruits.test.ts
  - e2e/recruit.spec.ts
  - docs/roadmaps/writbearer/nodes/six-recruits/
shared:
  - src/ui/offer.tsx
reserves: []
provides: []
depends_on:
  - on: no-hiring
    kind: hard
    why: both edit test/sim/recruits.test.ts and e2e/recruit.spec.ts; the mid-run cases go first
  - on: start-level-1
    kind: contract
    via: area-xp
---

# Six recruits at the Guild House

## Goal

The run starts with mercenary selection at the Guild House. It shows 6 recruits, drawn by slot (was 5), and the player picks the party from them.

## Context

- Source: `GOAL.md` Decisions, the Guild House line and the fourth round; doc 17 "No hiring".
- `src/content/recruits.ts`: `STARTING_OFFERS = 5` becomes 6. `rollStartingJobs` draws one job for each slot in `SLOTS` (guard, striker, support), then others up to `STARTING_OFFERS`, no job twice, with one fighter at least. 7 starting jobs exist, so 6 distinct jobs always fit.
- `src/game/game/run.ts` (`rollStartingOffers`) and the Guild House field and UI (`src/ui/offer.tsx`, `src/ui/app.tsx`): show 6 recruit cards and let the player pick the party. Check that 6 cards fit the screen and that the keyboard order still works.
- The `recruits` stream order changes when the count changes. That is allowed. Record the new first-seed results in `outcome.md`.
- `test/sim/recruits.test.ts` and `e2e/recruit.spec.ts` assume 5 offers.

## Steps

- [ ] `STARTING_OFFERS = 6`. Check the roll for every seed in a sweep.
- [ ] Guild House cards and picks.
- [ ] Update the tests.
- [ ] Add a changeset (`patch`).

## Acceptance

- [ ] The Guild House rolls 6 recruits with distinct jobs, one per slot first, and at least one fighter, over 1000 seeds (`test/sim/recruits.test.ts`).
- [ ] The e2e flow sees 6 cards and picks a party (`e2e/recruit.spec.ts`).
- [ ] `pnpm vitest run test/sim/recruits.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

One constant, one screen, two tests. S.

## Notes for the worker

- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- `pnpm test:e2e` uses port 5199. Only one copy may run.
