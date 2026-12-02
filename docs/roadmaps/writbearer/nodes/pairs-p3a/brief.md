---
id: pairs-p3a
title: "Phase 3 interior pairs: Flooded Cellars, Sunken Streets, Barracks"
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
risk: low
spike: false
verify: pnpm vitest run test/sim/pairs-p3a.test.ts test/content/monster-defs.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 215000
owns:
  - src/content/monsters/defs/p3a.ts
  - src/content/monsters/p3a/**
  - src/render/looks/monsters/p3a.ts
  - src/render/looks/monsters/p3a/**
  - test/sim/pairs-p3a.test.ts
  - docs/roadmaps/writbearer/nodes/pairs-p3a/
shared: []
reserves: []
provides: []
depends_on:
  - on: monster-registry
    kind: contract
    via: monster-def
  - on: encounter-roll-16
    kind: contract
    via: encounter
  - on: phases-core-3
    kind: hard
    why: rewrites STAT_BANDS to the 3-phase bands of doc 18, which the frozen monster-def contract (v1 to v3) does not hold
---

# Phase 3 interior pairs: Flooded Cellars, Sunken Streets, Barracks

## Goal

Build the 4 monsters phase 3 still lacks for the Flooded Cellars (Drowned Bell, Bilge Rat), the Sunken Streets (Confessor, Chain Acolyte) and the Barracks (Hollow Halberdier, Hollow Crossbowman). Those encounters then field their own pair instead of stand-ins. Phase 3 is the last phase and rolls from a pool of 16 encounters (doc 17), so the monsters' written stats sit in doc 18's phase 3 band, which is row 2 of `STAT_BANDS` after `phases-core-3`. The Cloister's and the Hollowed Warrens' pairs are built already.

Each monster is one def and one look in this node's group files. It has stats in phase 3's band for its size, a signature ability (large) or trait (small), a card, a bestiary line and a figure.

## Context

- Source: `docs/design/18-difficulty.md` "Phase 3 pairs, interior", "Sizes"; `docs/design/17-phases.md` "Phase 3 encounters" (the Flooded Cellars and the Sunken Streets open in column 1, the Barracks in column 2); `docs/design/13-bestiary.md` "Monsters for the pairs" ("New monsters" rows and "Art for the pairs").
- `../../contracts/monster-def.md`: the def and look shapes, `fixedStats`, the kind ids, and your group files `defs/p3a.ts` and `looks/monsters/p3a.ts`.
- `../../contracts/encounter.md`: the encounter rows already name these ids. `pairOf` drops the stand-in once `isBuilt` is true, with no edit here.
- Stats: doc 18 "Stat bands", phase 3 (the 3-phase band; `phases-core-3` rewrites `STAT_BANDS`). A large monster sits in the large band and costs 8 threat. A small one sits in the small band. Its threat is 1 for a swarm kind, 3 for a soldier kind and 2 for the rest.
- The large rules are large-monsters': 1.5x size, and captain calls of 2 small every 12 s, up to 6. They apply to any def of size large. Do not build them per monster.
- Telegraphs: lines, circles and rings shown first use the warning system (`src/sim/warning.ts`), as the Bloat's burst and boss moves do. Ground that burns uses `src/sim/zone.ts`.
- How a monster is added end to end, before the registry: `nodes/be-deep-church/outcome.md`. With the registry, every one of those tables reads your def. Touch none of them.

## Monsters

- **Bilge Rat** (`bilgeRat`, small): Swarms through the water. Only attacks. Figure: Mite + a long tail.
- **Chain Acolyte** (`chainAcolyte`, small): Only attacks, with a short chain. Figure: Penitent + a short chain.
- **Hollow Halberdier** (`hollowHalberdier`, large): Its halberd sweeps a half circle 2.5 tiles deep, shown first, and knocks back whoever it hits. Figure: Hollow soldier + a halberd taller than it.
- **Hollow Crossbowman** (`hollowCrossbowman`, small): Its bolt flies along a line, shown first, and hits every merc on it. Figure: Hollow soldier + a crossbow.

## Acceptance

- [ ] Each monster spawns through `spawnMonster` and sits in phase 3's band for its size. It has a card, a bestiary entry, a compendium slot and a figure (monster-def contract test).
- [ ] Each signature ability or trait does what its row says, warning first where the row says so. One test each in `test/sim/pairs-p3a.test.ts`.
- [ ] `pairOf` gives each of these encounters its own two monsters, no stand-in (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

1 large and 3 small monsters on existing systems, each in its own module. M.

## Notes for the worker

- Figures follow the minimalist rule: the base figure plus one large added shape, readable at 384x216.
- Numbers are first guesses. fit-story tunes them. Do not ask the maintainer to approve a number.
- Add a changeset (`minor`).
