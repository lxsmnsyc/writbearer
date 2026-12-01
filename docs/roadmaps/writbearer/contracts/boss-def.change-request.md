# Change request: boss-def v3 to v4

- From node: boss-pools
- Status: open

## Problem

The decisions of 2026-12-01 in `GOAL.md` ("Three phases, act 3 style", with its third and fourth rounds) and docs 17 and 18, which are settled. The contract says three pools of 4 and endless rolls over all twelve bosses, with `rollBoss(rng, depth, endless, built?)` and `bossScale` for endless.

## Proposed change

- Two pools of 5: phase 1 (Brood Mother, Drowned Reeve, Lantern-Eater, Abbess, Drowned Choir) and phase 2 (`Gatekeeper`, Siege Crew, Bridge-Warden, Ossuary Bishop, Usurper). `BossDef.phase` is `0 | 1`.
- The Hollowed Saint and the Faceless Regent are in no pool. Phase 3 has no pool, since its last area is the tomb.
- `rollBoss(rng, depth, built?)` has no `endless` parameter. Remove the Endless behavior line and `bossScale(areaPhase, phase)`.
- A moved boss takes its new phase's boss row (doc 18 "Bosses").
- Contract test: each pool holds 5 and none repeats.

## Affected nodes

Used by bp-ground, bp-roll, bb-reeve-siege, bb-bishop-usurper, bb-bridge-lantern and bb-choir-regent. `boss-pools` adds a dependency on the contract to each bb node.

## Workaround in place

None. The node waits for the request to be accepted.

## Decision

<Filled in by the orchestrator: accepted or rejected, and why.>
