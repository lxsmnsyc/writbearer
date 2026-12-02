---
id: pairs-p4b
title: "Phase 3 palace pairs: Royal Kennels, Armory, Reliquary"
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
verify: pnpm vitest run test/sim/pairs-p4b.test.ts test/content/monster-defs.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 215000
owns:
  - src/content/monsters/defs/p4b.ts
  - src/content/monsters/p4b/**
  - src/render/looks/monsters/p4b.ts
  - src/render/looks/monsters/p4b/**
  - test/sim/pairs-p4b.test.ts
  - docs/roadmaps/writbearer/nodes/pairs-p4b/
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

# Phase 3 palace pairs: Royal Kennels, Armory, Reliquary

## Goal

Build the 6 monsters phase 3's palace encounters still lack for the Royal Kennels (Kennel Beast, Hollowed Hound), the Armory (Royal Armorer, Hollow Squire) and the Reliquary (Reliquary Bearer, Chorister). Those encounters then field their own pair instead of stand-ins. The old phase 4 is gone: these are phase 3 encounters in columns 2 to 4 of the pool of 16, with the phase 3 band.

Each monster is one def and one look in this node's group files. It has stats in phase 3's band for its size, a signature ability (large) or trait (small), a card, a bestiary line and a figure.

## Context

- Source: `docs/design/18-difficulty.md` "Phase 3 pairs, palace", "Sizes"; `docs/design/17-phases.md` "Phase 3 encounters" (the Royal Kennels open in column 2, the Armory in column 3 and the Reliquary in column 4); `docs/design/13-bestiary.md` "Monsters for the pairs" ("New monsters" rows and "Art for the pairs").
- `../../contracts/monster-def.md`: the def and look shapes, `fixedStats`, the kind ids, and your group files `defs/p4b.ts` and `looks/monsters/p4b.ts`.
- `../../contracts/encounter.md`: the encounter rows already name these ids. `pairOf` drops the stand-in once `isBuilt` is true, with no edit here.
- Stats: doc 18 "Stat bands", phase 3 (the 3-phase band; `phases-core-3` rewrites `STAT_BANDS`). A large monster sits in the large band and costs 8 threat. A small one sits in the small band. Its threat is 1 for a swarm kind, 3 for a soldier kind and 2 for the rest.
- The large rules are large-monsters': 1.5x size, and captain calls of 2 small every 12 s, up to 6. They apply to any def of size large. Do not build them per monster.
- Telegraphs: lines, circles and rings shown first use the warning system (`src/sim/warning.ts`), as the Bloat's burst and boss moves do. Ground that burns uses `src/sim/zone.ts`.
- How a monster is added end to end, before the registry: `nodes/be-deep-church/outcome.md`. With the registry, every one of those tables reads your def. Touch none of them.

## Monsters

- **Kennel Beast** (`kennelBeast`, large): Leaps at the bearer from up to 6 tiles; it lands in a 1.5 tile circle shown first. Figure: Crawler, drawn large, with a collar.
- **Hollowed Hound** (`hollowedHound`, small): Quick. Only attacks. Figure: Crawler + a collar.
- **Royal Armorer** (`royalArmorer`, large): Every 8 seconds it gives the nearest monster 20 more armor, up to 60 a monster. Figure: Hollow soldier + a hammer and an anvil on its back.
- **Hollow Squire** (`hollowSquire`, small): Only attacks. Figure: Hollow soldier + a bundle of blades.
- **Reliquary Bearer** (`reliquaryBearer`, large): While it lives, monsters within 6 tiles cannot fall below 1 health. Figure: Cantor + a reliquary box on its back.
- **Chorister** (`chorister`, small): Every 3 seconds it heals the nearest monster 3% of its health. Figure: Penitent + a candle.

## Acceptance

- [ ] Each monster spawns through `spawnMonster` and sits in phase 3's band for its size. It has a card, a bestiary entry, a compendium slot and a figure (monster-def contract test).
- [ ] Each signature ability or trait does what its row says, warning first where the row says so. One test each in `test/sim/pairs-p4b.test.ts`.
- [ ] `pairOf` gives each of these encounters its own two monsters, no stand-in (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

3 large and 3 small monsters on existing systems, each in its own module. M.

## Notes for the worker

- Figures follow the minimalist rule: the base figure plus one large added shape, readable at 384x216.
- Numbers are first guesses. fit-story tunes them. Do not ask the maintainer to approve a number.
- Add a changeset (`minor`).
