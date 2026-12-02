---
id: start-level-1
title: "Start at level 1 and give 2 levels per area"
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
size: M
risk: medium
spike: false
verify: pnpm vitest run test/sim/area-xp.test.ts test/sim/start-level.test.ts test/sim/recruits.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 190000
owns:
  - src/sim/progress.ts
  - src/game/spawn-steps/xp.ts
  - src/game/wages.ts
  - test/sim/area-xp.test.ts
  - test/sim/start-level.test.ts
  - docs/roadmaps/writbearer/contracts/area-xp.md
  - docs/roadmaps/writbearer/nodes/start-level-1/
shared:
  - src/game/stage.ts
  - src/game/game/state.ts
  - src/game/game/fight.ts
  - src/content/recruits.ts
  - test/gen/balance.test.ts
  - test/sim/recruits.test.ts
  - e2e/recruit.spec.ts
reserves: []
provides: []
depends_on: []
---

# Start at level 1 and give 2 levels per area

## Goal

Mercs start at level 1 (`START_LEVEL = 1`). Every fight area, Labyrinth area and boss of phases 1 and 2 gives each living merc 2 levels (`LEVELS_PER_AREA = 2`). Kills fill the area's 2 levels by weight, and the clear gives the rest. The party then enters the phase 1 boss at level 9, the phase 2 boss at level 19 and the tomb at level 29. Recheck starting gold, the wage curve and the shard count from level 1.

## Context

- Source: `docs/design/18-difficulty.md` "Experience per area" and "Levels over a run"; `GOAL.md` Decisions, "Three phases, act 3 style", third round; `reviews/three-phases-impact.md`, table "Start level and levels per area".
- `src/game/stage.ts:107` and `:118`: `START_LEVEL = 5`, and `spawnParty` spawns mercs at it.
- `src/game/game/state.ts:29` and `:40`: `START_GOLD = 3 * wageFor(START_LEVEL + 1)`. Wages stay (maintainer, fourth round). Check that the starting gold still pays 3 wages, and that `wageFor` reads sensibly from level 1 to 29. Tune as a first guess.
- `src/game/wages.ts` and `src/content/recruits.ts` (`wageOf`, `wageFor`): the curve grows from level 5 today.
- `src/game/game/run.ts:135`: `rollStartingOffers(..., START_LEVEL)` rolls the Guild House offers at level 5. They roll at level 1.
- `src/sim/progress.ts` (`killXp`, `topUp`), `src/game/spawn-steps/xp.ts`, `src/game/game/listeners.ts` (`shareXp`), `src/game/game/fight.ts:154`: one level an area today. `LEVELS_PER_AREA = 2`: kills fill the area's 2 levels by weight, and `topUp` fills the rest on clear.
- Boss fields of phases 1 and 2 give levels. The tomb gives none. Camps, Events, Towns, Waystations and the Guild House give none.
- Contract: `../../contracts/area-xp.change-request.md`. This node applies it once the orchestrator accepts it.
- Tests that read `START_LEVEL`: `test/gen/balance.test.ts`, `test/support/run-sim.ts:775`, `test/sim/recruits.test.ts:16` and `:78`, `e2e/recruit.spec.ts:28`. Update them to 1.
- `docs/design/16-builds.md` counts shards. That is `doc16-sync`'s.

## Steps

- [ ] `START_LEVEL = 1`. Offers and `spawnParty` use it.
- [ ] `LEVELS_PER_AREA = 2` in `src/sim/progress.ts`. Kill share and `topUp` read it.
- [ ] Recheck `START_GOLD` and the wage curve from level 1 to 29. Note the result in `outcome.md`.
- [ ] Update the tests that read `START_LEVEL`.
- [ ] Add a changeset (`patch`).

## Acceptance

- [ ] A new party spawns at level 1 (test).
- [ ] A full clear and a bare clear of a Fight area each give exactly 2 levels (test in `test/sim/area-xp.test.ts`). A Labyrinth area gives 2 on clear. Events, Camps and the tomb give none.
- [ ] A merc that clears 4 fight areas and a boss in each of 2 phases has level 19 (test of the helpers; the run itself is `run-sim-3`'s).
- [ ] `START_GOLD` pays 3 wages. `wageFor` rises with level from 1 to 29 (test).
- [ ] A merc gets 28 shards from level 1 to 29 (test).
- [ ] `pnpm vitest run test/sim/area-xp.test.ts test/sim/start-level.test.ts test/sim/recruits.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Two constants and the tests that read them, plus a wage check. Blast radius is medium: the level scale moves every number keyed to level. M.

## Notes for the worker

- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- Mercs keep one level scale all run. Nobody hires a merc later (`no-hiring`), so no join level exists.
- Monster stats do not read levels. Only the party's level moves.
