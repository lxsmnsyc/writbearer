---
id: fit-story
title: Is every seed beatable? Fit the three-phase game at every rating
status: done
priority: must
type: spike
story:
early: false
outline: false
milestone: gauntlets-stages
target:
ship: auto
land: auto
size: M
risk: low
spike: true
verify: pnpm vitest run test/sim/run-sim.test.ts
exclusive: []
fulfilled_by:
gate: true
added: 2026-11-30
spent: 404700
owns:
  - docs/roadmaps/writbearer/nodes/fit-story/
shared:
  - test/support/run-sim.ts
  - tools/run-sim.ts
  - test/sim/run-sim.test.ts
reserves: []
provides: []
depends_on:
  - on: sim-fidelity
    kind: hard
    why: the verdict needs the sim that protects the bearer, heals as the game does and traces losses
  - on: run-sim-3
    kind: hard
    why: measures the three-phase run: Labyrinth and Event branches, lives, level 29 at the tomb and the lost-seed replay
  - on: phases-core-3
    kind: hard
    why: measures the three-phase run as built
  - on: encounter-roll-16
    kind: hard
    why: measures areas that carry their encounter, from pools of 8, 8 and 16
  - on: pair-packs
    kind: hard
    why: measures areas formed from their pair and the budget by column
  - on: large-monsters
    kind: hard
    why: measures large monsters' calls, waves and Elite areas as built
  - on: monster-stats
    kind: hard
    why: measures written monster stats; the old level levers no longer exist
  - on: boss-stats
    kind: hard
    why: measures fixed boss and Creditor stats
  - on: boss-pools
    kind: hard
    why: measures the two pools of 5 and the moved bosses
  - on: creditor-retune
    kind: hard
    why: measures the Creditor at the level 29 numbers and the soul curve
  - on: affixes-to-effects
    kind: hard
    why: measures one modifier system: area effects, elite large monsters and mini-boss skills
  - on: start-level-1
    kind: hard
    why: measures 2 levels per fight area from level 1
  - on: six-recruits
    kind: hard
    why: the sim picks its party from 6 recruits
  - on: cleric-legendaries
    kind: hard
    why: the sim picks Cleric upgrades and needs the two new Heal legendaries
  - on: trap-field-gate
    kind: hard
    why: measures traps with the rating damage and the field only in stone encounters
  - on: rating-rules
    kind: hard
    why: runs every rating through rulesFor
  - on: rating-gen
    kind: hard
    why: ratings 3 and 6 change the map and Elite areas
  - on: area-effects
    kind: hard
    why: ratings 2 and up roll area effects
  - on: encounter-looks
    kind: behavior
    via: encounter
  - on: pairs-p1a
    kind: behavior
    via: monster-def
  - on: pairs-p1b
    kind: behavior
    via: monster-def
  - on: pairs-p2a
    kind: behavior
    via: monster-def
  - on: pairs-p2b
    kind: behavior
    via: monster-def
  - on: pairs-p3a
    kind: behavior
    via: monster-def
  - on: pairs-p3b
    kind: behavior
    via: monster-def
  - on: pairs-p4a
    kind: behavior
    via: monster-def
  - on: pairs-p4b
    kind: behavior
    via: monster-def
---

# Is every seed beatable? Fit the three-phase game at every rating

## Goal

Answer `GOAL.md`'s "Fit target" on the game of docs 17 and 18 as built: three phases, lives, level 29 at the tomb, area effects. With focus picks, can the sim's party beat every seed, at every rating from 0 to 8, in a run of 45 to 60 minutes? Report every lost seed after the replay rule, and for each say whether the sim or the game is at fault. Propose number changes (stat bands, boss rows, the Creditor and the soul curve, levels per area, large monster threat and calls, weights, lives, stand-up time, Event chances) for the orchestrator to apply. Change no game number here.

## Context

- Source: `GOAL.md` "Fit target", "Bearer in the sim", "Fit for the final boss" (2026-11-30) and "Three phases, act 3 style" with its third and fourth rounds (2026-12-01); doc 18 "The Creditor" ("Sim check", "Sim faults first"), "Lives" and "Levels over a run"; doc 17 "Run length".
- Prior report: `nodes/fit-final/outcome.md`; its sets and tools are in `nodes/fit-final/`. It measured the four-phase game, so its numbers are stale.
- Add `--rating 0..8` and `--ratings all` to `tools/run-sim.ts` and the run sim, reading `rulesFor` (contract rating). The run sim itself is `run-sim-3`'s.
- The three-phase game in numbers: 3 phases of 5 areas, 2 levels per fight area and boss (9 at the phase 1 boss, 19 at the phase 2 boss, 29 at the tomb), 3 to 0 lives, a Creditor of 12300 health with souls adding `60% x (1 - 0.96^souls)`.
- A seed is lost when the 4-merc focus party fails at any point. Replay it first (the replay rule below). For each seed that still loses, read the trace `sim-fidelity` added. "Sim at fault": the bearer died while a merc could have covered it, the party skipped healing the game offers, a pick the sim made no player would. "Game at fault": no sound play wins (an unanswerable pack, an unhealable phase, a boss beyond the band).
- Pairs nodes land over time. Record which encounters still fielded stand-ins in each set.
- A 32-seed set of four 4-merc parties takes 5 to 30 minutes. Run at most three sets at once.
- Run length: record fight minutes per phase and in all. The target is 45 to 60 minutes. If it is outside, propose the fewest changes (levels per area is the first knob for pace, Event chances the second).

## Steps

- [ ] `--rating` support, with a test that ratings 0 and 8 change the run as `rulesFor` says.
- [ ] Sets: 32 seeds, the 4-merc parties, focus picks, at ratings 0, 1, 2, 4, 6, 7 and 8 (all 9 if time allows). Plus rating 1 with random picks.
- [ ] Per set: share reaching and beating each boss and the Creditor, merc levels at each (against 9, 19 and 29), lives spent, souls at the Creditor, bearer deaths, fight minutes.
- [ ] Every lost seed: phase, area, encounter, cause, which replay choices were tried and which won, and sim or game at fault.
- [ ] Proposals: the smallest number changes that make every rating-1 seed winnable and the run 45 to 60 minutes, each with the set that shows it.

## Acceptance

- [ ] `outcome.md` holds the table per rating, the list of every lost seed with its verdict, and the proposals.
- [ ] Every sim fault found is fixed in the sim and the set rerun, or listed with why it stays.
- [ ] A level-29 party's win share against the Creditor at rating 1 is stated, with the souls it carried (doc 18 "Sim check").
- [ ] The run's length per phase and in total is stated.
- [ ] `pnpm vitest run test/sim/run-sim.test.ts` passes. Same seed, same report.

## Sizing

Machine time and reading traces; small code change. M.

## Notes for the worker

- Gate: the orchestrator applies number changes from the proposals before tuning starts (`cc-tuning`). The maintainer reviews the verdict, not the numbers.
- Keep raw outputs in `nodes/fit-story/reports/`, as fit-final did.
- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.

## Orchestrator notes (2026-11-30)

- From boss-stats: the Abbess test checks only that three mercs win (her Penitents spawned at level 1). Restore the two-merc check once summons have stats.
- From boss-stats: a no-Cleric trio needed 4 levels over the Hollowed Saint's set level (1 of 6 wins at level). The Hollowed Saint is parked (no phase), so skip it.
- The run sim stops fighting when an Escort fails (escort-xp outcome), so a failed Escort levels the party only if the kills before the failure drained the area. Play on after the failure, as a player would, before judging a seed.
- Replay rule (maintainer, 2026-12-01, `GOAL.md`): a lost seed is replayed from the area it failed in, with the party as it entered, under other choices (target priority, spacing around the bearer, upgrade picks). It counts as unbeatable only if every variation loses. Report which seeds needed a replay and which choice won.

## Orchestrator notes (2026-12-01)

- This brief is `fit-three` from the impact list. It keeps the id `fit-story`, its gate and its spike flag.
- Endless is dropped, so the old "endless scales bosses but not their summons" note no longer applies.
