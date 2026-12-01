---
id: pairs-p4a
title: "Phase 3 palace pairs: Palace Plazas, Throne Halls, Cathedral of the Seal, Royal Crypts"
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
verify: pnpm vitest run test/sim/pairs-p4a.test.ts test/content/monster-defs.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 230000
owns:
  - src/content/monsters/defs/p4a.ts
  - src/content/monsters/p4a/**
  - src/render/looks/monsters/p4a.ts
  - src/render/looks/monsters/p4a/**
  - test/sim/pairs-p4a.test.ts
  - docs/roadmaps/writbearer/nodes/pairs-p4a/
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

# Phase 3 palace pairs: Palace Plazas, Throne Halls, Cathedral of the Seal, Royal Crypts

## Goal

Build the 6 monsters phase 3's palace encounters still lack for the Palace Plazas (Hollowed Noble, Hollowed Courtier), the Throne Halls (Gilded Effigy, Royal Guardsman), the Cathedral of the Seal (Censer-Bearer, Seal Zealot) and the Royal Crypts (Revenant Knight, Crypt Shade). Those encounters then field their own pair instead of stand-ins. The old phase 4 is gone: these are phase 3 encounters in columns 3 and 4 of the pool of 16, with the phase 3 band. The Dark Gardens' Crown-Moth is be-deep-moth's; its large Skulker is built.

Each monster is one def and one look in this node's group files. It has stats in phase 3's band for its size, a signature ability (large) or trait (small), a card, a bestiary line and a figure.

## Context

- Source: `docs/design/18-difficulty.md` "Phase 3 pairs, palace", "Sizes"; `docs/design/17-phases.md` "Phase 3 encounters" (the Palace Plazas and the Throne Halls open in column 3, the Cathedral of the Seal and the Royal Crypts in column 4); `docs/design/13-bestiary.md` "Monsters for the pairs" ("New monsters" rows and "Art for the pairs").
- `../../contracts/monster-def.md`: the def and look shapes, `fixedStats`, the kind ids, and your group files `defs/p4a.ts` and `looks/monsters/p4a.ts`.
- `../../contracts/encounter.md`: the encounter rows already name these ids. `pairOf` drops the stand-in once `isBuilt` is true, with no edit here.
- Stats: doc 18 "Stat bands", phase 3 (the 3-phase band; `phases-core-3` rewrites `STAT_BANDS`). A large monster sits in the large band and costs 8 threat. A small one sits in the small band. Its threat is 1 for a swarm kind, 3 for a soldier kind and 2 for the rest.
- The large rules are large-monsters': 1.5x size, and captain calls of 2 small every 12 s, up to 6. They apply to any def of size large. Do not build them per monster.
- Telegraphs: lines, circles and rings shown first use the warning system (`src/sim/warning.ts`), as the Bloat's burst and boss moves do. Ground that burns uses `src/sim/zone.ts`.
- How a monster is added end to end, before the registry: `nodes/be-deep-church/outcome.md`. With the registry, every one of those tables reads your def. Touch none of them.

## Monsters

- **Hollowed Noble** (`hollowedNoble`, large): Each Courtier that dies within 6 tiles gives it 10% more attack for the rest of the area (doc 18 change: Courtiers, not the Hollowed). Figure: the Hollowed + a high collar and a long coat.
- **Hollowed Courtier** (`hollowedCourtier`, small): Only attacks. Figure: the Hollowed + a ruff.
- **Royal Guardsman** (`royalGuardsman`, small): Only attacks. Figure: Hollow soldier + a plumed helm.
- **Censer-Bearer** (`censerBearer`, large): Its smoke fills 3 tiles around it and moves with it; shots and spells from outside the smoke cannot target those inside (through `CheckTarget`, contract targeting). Figure: Penitent + a censer on a long chain.
- **Seal Zealot** (`sealZealot`, small): Runs at the bearer. Only attacks. Figure: Penitent + a seal on a cord.
- **Crypt Shade** (`cryptShade`, small): Spectral: neutral hits lose a third. Figure: Husk, drawn pale and see-through.

## Acceptance

- [ ] Each monster spawns through `spawnMonster` and sits in phase 3's band for its size. It has a card, a bestiary entry, a compendium slot and a figure (monster-def contract test).
- [ ] Each signature ability or trait does what its row says, warning first where the row says so. One test each in `test/sim/pairs-p4a.test.ts`.
- [ ] `pairOf` gives each of these encounters its own two monsters, no stand-in (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

2 large and 4 small monsters on existing systems, each in its own module. M.

## Notes for the worker

- Figures follow the minimalist rule: the base figure plus one large added shape, readable at 384x216.
- Numbers are first guesses. fit-story tunes them. Do not ask the maintainer to approve a number.
- Add a changeset (`minor`).
