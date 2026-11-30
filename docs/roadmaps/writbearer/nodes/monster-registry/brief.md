---
id: monster-registry
title: One module per new monster, registered in one place
status: done
priority: must
type: refactor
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
verify: pnpm typecheck && pnpm vitest run test/content/monster-defs.test.ts test/sim/compendium.test.ts test/content/monster-table.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 473848
owns:
  - src/content/monsters/defs/**
  - src/content/monsters/stats.ts
  - src/render/looks/monsters/**
  - test/content/monster-defs.test.ts
  - docs/roadmaps/writbearer/nodes/monster-registry/
shared:
  - src/content/monsters/table.ts
  - src/content/cards.ts
  - src/content/bestiary.ts
  - src/game/compendium.ts
  - src/ui/icons.ts
  - src/render/rig.ts
  - src/render/effects.ts
  - src/content/spawn.ts
reserves: []
provides: [monster-def]
depends_on: []
---

# One module per new monster, registered in one place

## Goal

Build the registration point of `contracts/monster-def.md`, as job-registry did for jobs, so eight pairs nodes can add 44 monsters at the same time, each in its own files. The shared tables (monster table, cards, bestiary, compendium order, icons, rig, threat) read registered defs and looks for kinds they do not list. Also add `fixedStats`, the way every new monster writes stats with no level. Freeze the contract.

## Context

- Contract: `../../contracts/monster-def.md`. Freeze it as built; bump the version if a shape differs from the draft.
- Precedent: `../../contracts/job-def.md` and `nodes/job-registry/outcome.md` (jobs register a `JobDef` and a `JobLook` in `src/render/looks/`). Monsters follow the same split: content defs never import render code.
- How a monster is added today end to end: `nodes/be-deep-church/outcome.md` ("Built") and commit `162891b`. Every file it lists is a table this node teaches to read the registry.
- `src/render/rig.ts` (1284 lines) draws monsters by kind with per-kind branches (`Kind`, `KINDS`, `OTHER_HIT`, `OTHER_SIZE`, `paperColor`, `isCrawler`, the draw functions). A `MonsterLook` names a built figure as its base and adds one shape through `draw`. Find the smallest hook that lets a look draw on its base figure.
- `THREAT` lives in `src/gen/stage/packs.ts` today (in `threat.ts` after split-spawn). Do not edit it: pair-packs reads `def.threat` through its own `threatOf`.
- Stats: doc 18 "Stat bands" and "In the code". `fixedStats` builds a `Template` with no per-level growth, so its derived health, attack and armor equal the written numbers at any level.

## Steps

- [ ] `src/content/monsters/stats.ts`: `PhaseStats`, `fixedStats`, and `STAT_BANDS` (doc 18's table) for the contract test.
- [ ] `src/content/monsters/defs/`: types, `kinds.ts` (`PAIR_KINDS`, the 44 ids), `index.ts`, and nine empty group files (`p1a.ts` to `p4b.ts`, `moth.ts`).
- [ ] `src/render/looks/monsters/`: types, `index.ts`, nine empty group files.
- [ ] Teach `MONSTERS`/`MonsterKind`, cards, bestiary, `MONSTER_ORDER`, icons, rig and effects to read the registries.
- [ ] `test/content/monster-defs.test.ts` with a test-only def and look, per the contract.

## Acceptance

- [ ] A test-only def registered in a group file spawns, has a card, a bestiary entry, a compendium slot, an icon and a figure, with no edit outside the group files (test).
- [ ] `fixedStats` gives the written health and attack at level 1 and level 20 (test).
- [ ] No built monster changes: the compendium and monster-table tests pass with their lists unchanged.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

New registries plus a read path in seven shared tables, no content. M.

## Notes for the worker

- Do not move built monsters into defs. They stay where they are; only new kinds use the registry.
- An unbuilt `PairKind` must still type-check where encounter data names it (encounter contract), and must never spawn.
- Keep `src/sim` and `src/content` free of DOM and render imports.
