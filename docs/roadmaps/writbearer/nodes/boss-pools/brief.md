---
id: boss-pools
title: "Two boss pools of 5, with the moved bosses on their new rows"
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
verify: pnpm vitest run test/sim/boss-pool.test.ts test/game/boss-roll.test.ts test/sim/boss-stats.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 98169
owns:
  - src/content/bosses/index.ts
  - test/sim/boss-pool.test.ts
  - test/game/boss-roll.test.ts
  - docs/roadmaps/writbearer/contracts/boss-def.md
  - docs/roadmaps/writbearer/nodes/boss-pools/
shared:
  - src/content/bosses/shared.ts
  - src/content/bosses/types.ts
  - test/sim/boss-stats.test.ts
  - e2e/map.spec.ts
reserves: []
provides: []
depends_on:
  - on: phases-core-3
    kind: hard
    why: needs TOMB_PHASE 2 and 3 phases; the frozen phases contract still says 4
---

# Two boss pools of 5, with the moved bosses on their new rows

## Goal

Phases 1 and 2 each roll their boss from a pool of 5. The Drowned Choir moves to phase 1 and the Usurper to phase 2. The Hollowed Saint and the Faceless Regent leave every pool and are parked. Every boss takes the stat row of its new phase.

## Context

- Source: doc 17 "Bosses"; doc 18 "Bosses"; `reviews/three-phases-impact.md`, the `src/content/bosses/index.ts` and `shared.ts` rows.
- `src/content/bosses/index.ts`: `POOLS` holds 3 pools of 4 by layer. Change to 2 pools of 5. Phase 1: Brood Mother, Drowned Reeve, Lantern-Eater, Abbess, Drowned Choir. Phase 2: `Gatekeeper`, Siege Crew, Bridge-Warden, Ossuary Bishop, Usurper.
- The order of ids inside a pool decides old seeds' rolls. Record the new order in `outcome.md`.
- `resolveBoss` falls back to the first built boss of a pool. Check which of the moved bosses are built. Each pool keeps one built boss. The Hollowed Saint is built today and has no pool: keep its def, and leave it out of `POOLS`.
- Stats: doc 18 "Bosses", the two rows. Phase 1 health 2800 to 4700, phase 2 health 5600 to 8400. A moved boss takes its new phase's row. The Drowned Choir and the Usurper were written for the old phase 3 and are rewritten inside their new rows. Phase 2's row is the level-14 numbers scaled by 1.22; the `Gatekeeper` is rewritten with it.
- `src/content/bosses/shared.ts` and `types.ts`: `phase < PHASES.length` and `rescaleToPhase` work for 3 phases (`phases-core-3` checked the length).
- Contract: `../../contracts/boss-def.change-request.md`. This node applies it once the orchestrator accepts it.
- `e2e/map.spec.ts` names the first built boss of a pool. Update it if the order changes it.

## Steps

- [ ] `POOLS` of 2 pools of 5.
- [ ] Boss stats on their rows.
- [ ] `BossDef.phase` reads 0 or 1 and the tomb has no pool.
- [ ] Contract applied. Update the tests.
- [ ] Add a changeset (`patch`).

## Acceptance

- [ ] Each of phases 1 and 2 rolls from exactly 5 bosses, none repeated across pools (`test/sim/boss-pool.test.ts`).
- [ ] The Hollowed Saint and the Faceless Regent are in no pool (test).
- [ ] Every built boss's health, attack, armor, accuracy and evasion sit inside its phase's row (`test/sim/boss-stats.test.ts`).
- [ ] The roll is deterministic by seed and draws nothing from other streams (test).
- [ ] `pnpm vitest run test/sim/boss-pool.test.ts test/game/boss-roll.test.ts test/sim/boss-stats.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Two pools and a stats pass on the built bosses. M.

## Notes for the worker

- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- The bb nodes build the unbuilt bosses later. Until then `resolveBoss` falls back.
