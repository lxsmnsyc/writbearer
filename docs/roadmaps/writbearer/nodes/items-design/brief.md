---
id: items-design
title: Design the item recipes, slots and job kits
status: done
priority: must
type: spike
milestone: hub-items
size: M
risk: low
spike: true
gate: true
exclusive: []
owns:
  - contracts/items-v2.md
  - docs/design/06-items-inventory.md
  - docs/roadmaps/writbearer/nodes/items-design/
shared: []
reserves: []
provides: [items-v2]
depends_on: []
added: 2026-12-12
spent: 142947
---

# Design the item recipes, slots and job kits

## Goal

Draft the item rework's content so it can be built: the slots, each job's kit line, the components and trinkets, prices, sockets by tier, card scaling by percent, and the Uniques. Write it as the Design section of `../../contracts/items-v2.md` and in `docs/design/06-items-inventory.md`, then stop for the maintainer's review.

## Context

- Source: `docs/design/06-items-inventory.md` "Item rework" (recipes, tiers Base, Built, Advanced, Unique, sockets 3-4/2/1/0, no card item in a recipe, shop only at the Guild House).
- Open in the doc: which 2 armor slots, where shields go, 1 or 2 trinkets.
- Advice already given (2026-12-12, not decided): keep items simple, no per-copy rolls; each job's kit branches into 2 or 3 recipe lines, each ending in a named Unique; plain names below Unique; 2 or 3 Uniques per job.
- Prior art: DotA 2 recipes (components plus a recipe fee), Ragnarok Online sockets and cards. Today's bases: `src/content/items.ts` `BASES` and `src/content/uniques.ts`.
- Decide the fate of `src/content/sets.ts` (sets are not in the rework) and present it as a choice.

## Acceptance

- [ ] `contracts/items-v2.md`: Design section lists slots, every job's line with stats and effects in one line each, components, trinkets, Uniques, prices, and what is left out; Interface section has the `Recipe` and item types.
- [ ] Open questions put to the maintainer as choices, each with a recommendation.

## Sizing

Design only, about 7 job lines plus shared components. M.

## Notes for the worker

- Numbers are first guesses for the run sim to tune.
- Keep each job's line readable from one shape on the figure (the minimalist rule in `GOAL.md` Constraints).
