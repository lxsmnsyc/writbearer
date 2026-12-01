---
id: no-endless
title: "Remove endless mode"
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
verify: pnpm vitest run test/game/no-endless.test.ts test/gen/phases.test.ts test/sim/boss-pool.test.ts test/sim/compendium.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 188442
owns:
  - src/game/spawn-steps/endless.ts
  - e2e/endless.spec.ts
  - test/game/no-endless.test.ts
  - docs/roadmaps/writbearer/contracts/area-spawn.md
  - docs/roadmaps/writbearer/nodes/no-endless/
shared:
  - src/gen/layers.ts
  - src/gen/graph.ts
  - src/gen/stage.ts
  - src/gen/stage/types.ts
  - src/gen/stage/field.ts
  - src/gen/map-rolls/index.ts
  - src/gen/map-rolls/encounters.ts
  - src/game/spawn-steps/index.ts
  - src/game/stage-spawn.ts
  - src/content/spawn.ts
  - src/content/monsters/place.ts
  - src/content/bosses/shared.ts
  - src/content/bosses/types.ts
  - src/content/bosses/index.ts
  - src/game/game.ts
  - src/game/game/types.ts
  - src/game/game/state.ts
  - src/game/game/route.ts
  - src/game/game/run.ts
  - src/game/game/saving.ts
  - src/game/save.ts
  - src/game/compendium.ts
  - src/ui/app.tsx
  - src/ui/offer.tsx
  - src/render/renderer.ts
  - e2e/seed.spec.ts
  - test/gen/phases.test.ts
  - test/gen/encounter-roll.test.ts
  - test/gen/graph.test.ts
  - test/gen/stage-snapshot.test.ts
  - test/support/run-sim.ts
  - test/sim/duelist.test.ts
  - test/sim/boss-pool.test.ts
  - test/sim/compendium.test.ts
  - test/sim/boss-stats.test.ts
  - test/sim/town.test.ts
  - test/sim/monster-stats.test.ts
  - test/sim/recruits.test.ts
reserves: []
provides: []
depends_on: []
---

# Remove endless mode

## Goal

Remove endless mode, its multipliers, its endless-only boss rolls and its saved fields. The decision of 2026-12-01 (`GOAL.md`, "Three phases, act 3 style", second round) drops endless. The story run is the only mode.

## Context

- Source: `docs/roadmaps/writbearer/reviews/three-phases-impact.md`, section "Endless"; `docs/design/17-phases.md` "Settled"; `docs/design/18-difficulty.md` "Settled".
- Generation: `src/gen/layers.ts` (`endlessScale`, `repeatOf`), `src/gen/graph.ts`, `src/gen/stage.ts`, `src/gen/stage/types.ts`, `src/gen/stage/field.ts`, `src/gen/map-rolls/index.ts` (`MapRollContext.endless`), `src/gen/map-rolls/encounters.ts`. Remove the endless parameters and the phase repeat.
- Spawn: delete `src/game/spawn-steps/endless.ts` and its entry in `src/game/spawn-steps/index.ts`. Remove the multiplier from `src/game/stage-spawn.ts`, `src/content/spawn.ts` (`atAreaPhase`), `src/content/monsters/place.ts`, `src/content/bosses/shared.ts`, `src/content/bosses/types.ts` and `src/content/bosses/index.ts` (the roll over all twelve bosses).
- Game and UI: `src/game/game.ts`, `src/game/game/types.ts`, `src/game/game/state.ts`, `src/game/game/route.ts`, `src/game/game/run.ts`, `src/game/game/saving.ts`, `src/game/save.ts`, `src/game/compendium.ts` (the mode flag, the saved field, the deepest-phase record); `src/ui/app.tsx` (the mode choice), `src/ui/offer.tsx` (the endless legendary limit), `src/render/renderer.ts`; `?endless` and `&endless` in links.
- Saves: a save with the endless flag loads as a story run, or the guard rejects it. Pick one, and say which in `outcome.md`.
- Contract: `../../contracts/area-spawn.change-request.md` removes the `endless` step. This node applies it once the orchestrator accepts it.
- `phases-core-3` rewrites `src/gen/layers.ts` after this node. Touch only the endless lines there.

## Steps

- [ ] Remove the endless parameters in generation and the map roll context.
- [ ] Delete the endless spawn step and the boss multiplier. Remove the endless-only boss roll.
- [ ] Remove the mode flag, the saved field, the record and the start screen choice. Handle old saves.
- [ ] Delete `e2e/endless.spec.ts`. Remove the endless cases from `e2e/seed.spec.ts` and the tests listed in `shared`.
- [ ] Add a changeset (`patch`).

## Acceptance

- [ ] `grep -rn "endless" src e2e test tools` finds no mode, flag, step or parameter. Prose in comments about another use of the word is fine.
- [ ] A save that held the endless flag loads as a story run, or is rejected with a message (`test/game/no-endless.test.ts`).
- [ ] A run link with `&endless` or `?endless` starts a story run.
- [ ] `pnpm vitest run test/game/no-endless.test.ts test/gen/phases.test.ts test/sim/boss-pool.test.ts test/sim/compendium.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Many files, each a small removal. Coupling is medium because the lines sit next to `phases-core-3`'s. M.

## Notes for the worker

- Remove code only. Do not change a number or a draw order.
- Shared files list the lines other nodes also touch. Edit only the endless lines.
- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
