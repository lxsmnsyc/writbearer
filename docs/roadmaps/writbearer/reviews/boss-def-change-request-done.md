---
contract: boss-def
from_version: 2
requested_by: four-phases refinement (planner, 2026-11-30)
affects: [phases-core, boss-stats, bb-reeve-siege, bb-bishop-usurper, bb-bridge-lantern, bb-choir-regent, bp-ground]
---

# Change request: boss-def v3

Docs 17 and 18 change two parts of `BossDef` (`src/content/bosses/types.ts`).

## 1. Pools by phase (phases-core)

- `layer: 0 | 1 | 2 | 3` becomes `phase: 0 | 1 | 2`, the pool of 4 it rolls from (doc 17 "Bosses"). Phase 4 has no boss.
- `POOLS` becomes three pools of 4: phase 1 Brood Mother, Drowned Reeve, Lantern-Eater, Abbess; phase 2 `Gatekeeper`, Siege Crew, Bridge-Warden, Ossuary Bishop; phase 3 Drowned Choir, Hollowed Saint, Usurper, Faceless Regent. Endless rolls from all 12. phases-core records the id order in its outcome, since it decides old seeds' rolls.
- `resolveBoss` falls back to the first built boss of the pool: the Brood Mother, the `Gatekeeper`, the Hollowed Saint.

## 2. Fixed stats (boss-stats)

- `spawn(sim, level, x, z)` becomes `spawn(sim, x, z, scale?)`: no level. `scale` is the endless multiplier, 1 in a story run.
- A boss's template holds finished stats inside its phase's boss band (doc 18 "Bosses"), built with `fixedStats` (monster-def contract). Its own summons take written stats too.
- The bb-* nodes write each new boss this way.

## Accept when

phases-core and boss-stats both land. Bump boss-def to v3 then, and add a line to each open bb-* brief.
