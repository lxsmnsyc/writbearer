---
id: fifth-round
title: Fifth-round rules: no desertion, no Silence, area item level, no Lore road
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
verify: pnpm typecheck && pnpm vitest run --testTimeout 180000
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-02
spent: 303316
owns:
  - docs/roadmaps/writbearer/nodes/fifth-round/
shared:
  - src/game/wages.ts
  - src/game/game/areas.ts
  - src/content/events.ts
  - src/game/objective.ts
  - src/gen/stage/objectives.ts
  - src/gen/map-rolls/encounters.ts
  - src/game/mutators.ts
  - src/gen/graph.ts
  - src/game/bonus.ts
reserves: []
provides: []
depends_on:
  - on: fit-parties
    kind: hard
    why: builds on the batch as fit-parties left it
---

# Fifth-round rules

## Goal

Build the code side of the maintainer's fifth-round decisions (`GOAL.md`, Decisions, "Fifth round", 2026-12-02). Each step below is one rule. Check the code first: a rule may already hold, and then the step is a test only.

## Steps

1. **No desertion.** A merc whose morale breaks stays in the party. It is weakened instead: pick the effect the morale code already has for low morale, or lower damage, and do not add a new mechanic. Remove desertion from `src/game/wages.ts`, `src/game/game/areas.ts`, `src/content/events.ts` and the UI (`src/ui/station.tsx`, `src/render/draw/hud.ts`). Test: a broken merc is still in the party after the next area.
2. **Unhired recruits leave.** The 2 Guild House recruits not hired are gone once the party leaves the Guild House. There is no bench. If this already holds, add a test only.
3. **No Silence objective.** Remove it from every encounter list and objective roll (`src/gen/stage/objectives.ts`, `src/gen/map-rolls/encounters.ts`, `src/gen/graph.ts`), and delete its code in `src/game/objective.ts` and `src/game/bonus.ts`. Update the docs that list it.
4. **Restless dead only from monster bodies.** In `src/game/mutators.ts`, nothing rises from a merc body. Test.
5. **Item level from the area.** A dropped or chest item takes the level of its fight area. Find where item level is set now (monsters have no level since `phases-core-3`). Test: items in a later area of a phase have a higher level than in its first area.
6. **No Lore road reward.** Remove Lore from the road rewards. Story text moves to Events, where it comes with a choice. Do not write new Events here: if an existing Event can carry the Lore text, move it there; otherwise note it in the outcome.
7. Update docs 17 and 18 and any design doc that states the old rule. Bump `SAVE_VERSION` if a saved field changes.

## Acceptance

- Each rule has a test that fails on `batch/writbearer` before this node.
- `pnpm typecheck`, `rtk proxy pnpm lint`, `pnpm vitest run --testTimeout 180000` pass.
- A changeset (`minor`) lists the visible changes.
