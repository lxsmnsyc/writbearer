---
id: run-sim-tiers
title: Run the simulation on the upgrade tiers and drop the v2 helpers
status: done
priority: must
type: feature
outline: false
milestone: starting-jobs
target:
from:
size: M
spike: false
verify: pnpm vitest run test/sim/run-sim.test.ts test/sim/builds.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 230000
owns:
  - test/support/run-sim.ts
  - tools/run-sim.ts
  - test/sim/run-sim.test.ts
  - docs/roadmaps/writbearer/nodes/run-sim-tiers/
shared:
  - src/sim/builds.ts
  - test/sim/builds.test.ts
  - package.json
  - src/game/game/route.ts
  - src/game/objective.ts
  - src/content/jobs/warden/upgrades.ts
  - src/render/zones.ts
  - src/ui/icons.ts
  - src/sim/statuses.ts
  - src/sim/control.ts
reserves: []
provides: []
depends_on:
  - on: ut-offers
    kind: hard
    why: the sim must pick from the tier offers and every job's legendaries
  - on: run-sim
    kind: hard
    why: the sim must pick from the tier offers and every job's legendaries
  - on: vanguard-tiers
    kind: hard
    why: the sim must pick from the tier offers and every job's legendaries
  - on: warden-tiers
    kind: hard
    why: the sim must pick from the tier offers and every job's legendaries
  - on: ranger-tiers
    kind: hard
    why: the sim must pick from the tier offers and every job's legendaries
  - on: sellsword-tiers
    kind: hard
    why: the sim must pick from the tier offers and every job's legendaries
  - on: duelist-tiers
    kind: hard
    why: the sim must pick from the tier offers and every job's legendaries
  - on: arcanist-tiers
    kind: hard
    why: the sim must pick from the tier offers and every job's legendaries
  - on: cleric-tiers
    kind: hard
    why: the sim must pick from the tier offers and every job's legendaries
---

# Run the simulation on the upgrade tiers and drop the v2 helpers

## Goal

Switch run-sim to the upgrade tiers, rerun its report, and delete the one-upgrade-per-spell helpers once nothing calls them. The first report (`nodes/run-sim/outcome.md`) used the old offers and showed most runs lost in phase 1. The maintainer picks areas per phase for three-phases from this rerun.

## Context

- `pickUpgrades(merc, tier, rng)` in `test/support/run-sim.ts` holds every upgrade call. Tiers and offers: `contracts/builds.md` v3, `nodes/ut-rules/outcome.md`, `nodes/ut-offers/outcome.md`.
- Deprecated v2 helpers in `src/sim/builds.ts`: `applyUpgrade`, `cannotUpgrade`, `offerUpgrades`, `upgradeOf`.

## Steps

- [ ] `pickUpgrades` uses `offerTier` and `pickUpgrade`: a common on a Fight area clear, an elite on an Elite area and the Labyrinth, a legendary on the phase 1 and 2 bosses and at the run start. Each living merc picks at random from its 3 cards. A second mode favors the spell holding the most legendaries, as the intended play. Report both.
- [ ] Review nits from run-sim: label merc level at boss as "living mercs" and also report the share alive; extract `bossLevelOf(phase)`; reject non-integer `--seeds`, `--phases` and `--areas`.
- [ ] Delete the v2 helpers if `grep -rn` finds no caller in `src/`, `test/` or `tools/` beyond their own tests. Remove those tests.
- [ ] Delete the no-op Ambush exports `seesAmbushes`, `springAmbush` and `ambushersArrive` that warden-tiers left in the Warden module, and their callers in `src/game/game/route.ts` and `src/game/objective.ts`, with the Never Surprised comments there. Delete the stale keys of removed Ranger elites in `src/ui/icons.ts` (`pinDown`, `eagleEye`, `killshot`, `rearguard`, `spikeField`, `killingGround`, `arcVolley`, `thunderhead`) and of removed Cleric elites (`renew`, `cleanse`, `resurrection`, `martyr`, `wallOfFaith`, `veil`, `holyLight`, `turnUndead`, `consecrate`, `purge`, if no job uses them), the unused `RENEWED` status in `src/sim/statuses.ts`, the stale "Cleanse lifts it" comment in `src/sim/control.ts:89`, and the unused `trapField`, `rampart` and `spikeField` looks in `src/render/zones.ts` if no job uses them.
- [ ] Rerun 32 seeds of the `bosses.test.ts` parties at 3 phases of 6, 8 and 10 areas, both pick modes. Put the tables in the outcome next to the first report's numbers.

## Acceptance

- [ ] The outcome holds both reports and the comparison with `nodes/run-sim/outcome.md`.
- [ ] No caller of the v2 helpers remains, or the outcome names each one left.
- [ ] Fast check passes.

## Sizing

One function, three nits, a deletion and a report. M.

## Notes for the worker

- Do not tune game numbers. Report them.
