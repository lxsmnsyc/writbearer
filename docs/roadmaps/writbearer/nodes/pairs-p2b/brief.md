---
id: pairs-p2b
title: "Phase 2 pairs: Ember Kilns, Signal Towers, Plague Pits"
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
verify: pnpm vitest run test/sim/pairs-p2b.test.ts test/content/monster-defs.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-11-30
spent: 240000
owns:
  - src/content/monsters/defs/p2b.ts
  - src/content/monsters/p2b/**
  - src/render/looks/monsters/p2b.ts
  - src/render/looks/monsters/p2b/**
  - test/sim/pairs-p2b.test.ts
  - docs/roadmaps/writbearer/nodes/pairs-p2b/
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
  - on: phases-core-3
    kind: hard
    why: rewrites STAT_BANDS to the 3-phase bands of doc 18, which the frozen monster-def contract (v1 to v3) does not hold
---

# Phase 2 pairs: Ember Kilns, Signal Towers, Plague Pits

## Goal

Build the 6 monsters phase 2 still lacks for the Ember Kilns (Kiln Brute, Ember Husk), the Signal Towers (Beacon Keeper, Hollow Runner) and the Plague Pits (Pyre Monk, Gravedigger). Those encounters then field their own pair instead of stand-ins.

Each monster is one def and one look in this node's group files. It has stats in phase 2's band for its size, a signature ability (large) or trait (small), a card, a bestiary line and a figure.

## Context

- Source: `docs/design/18-difficulty.md` "Phase 2 pairs", "Sizes"; `docs/design/13-bestiary.md` "Monsters for the pairs" ("New monsters" rows and "Art for the pairs").
- `../../contracts/monster-def.md`: the def and look shapes, `fixedStats`, the kind ids, and your group files `defs/p2b.ts` and `looks/monsters/p2b.ts`.
- `../../contracts/encounter.md`: the encounter rows already name these ids. `pairOf` drops the stand-in once `isBuilt` is true, with no edit here.
- Stats: doc 18 "Stat bands", phase 2. A large monster sits in the large band and costs 8 threat. A small one sits in the small band. Its threat is 1 for a swarm kind, 3 for a soldier kind and 2 for the rest.
- The large rules are large-monsters': 1.5x size, and captain calls of 2 small every 12 s, up to 6. They apply to any def of size large. Do not build them per monster.
- Telegraphs: lines, circles and rings shown first use the warning system (`src/sim/warning.ts`), as the Bloat's burst and boss moves do. Ground that burns uses `src/sim/zone.ts`.
- How a monster is added end to end, before the registry: `nodes/be-deep-church/outcome.md`. With the registry, every one of those tables reads your def. Touch none of them.

## Monsters

- **Kiln Brute** (`kilnBrute`, large): Hurls a pot of slag at a 2 tile circle, shown first; the circle burns for 5 seconds (a ground zone, `src/sim/zone.ts`). Figure: Hollow soldier + a leather apron and a slag pot.
- **Ember Husk** (`emberHusk`, small): Its hits Burn. Figure: Husk, drawn charred, with embers.
- **Beacon Keeper** (`beaconKeeper`, large): Lights a beacon as it wakes; every 10 seconds while the beacon burns, the nearest unaware pack wakes and marches in. The beacon breaks as a horn post does (`src/game/alarms.ts` for the pattern). Figure: Hollow soldier + a torch on a pole.
- **Hollow Runner** (`hollowRunner`, small): Moves 50% faster than a soldier and goes for the bearer. Only attacks. Figure: Hollow soldier, no armor, a short spear.
- **Pyre Monk** (`pyreMonk`, large): Every 6 seconds it lights a body within 6 tiles; the body burns in a 2 tile circle for 5 seconds. Figure: Cantor + a hood and a torch.
- **Gravedigger** (`gravedigger`, small): Only attacks. Figure: Penitent + a shovel.

## Acceptance

- [ ] Each monster spawns through `spawnMonster` and sits in phase 2's band for its size. It has a card, a bestiary entry, a compendium slot and a figure (monster-def contract test).
- [ ] Each signature ability or trait does what its row says, warning first where the row says so. One test each in `test/sim/pairs-p2b.test.ts`.
- [ ] `pairOf` gives each of these encounters its own two monsters, no stand-in (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

3 large and 3 small monsters on existing systems, each in its own module. M.

## Notes for the worker

- Figures follow the minimalist rule: the base figure plus one large added shape, readable at 384x216.
- Numbers are first guesses. fit-story tunes them. Phase 2's band is the 3-phase band of doc 18 (`phases-core-3` rewrites `STAT_BANDS`). Do not ask the maintainer to approve a number.
- Add a changeset (`minor`).
