---
id: fit-parties
title: Can a party without a Warden win? Fit the bearer's protection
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
added: 2026-12-02
spent: 332578
owns:
  - docs/roadmaps/writbearer/nodes/fit-parties/
shared:
  - test/support/run-sim.ts
  - tools/run-sim.ts
  - test/sim/run-sim.test.ts
reserves: []
provides: []
depends_on:
  - on: fit-story
    kind: hard
    why: builds on its sim fixes and its finding that only the Warden party keeps the bearer alive
---

# Can a party without a Warden win? Fit the bearer's protection

## Goal

Every run must be beatable with correct decisions. `fit-story` found that the bearer survives only when the party has a Warden. Its outcome is `docs/roadmaps/writbearer/nodes/fit-story/outcome.md`. The six starting recruits are six different jobs out of seven (`rollStartingJobs`, `src/content/recruits.ts`), so about 1 run in 7 offers no Warden. The maintainer decided (2026-12-02) to keep the recruits random. So a party without a Warden must also be able to win.

## Steps

1. Add a party set to `tools/run-sim.ts` that holds every 4-merc party from the six jobs other than the Warden (Vanguard, Duelist, Ranger, Sellsword, Cleric, Arcanist), plus one Warden party for reference. Keep the sim steering in `test/support/`, not `src/`.
2. Run rating 1, 16 seeds, focus picks, with the replay rule. Report which parties win every seed.
3. If no party without a Warden wins every rating-1 seed, find why the bearer dies, using the same traces as `fit-story`. Then fix it with the fewest game changes, for example the Vanguard's guard skill, threat, or how the mercs hold near the bearer. A change to a job's skill design (not just its numbers) is a rule change. Stop and report it instead of building it.
4. Rerun the Warden party at ratings 0 to 8 if any game number changed, and record each changed number, old and new, in `outcome.md`. Update doc 18's first-guess lines if they change.

## Acceptance

- At rating 1, at least one party without a Warden wins all 16 seeds. Otherwise the outcome states the cause and the rule change that would fix it.
- The Warden party still wins all 16 seeds at ratings 0 to 2.
- `pnpm typecheck`, `rtk proxy pnpm lint`, and `pnpm vitest run --testTimeout 180000` pass.

## Notes for the worker

- Fault in the sim before fault in the game: check the sim steers the mercs as a player would before blaming a job.
- The rating 7 trap fault (the sim bearer does not step off trap warnings) is out of scope.
