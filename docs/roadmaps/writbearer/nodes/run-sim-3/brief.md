---
id: run-sim-3
title: "Run sim plays three phases, Labyrinth and Event branches, and lives"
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
size: L
risk: low
spike: false
verify: pnpm vitest run test/sim/run-sim.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 420000
owns:
  - test/support/run-sim.ts
  - tools/run-sim.ts
  - test/sim/run-sim.test.ts
  - docs/roadmaps/writbearer/nodes/run-sim-3/
shared: []
reserves: []
provides: []
depends_on:
  - on: phases-core-3
    kind: hard
    why: the sim steps the map and tomb index that node rewrites
  - on: labyrinth-area
    kind: hard
    why: the sim picks Labyrinth branches and plays them
  - on: event-nodes
    kind: hard
    why: the sim picks Event branches and heals at Camp and Town Events
  - on: merc-lives
    kind: hard
    why: the sim plays the stand-up and lives rules as the game does
  - on: start-level-1
    kind: hard
    why: both edit START_LEVEL in test/support/run-sim.ts
  - on: rating-rules
    kind: hard
    why: both edit test/support/run-sim.ts
---

# Run sim plays three phases, Labyrinth and Event branches, and lives

## Goal

Make the run sim play the three-phase game as the game does: 3 phases, Labyrinth and Event branches, lives, the level 29 tomb and the replay of a lost seed. Replaces the four-phase run sim of `run-sim` and `sim-fidelity`.

## Context

- Source: `reviews/three-phases-impact.md`, the `test/support/run-sim.ts` row; doc 18 "The Creditor" (Sim faults first), "Lives"; `GOAL.md`, replay rule (2026-12-01).
- `test/support/run-sim.ts` and `tools/run-sim.ts` today read 4 phases, `AREAS_PER_LAYER` columns, `TOMB_COLUMNS = AREAS_PER_LAYER - 2`, Camps, Respite and Town heals (`notes?: 'respite' | 'town'`), a Labyrinth counted as cleared without play, a level 28 target, mercs that died and rose, `aliveAtBoss`, and `START_LEVEL` at line 775.
- New behavior:
  - 3 phases and the new columns, with the Waystation and the Camp Event.
  - Pick Labyrinth and Event branches. Play the Labyrinth's traps. Play the Events' choices with a fixed policy.
  - Lives: each merc has the rating's lives. Lives chests go to the merc with the fewest. A merc with no life stays down until the area clears.
  - Heal at Camp Events and Town Events.
  - Start at level 1 and play to level 29 at the tomb.
  - A seed the sim loses is replayed from the failed area, with the party as it entered, under other choices (target priority, spacing around the bearer, upgrade picks). It counts as unbeatable only if every variation loses.
  - A merc down in the tomb stays down and feeds a soul.
- The sim picks the party from 6 recruits (`six-recruits`). Pick by slot, with the same rule as before.
- `fit-story` adds `--rating` and reads this sim.

## Steps

- [ ] Map and phase constants for 3 phases.
- [ ] Branch choice for Labyrinth and Event.
- [ ] Lives and the stand-up rule. Level 29 at the tomb.
- [ ] The replay of a lost seed, with a report of which choice won.
- [ ] Add a changeset (`patch`) only if a game file changes.

## Acceptance

- [ ] A sim run on a fixed seed reaches the tomb at level 29 with the standard party (`test/sim/run-sim.test.ts`).
- [ ] A merc with no life stays down until the area clears in the sim, and stands up at full health (test).
- [ ] The sim takes a Labyrinth area when it is offered and the policy says so, and plays it (test).
- [ ] A lost seed is replayed with other choices and reports the choice that won, or that none did (test).
- [ ] Same seed, same report (test).
- [ ] `pnpm vitest run test/sim/run-sim.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

A large test support file with many changed rules. L.

## Notes for the worker

- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- The sim's faults are fixed first. The bearer takes no scaling.
- `test/sim/run-sim.test.ts` skips "keeps the bearer alive behind a Vanguard" (seed S12) since no-raises: with no Temple raise a fallen merc stays down in the old sim. Turn it back on once the sim plays lives.
- `test/support/run-sim.ts` still tops up only living mercs at a clear. The game tops up every merc, fallen or not (start-level-1). Match the game.
- Report phase 1 gold against the first Waystation's wages (start gold 180, wages 130 a merc at level 9). Flag it, do not tune it here.
