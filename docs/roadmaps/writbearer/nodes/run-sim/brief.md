---
id: run-sim
title: Naive whole-run simulation for difficulty
status: done
priority: must
type: feature
outline: false
milestone: starting-jobs
target:
from:
size: L
spike: false
verify: pnpm sim:run --seeds 8 --phases 3 && pnpm vitest run test/sim/run-sim.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-29
spent: 291347
owns:
  - tools/run-sim.ts
  - test/support/run-sim.ts
  - test/sim/run-sim.test.ts
  - package.json
  - docs/roadmaps/writbearer/nodes/run-sim/
shared:
  - package.json
reserves: []
provides: []
depends_on: []
---

# Naive whole-run simulation for difficulty

## Goal

Simulate a whole story run headless and report how hard it is, phase by phase, so per-rank gains, upgrade sizes, monster scaling and the number of areas per phase can be tuned from numbers. The maintainer asked for a naive measure first (upgrade tiers decision, `GOAL.md`, 2026-11-29). Careful measurement can come later.

## Context

- The run: `src/gen/layers.ts` (`LAYERS`, `AREAS_PER_LAYER` = 8), the layer map in `src/gen/graph.ts`, areas in `src/gen/stage.ts`, objectives in `src/game/objective.ts`, bosses in `src/content/bosses/`.
- Experience and levels: `src/sim/progress.ts`. A level needs `20 × level^1.5` experience. Kills give 10 per monster level, 35 for an elite, 150 for a boss.
- What exists: `test/sim/bosses.test.ts` fights one boss with a fixed party 4 levels below it. `test/sim/spell-impact.test.ts` measures rank-1 spells against basic attacks. Neither follows a party through a run.
- Helpers: `test/support/build.ts` (`setRank`, `withUpgrade`, `teach`).
- Story becomes 3 phases (`GOAL.md`, open questions). The tool must take the phase count and areas per phase as options and not read them only from `LAYERS`.

## Steps

- [ ] A headless runner in `test/support/run-sim.ts` with no DOM. It takes a seed, a party of 4 jobs, a phase count and an areas-per-phase count.
- [ ] Walk one path through each phase's map: pick each next area at random from the `map` stream. Fight areas spawn their packs and play their objective in the sim. Event, Camp and Town areas are skipped, but a Camp heals as it does in the game.
- [ ] Carry the party between areas: health, mana, deaths (permanent) and experience. A merc that levels spends its shard at once, on its first spell below the rank cap.
- [ ] Give upgrades through one function, `pickUpgrades(merc, tier)`, called on each cleared area and boss. For now it applies the current model's offers at random. When the upgrade tiers are built, only this function changes.
- [ ] End each phase on its boss. The run fails when the bearer dies or every merc is dead.
- [ ] A CLI, `tools/run-sim.ts`, run as `pnpm sim:run`. Options: `--seeds`, `--phases`, `--areas`, `--party`. It prints one table per run set.
- [ ] A test, `test/sim/run-sim.test.ts`, that runs 4 seeds of 1 phase and checks the report's shape. It gates no numbers.

## Report

For each phase, over all seeds:

- Share of runs that reach the phase, and that beat its boss.
- The party's mean merc level entering the boss, against the boss's level.
- Mercs lost, and the bearer's lowest health share.
- Time spent in fights.

## Acceptance

- [ ] `pnpm sim:run --seeds 8 --phases 3` finishes in under 5 minutes and prints the report.
- [ ] The same seed and party give the same report twice.
- [ ] The outcome records one run of 32 seeds for the parties of `bosses.test.ts` at 3 phases of 8 areas, and the same at 6 and 10 areas per phase.

## Sizing

New runner over existing generation and sim code, plus a CLI. Fights over a whole run may be slow, so the runner may need a faster tick or a time cap per area. L.

## Notes for the worker

- Do not tune game numbers here. Report them. Tuning is a later node.
- Where an objective cannot be played headless (one needs the bearer's input, such as Escort or the Labyrinth), count it as cleared after its packs die, and list it in the outcome.
- Steer the bearer and the mercs the way the existing sim tests do. Do not add AI to the game for this.
