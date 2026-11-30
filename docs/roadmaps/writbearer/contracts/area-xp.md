---
name: area-xp
version: 1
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
export function killShare(unit: Unit, total: number): number; // share of a level, 0 to 1
export function gainShare(merc: Unit, share: number): number; // adds share x xpToNext(level); returns levels gained
export function topUp(merc: Unit): number; // fills the merc to its next level; returns levels gained (1, or 0 if already there)
export function xpToNext(level: number): number; // unchanged: the unit of the bar
```

## Behavior

- Kills give every living merc the full share, not a split. A merc fills its bar at the same rate at any level.
- Clearing a Fight, Elite or Ambush area (every objective, the Labyrinth's included) or a boss field of phases 1 to 3 tops every living merc up, before the offers. Camps, Events, Towns, Waystations, the Guild House and the tomb give nothing.
- A full clear and a bare clear give exactly one level.
- `killXp` and `KILL_XP` are gone.

## Stub

The sim may call `topUp` on clearing an area before area-xp lands, with today's `gainXp` as the body.

## Contract tests

`test/sim/area-xp.test.ts`: doc 18's example area (30 small, 3 large, one elite) weighs 50 and a small kill fills 2% of a level; full and bare clears each give one level.

## Changes

- v1: initial.
