---
id: pairs-p1b
title: "Phase 1 pairs: Carrion Field, Tithe Barn, Mill Weir"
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
verify: pnpm vitest run test/sim/pairs-p1b.test.ts test/content/monster-defs.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 253100
owns:
  - src/content/monsters/defs/p1b.ts
  - src/content/monsters/p1b/**
  - src/render/looks/monsters/p1b.ts
  - src/render/looks/monsters/p1b/**
  - test/sim/pairs-p1b.test.ts
  - docs/roadmaps/writbearer/nodes/pairs-p1b/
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

# Phase 1 pairs: Carrion Field, Tithe Barn, Mill Weir

## Goal

Build the 5 monsters phase 1 still lacks for the Carrion Field (Grave Gorger, Carrion Moth), the Tithe Barn (Tithe Bailiff, Tithe-Taker) and the Mill Weir (Drowned Miller, Weir Leech). Those encounters then field their own pair instead of stand-ins.

Each monster is one def and one look in this node's group files. It has stats in phase 1's band for its size, a signature ability (large) or trait (small), a card, a bestiary line and a figure.

## Context

- Source: `docs/design/18-difficulty.md` "Phase 1 pairs", "Sizes"; `docs/design/13-bestiary.md` "Monsters for the pairs" ("New monsters" rows and "Art for the pairs").
- `../../contracts/monster-def.md`: the def and look shapes, `fixedStats`, the kind ids, and your group files `defs/p1b.ts` and `looks/monsters/p1b.ts`.
- `../../contracts/encounter.md`: the encounter rows already name these ids. `pairOf` drops the stand-in once `isBuilt` is true, with no edit here.
- Stats: doc 18 "Stat bands", phase 1. A large monster sits in the large band and costs 8 threat. A small one sits in the small band. Its threat is 1 for a swarm kind, 3 for a soldier kind and 2 for the rest.
- The large rules are large-monsters': 1.5x size, and captain calls of 2 small every 12 s, up to 6. They apply to any def of size large. Do not build them per monster.
- Telegraphs: lines, circles and rings shown first use the warning system (`src/sim/warning.ts`), as the Bloat's burst and boss moves do. Ground that burns uses `src/sim/zone.ts`.
- How a monster is added end to end, before the registry: `nodes/be-deep-church/outcome.md`. With the registry, every one of those tables reads your def. Touch none of them.
- The Carrion Moth was be-monsters-upper's. Doc 18 places it here, so this node builds it.

## Monsters

- **Grave Gorger** (`graveGorger`, large): Every 8 seconds it eats a body within 3 tiles and heals 15% of its health (`src/sim/corpse.ts`). Figure: Crawler + a swollen belly and tusks.
- **Carrion Moth** (`carrionMoth`, small): A flyer in threes, drawn to the lantern; melee reaches it only when it lands to bite (`flies`, be-flyers). Each bite dims the bearer's light for a moment: a timed negative bonus through `src/sim/light.ts`, or `Sim.lantern` if gs-terrain-lantern has landed. Figure: Crawler + wings.
- **Tithe Bailiff** (`titheBailiff`, large): Every 10 seconds it marks a merc, shown over it; the marked merc deals 30% less damage until it hits the Bailiff. Figure: Penitent + a ledger and a cudgel.
- **Drowned Miller** (`drownedMiller`, large): Rolls its millstone along a 6 tile line, shown first; the stone knocks back whoever it hits (`src/sim/knockback.ts`). Figure: Husk + a millstone on its back.
- **Weir Leech** (`weirLeech`, small): Its bite slows a merc by 20% for 2 seconds. Figure: Crawler, a long flat body, no legs.

## Acceptance

- [ ] Each monster spawns through `spawnMonster` and sits in phase 1's band for its size. It has a card, a bestiary entry, a compendium slot and a figure (monster-def contract test).
- [ ] Each signature ability or trait does what its row says, warning first where the row says so. One test each in `test/sim/pairs-p1b.test.ts`.
- [ ] `pairOf` gives each of these encounters its own two monsters, no stand-in (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

3 large and 2 small monsters on existing systems, each in its own module. M.

## Notes for the worker

- Figures follow the minimalist rule: the base figure plus one large added shape, readable at 384x216.
- Numbers are first guesses. fit-story tunes them.
- Add a changeset (`minor`).
