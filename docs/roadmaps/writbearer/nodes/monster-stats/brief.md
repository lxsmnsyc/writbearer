---
id: monster-stats
title: No monster levels: written stats per phase and the endless multiplier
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
risk: high
spike: false
verify: pnpm vitest run test/sim/monster-stats.test.ts test/sim/compendium.test.ts test/gen/balance.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 445473
owns:
  - src/content/spawn.ts
  - src/content/monsters/old-king.ts
  - src/content/monsters/church.ts
  - src/content/monsters/blight.ts
  - src/content/monsters/drowned.ts
  - src/content/monsters/hollowed.ts
  - src/content/brood.ts
  - src/game/stage-spawn.ts
  - src/game/spawn-steps/endless.ts
  - test/sim/monster-stats.test.ts
  - docs/roadmaps/writbearer/nodes/monster-stats/
shared:
  - src/content/minibosses.ts
  - src/content/events.ts
  - src/game/captains.ts
  - src/game/alarms.ts
  - src/game/mutators.ts
  - src/game/objective.ts
  - src/game/game/run.ts
  - src/sim/raise.ts
  - src/sim/statuses.ts
  - src/sim/spectral.ts
  - src/sim/afflict.ts
  - src/sim/concealment.ts
  - src/sim/ai/skulker.ts
  - src/sim/ai/ward.ts
  - src/sim/sim.ts
  - src/gen/stage/level.ts
  - src/gen/stage.ts
  - test/support/run-sim.ts
reserves: []
provides: []
depends_on:
  - on: monster-registry
    kind: contract
    via: monster-def
  - on: split-spawn
    kind: contract
    via: area-spawn
  - on: phases-core
    kind: contract
    via: phases
---

# No monster levels: written stats per phase and the endless multiplier

## Goal

Monsters lose their level (GOAL.md "No monster levels", 2026-11-30). `spawnMonster` takes no level, every built monster's stats are written for the phase of its encounter inside doc 18's band, mini-bosses take their base monster's stats with their bonus on top, and summons and raised dead take written stats too. Endless multiplies a repeated phase's monsters by one number. No monster shows a level anywhere. Bosses and the Creditor are boss-stats'.

## Context

- Source: doc 18 "Monster strength", "Stat bands", "Endless", "In the code", "What the player sees"; doc 13 "Monsters for the pairs" ("Stats").
- Which phase each built monster belongs to: its encounter in doc 18's pair tables (the Tithe-Taker is phase 1 now, the Penitent phase 3, the Mite phase 1, ...). Stand-ins keep their own phase's stats; a large stand-in takes its phase's large band through the large step, as large-monsters builds it (write the band lookup so it can).
- Write stats with `fixedStats` (`../../contracts/monster-def.md`). Today a Hollow soldier at level 5 has 226 health, attack 37 to 43, 30 armor, accuracy 13, evasion 9 (doc 18): use today's numbers at each monster's typical level as the starting point and clamp them into the band.
- Callers that pass a monster level (grep `spawnMonster(`, `spawnMiniBoss(`, `.level` on monsters): `src/game/stage-spawn.ts` (packs and minis at `monsterLevel + 1`), `captains.ts` (`captain.level`), `alarms.ts`, `mutators.ts` and `run.ts` (`MutatorRun` level), `brood.ts` and `bosses/shared.ts` (summons at level - 2), `src/sim/raise.ts` (raised at corpse level - 2), `src/sim/ai/skulker.ts`, `ward.ts`, `concealment.ts`, `sim.ts`, `events.ts`.
- Thresholds that read `u.level` for any unit (`statuses.ts`, `spectral.ts`, `afflict.ts`): keep monsters' thresholds near today's values at their typical level, from their phase, not from a level. Say how in the outcome.
- Endless: the `endless` area spawn step multiplies health, attack, armor, accuracy and evasion by `endlessScale(phase)` (contract phases); 1 in a story run.
- `monsterLevel` (`src/gen/stage/level.ts` after split-spawn): remove every call you own. area-xp removes the loot, smith, Event and director reads. Whichever of the two lands second deletes `level.ts` and its re-export in `src/gen/stage.ts`.
- `test/support/run-sim.ts` uses `monsterLevel` and a `growth` lever that re-levels monsters: drop the lever and keep the sim compiling (sim-fidelity owns the file).
- Doc 18 says nothing of merc-side items whose numbers read a monster's level (curses, card drops). Keep them working and list them in the outcome.

## Steps

- [ ] `spawnMonster(sim, kind, x, z, options)` with no level; callers updated.
- [ ] Every built monster's template in band for its phase and size; mini-bosses on their base.
- [ ] Summons, calls, raised dead and mutator spawns take written stats.
- [ ] Thresholds; endless step; no screen shows a monster's level (find where it shows today, such as a unit tooltip, and list the files in the outcome).
- [ ] `test/sim/monster-stats.test.ts`: each built monster sits in its band at any column; a mini-boss is its base plus its bonus; endless phase 5 is x 2.26.

## Acceptance

- [ ] Every built monster's stats lie inside its phase's band for its size (test over `MONSTERS`).
- [ ] A monster spawned in column 1 and column 7 of a phase has the same stats (test).
- [ ] No monster's level reaches its stats; no screen shows a monster level (test on the compendium entry).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Uncertainty medium (thresholds, summons), size medium (about 20 files, most one-line). L; risk high because it moves every fight's numbers.

## Notes for the worker

- Numbers are first guesses for fit-story to tune; stay inside the bands.
- Do not change merc stats or `deriveStats` for mercs.
- `test/gen/balance.test.ts` may need new expectations; explain each one you change.
