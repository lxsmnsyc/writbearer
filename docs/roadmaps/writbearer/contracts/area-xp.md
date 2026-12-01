---
name: area-xp
version: 2
status: frozen
audience: internal
approved:
defined_by: area-xp
---

# Contract: area-xp

## Purpose

Experience per area (doc 18, "Experience per area") as functions the game and the run sim both call, so the sim levels mercs exactly as the game does. Used by sim-fidelity and fit-story.

## Interface

```ts
// src/sim/progress.ts
export const XP_WEIGHT = { small: 1, large: 5, elite: 5, boss: 30, miniBoss: 10 }; // elite adds to large
export function xpWeight(unit: Unit): number; // 0 for a unit with no weight (made during the fight)
export function setXpWeight(unit: Unit, weight: number): void; // the xp spawn step sets it on placed units
export function areaWeight(units: Iterable<Unit>): number; // total weight of the area's placed monsters, waves and mobs counted at full size
export const LEVELS_PER_AREA = 2; // levels a cleared area gives each living merc
export function killShare(unit: Unit, total: number): number; // share of the area's levels, 0 to 1
export function gainShare(merc: Unit, share: number): number; // adds share x LEVELS_PER_AREA levels, bar by bar; returns levels gained
export function topUp(merc: Unit): number; // fills the merc to LEVELS_PER_AREA above where the area found it; returns levels gained (2, or less if kill shares gave some)
export function forgetArea(merc: Unit): void; // drops the area record of a merc that fell before the clear
export function xpToNext(level: number): number; // unchanged: the unit of the bar
```

## Behavior

- Kills give every living merc the full share, not a split. A merc fills its bar at the same rate at any level.
- Clearing a Fight, Elite or Labyrinth area (every objective) or a boss field of phase 1 or 2 tops every living merc up, before the offers. Events (Camps and Towns included), Waystations, the Guild House and the tomb give nothing. There is no Ambush area.
- A full clear and a bare clear give exactly `LEVELS_PER_AREA` (2) levels.
- `START_LEVEL` is 1. A run's levels are 1, 9 at the phase 1 boss, 11 after it, 19 at the phase 2 boss, 21 after it and 29 at the tomb.
- `killXp` and `KILL_XP` are gone.

## Stub

The sim may call `topUp` on clearing an area before area-xp lands, with today's `gainXp` as the body.

## Contract tests

`test/sim/area-xp.test.ts`: doc 18's example area (30 small, 3 large, one elite) weighs 50 and a small kill fills 2% of the area's 2 levels; full and bare clears each give 2 levels.

## Changes

- v1: initial.
- v2: `LEVELS_PER_AREA` = 2, `START_LEVEL` = 1, the Labyrinth in and the Ambush out, phase 3 boss fields out. Applied from `area-xp.change-request.md`.
