---
id: fit-story
title: Is every seed beatable? The run sim on the four-phase game at every rating
status: todo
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
spent:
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
  - on: phases-core
    kind: hard
    why: measures the four-phase run as built
  - on: encounter-roll
    kind: hard
    why: measures areas that carry their encounter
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
  - on: area-xp
    kind: hard
    why: measures one level per fight area
  - on: rating-rules
    kind: hard
    why: runs every rating through rulesFor
  - on: rating-gen
    kind: hard
    why: ratings 3 and 6 change the map and elites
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

# Is every seed beatable? The run sim on the four-phase game at every rating

## Goal

Answer GOAL.md's "Fit target" on the game docs 17 and 18 built: with focus picks, can the sim's party beat every seed, at every rating from 0 to 8? Report every lost seed, and for each say whether the sim or the game is at fault. Propose number changes (stat bands, boss bands, the Creditor, large monster threat and calls, weights) for the maintainer to pick. Change no game number here.

## Context

- Source: GOAL.md "Fit target", "Bearer in the sim", "Fit for the final boss" (2026-11-30); doc 18 "Open choices" (every number there is a first guess for this sim), "The Creditor" ("Sim check", "Sim faults first").
- Prior report: `nodes/fit-final/outcome.md`; its sets and tools are in `nodes/fit-final/`.
- Add `--rating 0..8` and `--ratings all` to `tools/run-sim.ts` and the run sim, reading `rulesFor` (contract rating). Drop levers the new game made meaningless, if earlier nodes left any.
- A seed is lost when the 4-merc focus party fails at any point. For each, read the trace sim-fidelity added. "Sim at fault": the bearer died while a merc could have covered it, the party skipped healing the game offers, a pick the sim made no player would. "Game at fault": no sound play wins (an unanswerable pack, an unhealable phase, a boss beyond the band).
- Pairs nodes land over time; record which encounters still fielded stand-ins in each set.
- A 32-seed set of four 4-merc parties takes 5 to 30 minutes; run at most three sets at once.

## Steps

- [ ] `--rating` support, with a test that rating 0 and 8 change the run as `rulesFor` says.
- [ ] Sets: 32 seeds, the 4-merc parties, focus picks, at ratings 0, 1, 2, 4, 6, 7 and 8 (all 9 if time allows); plus rating 1 with random picks.
- [ ] Per set: share reaching and beating each boss and the Creditor, merc levels at each (against doc 18's 10, 16, 22, 28), bearer deaths, fight minutes.
- [ ] Every lost seed: phase, area, encounter, cause, and sim or game at fault.
- [ ] Proposals: the smallest number changes that make every rating-1 seed winnable, each with the set that shows it.

## Acceptance

- [ ] `outcome.md` holds the table per rating, the list of every lost seed with its verdict, and the proposals.
- [ ] Every sim fault found is fixed in the sim and the set rerun, or listed with why it stays.
- [ ] `pnpm vitest run test/sim/run-sim.test.ts` passes; same seed, same report.

## Sizing

Machine time and reading traces; small code change. M.

## Notes for the worker

- Gate: the maintainer picks numbers from the proposals before tuning starts (cc-tuning).
- Keep raw outputs in `nodes/fit-story/reports/`, as fit-final did.

## Orchestrator notes (2026-11-30)

- From boss-stats: the Abbess test checks only that three mercs win (her Penitents spawned at level 1). Restore the two-merc check once summons have stats.
- From boss-stats: a no-Cleric trio needed 4 levels over the Hollowed Saint's set level (1 of 6 wins at level). Check her balance.
- Endless scales bosses but not their summons.
- From area-xp: a failed Escort gives no level; the maintainer rules on it.
- The run sim stops fighting when an Escort fails (escort-xp outcome), so a failed Escort levels the party only if the kills before the failure drained the area. Play on after the failure, as a player would, before judging a seed.
- Replay rule (maintainer, 2026-12-01, `GOAL.md`): a lost seed is replayed from the area it failed in, with the party as it entered, under other choices (target priority, spacing around the bearer, upgrade picks). It counts as unbeatable only if every variation loses. Report which seeds needed a replay and which choice won.
