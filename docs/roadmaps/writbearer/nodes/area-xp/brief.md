---
id: area-xp
title: One level per fight area, and depth from phase and column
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
verify: pnpm vitest run test/sim/area-xp.test.ts test/sim/progress.test.ts test/sim/recruits.test.ts test/sim/item-tiers.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 285680
owns:
  - src/sim/progress.ts
  - src/game/spawn-steps/xp.ts
  - src/game/game/smith.ts
  - test/sim/area-xp.test.ts
  - docs/roadmaps/writbearer/nodes/area-xp/
shared:
  - src/game/game/listeners.ts
  - src/game/game/encounter.ts
  - src/game/game/recruits.ts
  - src/game/game/fight.ts
  - src/game/game/rewards.ts
  - src/game/town.ts
  - src/gen/stage/level.ts
  - src/gen/stage.ts
  - test/sim/progress.test.ts
  - test/support/run-sim.ts
reserves: []
provides: [area-xp]
depends_on:
  - on: split-spawn
    kind: contract
    via: area-spawn
  - on: phases-core
    kind: contract
    via: phases
  - on: monster-registry
    kind: contract
    via: monster-def
---

# One level per fight area, and depth from phase and column

## Goal

Clearing a fight area gives each living merc exactly one level (GOAL.md "Experience per area", 2026-11-30): kills fill the level by weight as the fight goes, and the rest comes on clearing it. Hired mercs join at the lowest living merc's level. Move every other read of monster level off it: loot and the smith use the item level of the phase and column, Events too, and the director scores the party against the typical level of the area. Freeze `contracts/area-xp.md`.

## Context

- Source: doc 18 "Experience per area" (all of it), "Mercs that join later"; doc 15 "Difficulty rating" ("Strength signal").
- Contract: `../../contracts/area-xp.md`. Weights: small 1, large 5, elite +5, boss 30, mini-boss 10. The `xp` area spawn step (`src/game/spawn-steps/xp.ts`) sets each placed unit's weight; `made` units weigh 0. Large means the large flag (large-monsters) or a def's size; read both.
- Kills: `killXp` and `KILL_XP` in `src/sim/progress.ts` (5, 35, 150 per monster level); `shareXp` in `src/game/game/listeners.ts` splits a kill over living mercs. New: each living merc gains the kill's full share of its own next level.
- Clear: tops each living merc up before the offers. Fight, Elite and Ambush areas with any objective (the Labyrinth too) and the boss fields of phases 1 to 3. Not Camps, Events, Towns, Waystations, the Guild House or the tomb. Find where a cleared area opens its offers (`src/game/game/rewards.ts`, `fight.ts`).
- The wave part the director leaves out gives nothing: count waves and mobs at the size they were rolled, since the director's cut happens later.
- Hired mercs: `START_LEVEL + floor(stageIndex / 2)` in `src/game/game/encounter.ts` (`mercLevel`), recruits at Camps and Towns (`recruits.ts`, `src/game/town.ts`). New: the lowest living merc's level.
- Item level: loot drops read `event.source.level` in `listeners.ts`; `src/game/game/smith.ts` and Events (`encounter.ts`, `scene.level`) read `monsterLevel`. Use `itemLevel(index)` (contract phases), which equals today's `monsterLevel`, so drops do not move.
- Director: `reportArea` in `fight.ts` sends `levelAhead = mean merc level - (monsterLevel + LEVEL_LEAD)`. New: mean level against `typicalLevel(index)`, a third for each level (doc 15).
- `monsterLevel` deletion: whichever of this node and monster-stats lands second deletes `src/gen/stage/level.ts` and its re-export.
- `test/support/run-sim.ts` shares kills with `killXp` and has `xpScale` and `curve` levers: switch it to the contract's functions and drop those two levers (sim-fidelity owns the file; keep the edit to that).

## Acceptance

- [ ] Doc 18's example: 30 small, 3 large, one elite weigh 50; a small kill fills 2% of a level (test).
- [ ] A full clear and a bare clear (no kills) each give every living merc exactly one level; a Camp gives none (test).
- [ ] A called monster gives nothing (test).
- [ ] A merc hired at a Camp joins at the lowest living merc's level (test).
- [ ] Loot for a seed is unchanged on a fixed area (test against today's drops).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

A rule change in one module and several one-line call-site moves. M.

## Notes for the worker

- `xp` stays in units of `xpToNext`, so saved runs keep their meaning.
- The shard per level and stat points stay in `gainXp`.
