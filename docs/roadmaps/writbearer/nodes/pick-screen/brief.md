---
id: pick-screen
title: Mercenary pick screen before the run
status: done
priority: must
type: feature
milestone: hub-items
size: M
risk: medium
verify: pnpm vitest run test/sim/recruits.test.ts test/sim/pick-screen.test.ts
exclusive: [e2e-port]
owns:
  - src/ui/pick-screen.tsx
  - src/game/game/recruits.ts
  - test/sim/pick-screen.test.ts
  - test/sim/recruits.test.ts
  - e2e/recruit.spec.ts
  - e2e/support/guild.ts
  - docs/roadmaps/writbearer/nodes/pick-screen/
shared:
  - src/gen/stage/havens.ts
  - src/game/game/run.ts
  - src/game/game/state.ts
  - src/game/game/fight.ts
  - src/game/game/areas.ts
  - src/game/input.ts
  - src/ui/app.tsx
  - src/ui/offer.tsx
  - test/support/run-sim.ts
reserves: []
provides: []
depends_on:
  - on: hub-run-design
    kind: contract
    via: hub-run
added: 2026-12-12
spent: 260000
---

# Mercenary pick screen before the run

## Goal

Mercenary selection moves to its own screen before the run, as DotA 2's hero pick (`docs/design/05-mercenaries.md#the-pick-screen`). The screen shows the 6 recruits; the player picks 4 and confirms; the run begins at the Guild House with that party. No recruit stands in the Guild House.

## Context

- Contract: `../../contracts/hub-run.md` (Pick screen part).
- Today: `generateGuild` places 6 recruits (`src/gen/stage/havens.ts` L89-135); `hire`, `join`, `meet` in `src/game/game/recruits.ts`; exit gate `exitsOpen` (`fight.ts` L97-100), `input.ts` L154, `state.hasFighter`; title `StartPicker` and `RecruitDialog` in `src/ui/offer.tsx`; start in `run.ts` `reset` L55-165.
- Offers: `rollStartingOffers` in `src/content/recruits.ts` (do not edit that file; it already rolls the 6).

## Acceptance

- [ ] Same seed gives the same 6 on the pick screen (test).
- [ ] Confirm is disabled until 4 are picked and one is a fighter (any job but the Cleric), with the reason shown (test, e2e).
- [ ] After confirm the party stands in the Guild House; no recruit figure is there; the road is open (e2e `recruit.spec.ts` rewritten).
- [ ] A resumed save skips the pick screen.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`
- [ ] `pnpm test:e2e` passes for `recruit.spec.ts`, `save.spec.ts`, `seed.spec.ts`.

## Sizing

One new screen; removes the recruit field. M.

## Notes for the worker

- Follow the ui-style rules: every state, instant feedback on pick and unpick.
- Portraits do not exist yet (`mj-portraits`): show the job figure as the merc panel does.
- Changeset: minor.
