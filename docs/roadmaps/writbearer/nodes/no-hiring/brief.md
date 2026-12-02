---
id: no-hiring
title: "Remove mid-run hiring"
status: done
priority: must
type: refactor
story:
early: false
outline: false
milestone: gauntlets-stages
target:
ship: auto
land: auto
size: M
risk: medium
spike: false
verify: pnpm vitest run test/sim/no-hiring.test.ts test/sim/recruits.test.ts test/sim/town.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 205000
owns:
  - test/sim/no-hiring.test.ts
  - docs/roadmaps/writbearer/nodes/no-hiring/
shared:
  - src/game/game/recruits.ts
  - src/game/game/encounter.ts
  - src/game/game/areas.ts
  - src/gen/stage/havens.ts
  - src/gen/stage/field.ts
  - src/content/events.ts
  - src/game/town.ts
  - src/ui/town.tsx
  - src/ui/station.tsx
  - src/ui/offer.tsx
  - test/sim/recruits.test.ts
  - test/sim/town.test.ts
  - e2e/recruit.spec.ts
reserves: []
provides: []
depends_on: []
---

# Remove mid-run hiring

## Goal

The party picked at the Guild House is the run's party. Remove wanderers, Event hires and the Town's tavern. The Town has no tavern at all.

## Context

- Source: doc 17 "No hiring" and "Other places lives touch"; doc 18 "No hiring"; `GOAL.md`, third and fourth rounds; `reviews/three-phases-impact.md`, section "Recruits and hiring".
- `src/game/game/recruits.ts`: a merc hired mid-run joins at `START_LEVEL + floor(stageIndex / 2)`. Keep only the Guild House roll and delete the join logic.
- `src/game/game/encounter.ts`, `src/game/game/areas.ts`, `src/gen/stage/havens.ts`, `src/gen/stage/field.ts`: wandering mercs and havens that offer a hire. Remove the wanderer offer.
- `src/content/events.ts`, `src/game/town.ts`, `src/ui/town.tsx`, `src/ui/station.tsx`, `src/ui/offer.tsx`: remove every mid-run hire and the tavern. The `deserter` Event stays in the Event lists of phases 1 and 2 (doc 17), so keep its id. Give it outcomes that hire no one (gold, an item, or a fight).
- Keep `src/content/recruits.ts` and the `recruits` stream in `src/core/seed.ts`. The Guild House uses them. `six-recruits` changes the count to 6.
- Wages stay (maintainer, fourth round). The paymaster stays at the Waystation.
- Tests: keep the Guild House cases in `test/sim/recruits.test.ts`, `test/sim/town.test.ts` and `e2e/recruit.spec.ts`. Delete the mid-run cases.

## Steps

- [ ] Remove the join logic and the wanderer offers.
- [ ] Remove the Event and Town hires. Rewrite the `deserter` outcomes.
- [ ] Delete the mid-run test cases.
- [ ] Add a changeset (`patch`).

## Acceptance

- [ ] No Event, Town, haven or wanderer offers a merc (`test/sim/no-hiring.test.ts`, over every Event id and a Town).
- [ ] The party size never changes during a run (test).
- [ ] The Guild House still rolls and hires at the start (`test/sim/recruits.test.ts`).
- [ ] `grep -rn "tavern" src` finds nothing in the Town.
- [ ] `pnpm vitest run test/sim/no-hiring.test.ts test/sim/recruits.test.ts test/sim/town.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Removals across 10 files, no new system. M.

## Notes for the worker

- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- `no-raises`, `event-nodes` and `six-recruits` edit the same files after this node.
