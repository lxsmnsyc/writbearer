---
id: road-rewards
title: "Road rewards: Gold, Items and Lives"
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
verify: pnpm vitest run test/game/road-rewards.test.ts test/gen/graph.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 290000
owns:
  - src/ui/lives.tsx
  - test/game/road-rewards.test.ts
  - docs/roadmaps/writbearer/nodes/road-rewards/
shared:
  - src/gen/graph.ts
  - src/game/game/rewards.ts
  - src/game/game/areas.ts
  - src/ui/map.tsx
  - src/ui/icons.ts
  - src/render/draw/exits.ts
  - src/sim/unit.ts
reserves: []
provides: []
depends_on:
  - on: phases-core-3
    kind: hard
    why: needs 5 columns a phase; the frozen phases contract still says 8
  - on: labyrinth-area
    kind: hard
    why: the different-at-a-fork rule counts a Labyrinth area as a road with its own kind, and both edit the area kinds in src/gen/graph.ts
---

# Road rewards: Gold, Items and Lives

## Goal

A fight's chest holds Gold, Items or Lives. The map and the signpost show the kind before the party picks a road. Two roads from one fork never show the same kind. An Elite area does not double its chest. A Lives chest gives 4 lives, which the player assigns to mercs. Cards, Materials and Respite stop being road rewards.

## Context

- Source: doc 17 "Road rewards"; `reviews/three-phases-impact.md`, the `Reward`, `REWARDS` and `rewards.ts` rows.
- `src/gen/graph.ts` `Reward`, `REWARDS`, `REWARD_NAME`: `gold`, `items`, `lives`. The old `arms` reward is Items, so a save with `arms` loads as `items`. A save with `cards`, `materials`, `respite` or `mastery` pays gold. The impact list says `arms` pays gold too; doc 17 calls Items "the old Arms reward", so this brief keeps the items.
- The reward draw skips a kind taken at the same fork. A fork has at most 3 exits and 3 kinds. A Labyrinth area counts as a road with its own kind. Rolled from the `map` stream.
- `src/game/game/rewards.ts`, `src/game/game/fight.ts` (`REWARDS[g.prize].done`), `src/game/game/areas.ts:84` (`g.sim.spared = g.prize === 'respite'`): entries for gold, items and lives. Remove `respite` and the `spared` flag if nothing else uses it. Cards and Materials still drop from monsters.
- A Lives entry opens an assign screen in `src/ui/lives.tsx` for 4 lives. The player gives them one at a time to any mercs, at the chest or in the pause menu. A merc holds any number of lives.
- Add `lives: number` to a merc in `src/sim/unit.ts`, 0 by default, and one function that adds a life. `merc-lives` builds what a life does.
- UI: icons and names for Gold, Items and Lives (`src/ui/icons.ts`, `src/ui/map.tsx`, `src/render/draw/exits.ts`). Nothing sells lives.
- Elite area: no doubling. An Elite Lives chest gives 4.

## Steps

- [ ] New reward kinds, names and icons. Old saves.
- [ ] The fork rule in the draw.
- [ ] Entries for each kind. Remove Respite.
- [ ] The Lives assign screen and the `lives` field.
- [ ] Add a changeset (`minor`).

## Acceptance

- [ ] Two exits of one fork never show the same reward kind, over 1000 seeds, with a Labyrinth area counted (`test/game/road-rewards.test.ts`).
- [ ] An Elite area's chest equals a Fight area's (test).
- [ ] A Lives chest adds exactly 4 lives across the mercs the player picks. It can all go to one merc (test).
- [ ] A save with `arms`, `cards`, `materials`, `respite` or `mastery` loads (test).
- [ ] No code reads the `respite` reward or `spared` (grep).
- [ ] `pnpm vitest run test/game/road-rewards.test.ts test/gen/graph.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

One reward table, one UI screen, one save fallback. M.

## Notes for the worker

- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- A life does nothing in a fight until `merc-lives`.
