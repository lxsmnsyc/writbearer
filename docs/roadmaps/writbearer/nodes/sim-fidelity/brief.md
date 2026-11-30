---
id: sim-fidelity
title: Run sim that protects the bearer, heals as the game does and traces every loss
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
risk: low
spike: false
verify: pnpm vitest run test/sim/run-sim.test.ts && pnpm sim:run --seeds 4 --phases 4 --final
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 371527
owns:
  - test/support/run-sim.ts
  - test/support/dodge.ts
  - tools/run-sim.ts
  - test/sim/run-sim.test.ts
  - docs/roadmaps/writbearer/nodes/sim-fidelity/
shared: []
reserves: []
provides: []
depends_on: []
---

# Run sim that protects the bearer, heals as the game does and traces every loss

## Goal

Fix the run sim faults fit-final found, before anyone tunes numbers on it: the mercs protect the bearer (the bearer stays back, the mercs hold the monsters' attention), the party heals as in the game (Life road rewards, potions, Towns, Camps), and every lost seed writes a trace that says where and why it was lost. GOAL.md "Bearer in the sim": a run where the bearer dies means the sim's mercs failed to protect it.

## Context

- Source: GOAL.md "Fit target", "Bearer in the sim" (2026-11-30); doc 18 "Sim faults first"; `nodes/fit-final/outcome.md` ("Where runs end", "Proposed learnings", the `--rest` lever).
- `test/support/run-sim.ts` (936 lines) plays a whole run headless and does not import `src/game/game/*` (it copies constants with a comment). It heals only at Camps, has no loot, and steers the bearer "behind the nearest merc". The bearer stays level 1 and caused 38 of 128 baseline 4-merc losses.
- Healing the game has that the sim leaves out: the Life road reward (`src/game/game/rewards.ts`), healing potions from loot and the starter pack (`src/gen/loot.ts`, `potionStack`), Towns' temple (`src/game/town.ts`), blossoms on the ground (`src/gen/stage/ground.ts`), Camps (`src/game/game/station.ts`, `rest`). Model each as the game does it, from the game's own functions or numbers. `--rest` stays as an upper-bound lever.
- Protection: the bearer keeps behind the party's front and away from aware monsters; mercs pick foes that target the bearer first, through the game's targeting (`src/sim/targeting.ts`) and threat where it exists. Do not add rules the game lacks: if the party cannot hold aggro with the game's own tools, the trace says so, and that is a game finding.
- Traces: for each lost seed, the area, the phase, the killer, the party's health and levels on entering, potions left, and which of the faults below it shows. Write them under `nodes/fit-story/` only when fit-story runs; here, add the `--trace` output.
- Other nodes edit this file to keep it compiling and in step with their rule (phases-core, encounter-roll, monster-stats, boss-stats, area-xp, rating-rules). Land early, so theirs come after.

## Steps

- [ ] Bearer steering and merc focus that protect the bearer.
- [ ] Life road rewards, potions from drops, Towns and blossoms, as the game gives them.
- [ ] `--trace`: one block per lost seed.
- [ ] Tests: a run with the bearer behind a Vanguard takes no bearer death on a seed fit-final lost to one; potions are drunk; a Life road reward heals.

## Acceptance

- [ ] On fit-final's baseline (`--seeds 32 --phases 4 --final`, 4-merc parties, focus picks), bearer deaths fall well below fit-final's 38 of 128 losses. Report the new count and the per-phase table in the outcome.
- [ ] Every lost seed prints a trace.
- [ ] Same seed, same report (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

One file with tests, the healing rules copied from known game code. M.

## Notes for the worker

- Keep the sim free of the DOM and of `src/game/game/*` imports, as now.
- Do not tune game numbers here. Note what the traces point at for fit-story.
- A 32-seed set takes 5 to 30 minutes; run at most three at once.
