---
id: pairs-p3b
title: "Phase 3 interior pairs: Cistern, Scriptorium, Hollowed Market"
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
verify: pnpm vitest run test/sim/pairs-p3b.test.ts test/content/monster-defs.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 225000
owns:
  - src/content/monsters/defs/p3b.ts
  - src/content/monsters/p3b/**
  - src/render/looks/monsters/p3b.ts
  - src/render/looks/monsters/p3b/**
  - test/sim/pairs-p3b.test.ts
  - docs/roadmaps/writbearer/nodes/pairs-p3b/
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

# Phase 3 interior pairs: Cistern, Scriptorium, Hollowed Market

## Goal

Build the 6 monsters phase 3 still lacks for the Cistern (Drowned Diver, Cistern Eel), the Scriptorium (Inquisitor, Scribe) and the Hollowed Market (Hollowed Butcher, Hollowed Urchin). Those encounters then field their own pair instead of stand-ins. Phase 3 is the last phase and rolls from a pool of 16 encounters (doc 17), so the monsters' written stats sit in doc 18's phase 3 band, which is row 2 of `STAT_BANDS` after `phases-core-3`.

Each monster is one def and one look in this node's group files. It has stats in phase 3's band for its size, a signature ability (large) or trait (small), a card, a bestiary line and a figure.

## Context

- Source: `docs/design/18-difficulty.md` "Phase 3 pairs, interior", "Sizes"; `docs/design/17-phases.md` "Phase 3 encounters" (the Cistern and the Scriptorium open in column 1, the Hollowed Market in column 2); `docs/design/13-bestiary.md` "Monsters for the pairs" ("New monsters" rows and "Art for the pairs").
- `../../contracts/monster-def.md`: the def and look shapes, `fixedStats`, the kind ids, and your group files `defs/p3b.ts` and `looks/monsters/p3b.ts`.
- `../../contracts/encounter.md`: the encounter rows already name these ids. `pairOf` drops the stand-in once `isBuilt` is true, with no edit here.
- Stats: doc 18 "Stat bands", phase 3 (the 3-phase band; `phases-core-3` rewrites `STAT_BANDS`). A large monster sits in the large band and costs 8 threat. A small one sits in the small band. Its threat is 1 for a swarm kind, 3 for a soldier kind and 2 for the rest.
- The large rules are large-monsters': 1.5x size, and captain calls of 2 small every 12 s, up to 6. They apply to any def of size large. Do not build them per monster.
- Telegraphs: lines, circles and rings shown first use the warning system (`src/sim/warning.ts`), as the Bloat's burst and boss moves do. Ground that burns uses `src/sim/zone.ts`.
- How a monster is added end to end, before the registry: `nodes/be-deep-church/outcome.md`. With the registry, every one of those tables reads your def. Touch none of them.

## Monsters

- **Drowned Diver** (`drownedDiver`, large): Sinks into water and rises under a merc 2 seconds later, shown as a ring first, and knocks the merc down. Figure: Husk + a diving helm.
- **Cistern Eel** (`cisternEel`, small): Its bite Shocks. Figure: Crawler, a long body with no legs, drawn pale.
- **Inquisitor** (`inquisitor`, large): Every 10 seconds it brands a merc, shown over it; for 6 seconds the branded merc takes 30% more damage. Figure: Cantor + a tall hat and a brand iron.
- **Scribe** (`scribe`, small): Throws ink; its hits Blind for 1 second. Figure: Penitent + a quill and an ink pot.
- **Hollowed Butcher** (`hollowedButcher`, large): Throws a cleaver along a 5 tile line, shown first; whoever it hits bleeds. Figure: the Hollowed + an apron and a cleaver.
- **Hollowed Urchin** (`hollowedUrchin`, small): Small and quick, goes for the bearer. Only attacks. Figure: the Hollowed, drawn small.

## Acceptance

- [ ] Each monster spawns through `spawnMonster` and sits in phase 3's band for its size. It has a card, a bestiary entry, a compendium slot and a figure (monster-def contract test).
- [ ] Each signature ability or trait does what its row says, warning first where the row says so. One test each in `test/sim/pairs-p3b.test.ts`.
- [ ] `pairOf` gives each of these encounters its own two monsters, no stand-in (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

3 large and 3 small monsters on existing systems, each in its own module. M.

## Notes for the worker

- Figures follow the minimalist rule: the base figure plus one large added shape, readable at 384x216.
- Numbers are first guesses. fit-story tunes them. Do not ask the maintainer to approve a number.
- Add a changeset (`minor`).
