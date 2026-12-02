---
id: pairs-p1a
title: "Phase 1 pairs: Burned Village, Blighted Wood, Drowned Fen, the Rim"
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
verify: pnpm vitest run test/sim/pairs-p1a.test.ts test/content/monster-defs.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 265800
owns:
  - src/content/monsters/defs/p1a.ts
  - src/content/monsters/p1a/**
  - src/render/looks/monsters/p1a.ts
  - src/render/looks/monsters/p1a/**
  - test/sim/pairs-p1a.test.ts
  - docs/roadmaps/writbearer/nodes/pairs-p1a/
shared: []
reserves: []
provides: []
depends_on:
  - on: monster-registry
    kind: contract
    via: monster-def
  - on: encounter-roll
    kind: contract
    via: encounter
---

# Phase 1 pairs: Burned Village, Blighted Wood, Drowned Fen, the Rim

## Goal

Build the 4 monsters phase 1 still lacks for the Burned Village (Gibbet Keeper, Husk), the Blighted Wood (Rotwood, Mite), the Drowned Fen (Drowned Wailer, Bloat) and the Rim (Chain Warden, Hollow soldier). Those encounters then field their own pair instead of stand-ins.

Each monster is one def and one look in this node's group files. It has stats in phase 1's band for its size, a signature ability (large) or trait (small), a card, a bestiary line and a figure.

## Context

- Source: `docs/design/18-difficulty.md` "Phase 1 pairs", "Sizes"; `docs/design/13-bestiary.md` "Monsters for the pairs" ("New monsters" rows and "Art for the pairs").
- `../../contracts/monster-def.md`: the def and look shapes, `fixedStats`, the kind ids, and your group files `defs/p1a.ts` and `looks/monsters/p1a.ts`.
- `../../contracts/encounter.md`: the encounter rows already name these ids. `pairOf` drops the stand-in once `isBuilt` is true, with no edit here.
- Stats: doc 18 "Stat bands", phase 1. A large monster sits in the large band and costs 8 threat. A small one sits in the small band. Its threat is 1 for a swarm kind, 3 for a soldier kind and 2 for the rest.
- The large rules are large-monsters': 1.5x size, and captain calls of 2 small every 12 s, up to 6. They apply to any def of size large. Do not build them per monster.
- Telegraphs: lines, circles and rings shown first use the warning system (`src/sim/warning.ts`), as the Bloat's burst and boss moves do. Ground that burns uses `src/sim/zone.ts`.
- How a monster is added end to end, before the registry: `nodes/be-deep-church/outcome.md`. With the registry, every one of those tables reads your def. Touch none of them.
- The Drowned Wailer and the Chain Warden were be-monsters-upper's (doc 13, "The Marches", "The Rift Road"). Doc 18 places them here, so this node builds them.

## Monsters

- **Gibbet Keeper** (`gibbetKeeper`, large): Its chop lands along a 3 tile line, shown first. It calls Husks (its captain call, large-monsters). Figure: Hollow soldier + a hood and a great axe.
- **Rotwood** (`rotwood`, large): Roots burst along a line toward the bearer, shown first, and hold whoever they catch for 2 seconds. Mites drop from it when struck. Figure: Dead tree + legs of roots.
- **Drowned Wailer** (`drownedWailer`, large): Spectral: neutral hits lose up to half their damage (`src/sim/spectral.ts`). As a large monster it draws the Bloats out of the water through its call. Figure: Husk, drawn pale and see-through.
- **Chain Warden** (`chainWarden`, large): Throws a hook at the bearer along a line shown first and drags it toward its pack (`src/sim/grab.ts`, `src/sim/ai/kidnapper.ts`, built by be-kidnappers). Figure: Hollow soldier + a hook on a long chain.

## Acceptance

- [ ] Each monster spawns through `spawnMonster` and sits in phase 1's band for its size. It has a card, a bestiary entry, a compendium slot and a figure (monster-def contract test).
- [ ] Each signature ability or trait does what its row says, warning first where the row says so. One test each in `test/sim/pairs-p1a.test.ts`.
- [ ] `pairOf` gives each of these encounters its own two monsters, no stand-in (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

4 large and 0 small monsters on existing systems, each in its own module. M.

## Notes for the worker

- Figures follow the minimalist rule: the base figure plus one large added shape, readable at 384x216.
- Numbers are first guesses. fit-story tunes them.
- Add a changeset (`minor`).
