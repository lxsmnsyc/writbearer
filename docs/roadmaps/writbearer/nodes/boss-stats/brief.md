---
id: boss-stats
title: Fixed stats for the bosses and the Creditor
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
verify: pnpm vitest run test/sim/boss-stats.test.ts test/sim/bosses.test.ts test/sim/boss.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 220000
owns:
  - src/content/bosses/abbess.ts
  - src/content/bosses/brood-mother.ts
  - src/content/bosses/gatekeeper.ts
  - src/content/bosses/hollowed-saint.ts
  - src/content/bosses/shared.ts
  - src/content/bosses/types.ts
  - src/content/creditor.ts
  - src/content/monsters/creditor.ts
  - src/game/game/tomb.ts
  - test/sim/boss-stats.test.ts
  - docs/roadmaps/writbearer/nodes/boss-stats/
shared:
  - src/content/bosses/index.ts
  - src/content/boss-moves.ts
  - src/game/stage-spawn.ts
  - test/sim/bosses.test.ts
  - test/sim/boss.test.ts
  - test/support/run-sim.ts
reserves: []
provides: []
depends_on:
  - on: monster-registry
    kind: contract
    via: monster-def
  - on: phases-core
    kind: contract
    via: phases
---

# Fixed stats for the bosses and the Creditor

## Goal

Give the four built bosses fixed stats inside their phase's boss band and the Creditor its fixed stats from doc 18, so no boss reads a level. A boss spawns with no level; endless multiplies a boss by its own phase's scale. Implement part 2 of the boss-def change request.

## Context

- Source: doc 18 "Bosses", "The Creditor", "Endless" (bosses); `../../contracts/boss-def.change-request.md` part 2.
- Bands: phase 1 health 3000 to 5000, attack 45 to 65, armor 20 to 70, accuracy 20, evasion 12; phase 2 5000 to 7500, 60 to 85, 40 to 100, 26, 18; phase 3 7000 to 10000, 75 to 105, 60 to 130, 32, 24. A boss with a flock or split health (the Abbess, the Drowned Choir) sits low on health; a heavily armored one (the `Gatekeeper`) low on health and high on armor. Today the Brood Mother at level 10 has about 4400 health.
- Phases after phases-core: Brood Mother and Abbess phase 1, `Gatekeeper` phase 2, Hollowed Saint phase 3.
- `BossDef.spawn(sim, level, x, z)` and `spawnBoss(sim, layer, level, ...)` in `src/content/bosses/index.ts`; arenas call them with `monsterLevel + 1`. Moves in `src/content/boss-moves.ts` keep their own damage, written for the same phase.
- The Creditor: `reveal(sim, bearer, level, souls)` in `src/content/creditor.ts`, called from `breakSeal` in `src/game/game/tomb.ts` at `monsterLevel(index) + 2`. New: health 12000, attack 80 to 95 a hit (Occult), 60 armor, accuracy 40, evasion 32. Its souls, raised mercs and drink keep their rules. The tomb's other foes take phase 4's bands.
- Endless: a boss takes its own phase's stats x `(L(n) + 9) / (L(own) + 9)` (contract phases, `endlessScale` generalised to the boss's own phase).
- `test/support/run-sim.ts` has `creditorLevelOf`, `bossLevelOf` and the `creditor` lever: replace them with the fixed stats and keep the sim compiling.

## Acceptance

- [ ] Each built boss's stats lie in its phase's boss band, at any column and any party level (test).
- [ ] The Creditor spawns with doc 18's numbers whatever the tomb's index (test).
- [ ] A boss in endless phase 5 has its own stats x its scale (test).
- [ ] `bosses.test.ts` boss wins still pass, or each changed expectation is explained in the outcome.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Five units' numbers and one signature change, with tests. M.

## Notes for the worker

- The bb-* nodes write the other eight bosses later in this shape; leave a worked example comment in one boss module.
- Rating 0's cut on the Creditor is rating-rules' one call in `tomb.ts`; keep `breakSeal` easy to extend.
