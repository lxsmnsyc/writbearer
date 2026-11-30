---
id: fit-final
title: Is the party fit for the Creditor, and what makes it fit
status: done
priority: must
type: feature
outline: false
milestone: starting-jobs
target:
from:
size: L
spike: false
verify: pnpm sim:run --seeds 8 --phases 4 --final && pnpm vitest run test/sim/run-sim.test.ts
exclusive: []
fulfilled_by:
gate: true
added: 2026-11-30
spent: 304226
owns:
  - test/support/run-sim.ts
  - tools/run-sim.ts
  - test/sim/run-sim.test.ts
  - docs/roadmaps/writbearer/nodes/fit-final/
shared: []
reserves: []
provides: []
depends_on: []
---

# Is the party fit for the Creditor, and what makes it fit

## Goal

Answer the maintainer's question (`GOAL.md`, "Three phases", Fit for the final boss): does a party reach the Creditor levelled enough to beat it? If not, find which changes make it fit, so the maintainer can pick between changing the phase structure and changing merc scaling. This node measures and proposes. It changes no game numbers.

## Context

- The simulation: `test/support/run-sim.ts`, `tools/run-sim.ts` (`pnpm sim:run`). Reports so far: `nodes/run-sim-tiers/outcome.md` (mercs reach each boss 2 to 4 levels below it; no run reaches phase 3).
- The Creditor: `docs/design/10-lore.md`, "In the game so far". It is level 36, balanced against four level 32 mercs; souls of dead mercs add 6% each to its health and damage, and dead mercs not torn apart rise on its side. `?tomb` starts a run in the tomb.
- Experience: `src/sim/progress.ts` (a level needs `20 × level^1.5`; kills give 10 per monster level, 35 for an elite, 150 for a boss). Monster levels: `monsterLevel` in the generator. Areas per phase: `--areas`.
- Phase 3 ends at the Creditor, not a pool boss (`GOAL.md`, "Three phases").

## Steps

- [ ] A `--final` option: the last phase ends with the tomb and the Creditor fight, played in the sim with souls and risen mercs as the game does.
- [ ] Add parties of 4 mercs (the Guild hires 4) beside the `bosses.test.ts` parties.
- [ ] Structure: the maintainer is weighing 4 phases against 3 (2026-11-30). With 4 phases a story run gives 4 legendaries: 1 at the start and 1 each for the bosses of phases 1 to 3; the last phase ends at the Creditor. Run every report below for both 3 and 4 phases, with legendaries at the start and on every boss but the last phase's.
- [ ] Baseline: 32 seeds, 3 and 4 phases, 8 areas, both pick modes. Report the share reaching the Creditor, the share beating it, the mean living merc level at it against its level, and souls carried.
- [ ] Levers, each alone, then the best pair: areas per phase (8, 10, 12); experience per kill (×1.5, ×2); the level curve exponent (1.5 to 1.3); monster level growth per area (today's, and two flatter curves). Keep each lever as a sim-only override, not a game change.
- [ ] For each lever, the same report, the run length in areas, and the sim's total fight time per run. Doc 01 targets 60 to 75 minutes a run, 15 to 18 minutes a phase, 1.5 to 3 minutes per fight.

## Acceptance

- [ ] The outcome holds the baseline and each lever's report, 32 seeds each.
- [ ] The outcome names, for each lever, the smallest setting where 4-merc parties with focus picks beat the Creditor in at least half the runs that reach it, and reach it in at least a third of runs. These targets are a first guess for the maintainer to confirm at the gate.
- [ ] Same seed, same report.
- [ ] Fast check passes.

## Sizing

A new end fight in the sim, sim-only overrides and many runs. L.

## Notes for the worker

- Do not change game numbers in `src/`. Overrides live in the sim and its CLI.
- The phase themes are not built yet. Run on today's generator; the last phase's areas stand in for the main setting.
