---
id: pairs-p2a
title: "Phase 2 pairs: Chasm Bridges, Siege Lines, Necropolis, Blight Seam"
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
verify: pnpm vitest run test/sim/pairs-p2a.test.ts test/content/monster-defs.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 232000
owns:
  - src/content/monsters/defs/p2a.ts
  - src/content/monsters/p2a/**
  - src/render/looks/monsters/p2a.ts
  - src/render/looks/monsters/p2a/**
  - test/sim/pairs-p2a.test.ts
  - docs/roadmaps/writbearer/nodes/pairs-p2a/
shared:
  - src/content/monsters/church-steps.ts
reserves: []
provides: []
depends_on:
  - on: monster-registry
    kind: contract
    via: monster-def
  - on: encounter-roll
    kind: contract
    via: encounter
  - on: phases-core-3
    kind: hard
    why: rewrites STAT_BANDS to the 3-phase bands of doc 18, which the frozen monster-def contract (v1 to v3) does not hold
---

# Phase 2 pairs: Chasm Bridges, Siege Lines, Necropolis, Blight Seam

## Goal

Build the 6 monsters phase 2 still lacks for the Chasm Bridges (Rift Vulture, Crawler), the Siege Lines (Siege Captain, Hollow Pikeman), the Necropolis (Ossuary Priest, Bone Thrall) and the Blight Seam (Blight Mound, Seam Grub). Those encounters then field their own pair instead of stand-ins. The Cliff Terraces' pair is built already.

Each monster is one def and one look in this node's group files. It has stats in phase 2's band for its size, a signature ability (large) or trait (small), a card, a bestiary line and a figure.

## Context

- Source: `docs/design/18-difficulty.md` "Phase 2 pairs", "Sizes"; `docs/design/13-bestiary.md` "Monsters for the pairs" ("New monsters" rows and "Art for the pairs").
- `../../contracts/monster-def.md`: the def and look shapes, `fixedStats`, the kind ids, and your group files `defs/p2a.ts` and `looks/monsters/p2a.ts`.
- `../../contracts/encounter.md`: the encounter rows already name these ids. `pairOf` drops the stand-in once `isBuilt` is true, with no edit here.
- Stats: doc 18 "Stat bands", phase 2. A large monster sits in the large band and costs 8 threat. A small one sits in the small band. Its threat is 1 for a swarm kind, 3 for a soldier kind and 2 for the rest.
- The large rules are large-monsters': 1.5x size, and captain calls of 2 small every 12 s, up to 6. They apply to any def of size large. Do not build them per monster.
- Telegraphs: lines, circles and rings shown first use the warning system (`src/sim/warning.ts`), as the Bloat's burst and boss moves do. Ground that burns uses `src/sim/zone.ts`.
- How a monster is added end to end, before the registry: `nodes/be-deep-church/outcome.md`. With the registry, every one of those tables reads your def. Touch none of them.
- The Rift Vulture was be-monsters-upper's. Doc 18 places it here, so this node builds it.
- Doc 18 change: the Ossuary Priest raises the party's kills as Bone Thralls, not Husks (`src/content/monsters/church-steps.ts`, its raiser's maker).

## Monsters

- **Rift Vulture** (`riftVulture`, large): A flyer: circles high, then dives at whoever is weakest (`src/sim/ai/flyer.ts`). Figure: Crawler + wings, drawn large.
- **Siege Captain** (`siegeCaptain`, large): Plants a war banner as it wakes; any monster within 5 tiles of the banner deals 20% more damage. The banner breaks as a horn post does. Figure: Hollow soldier + a tall banner.
- **Hollow Pikeman** (`hollowPikeman`, small): Only attacks, with a pike that reaches 2 tiles. Figure: Hollow soldier + a pike twice its height.
- **Bone Thrall** (`boneThrall`, small): A skeleton. Only attacks. Figure: Husk, drawn as bare bones.
- **Blight Mound** (`blightMound`, large): Does not move. Spits Venom at 6 tiles and buds a Seam Grub every 4 seconds (doc 18 change: not a Mite). Figure: Crawler, a swollen heap with no legs.
- **Seam Grub** (`seamGrub`, small): Only attacks. Figure: Mite, a pale ringed body.

## Acceptance

- [ ] Each monster spawns through `spawnMonster` and sits in phase 2's band for its size. It has a card, a bestiary entry, a compendium slot and a figure (monster-def contract test).
- [ ] Each signature ability or trait does what its row says, warning first where the row says so. One test each in `test/sim/pairs-p2a.test.ts`.
- [ ] `pairOf` gives each of these encounters its own two monsters, no stand-in (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

3 large and 3 small monsters on existing systems, each in its own module. M.

## Notes for the worker

- Figures follow the minimalist rule: the base figure plus one large added shape, readable at 384x216.
- Numbers are first guesses. fit-story tunes them. Phase 2's band is the 3-phase band of doc 18 (`phases-core-3` rewrites `STAT_BANDS`). Do not ask the maintainer to approve a number.
- Add a changeset (`minor`).
