---
name: hub-run
version: 2
status: frozen
audience: public
approved: 2026-12-12
defined_by: hub-run-design
---

# Contract: hub-run

## Purpose

The shape of a run around the Guild House: the pick screen, fork rooms, the boss reward room and the hub. Used by pick-screen, fork-room-stage, fork-room-rewards, boss-reward-room, guild-hub and regions. Restates `docs/design/05-mercenaries.md#the-pick-screen` and `docs/design/17-phases.md` (Guild House, Fork rooms, Boss reward room), settled by the maintainer on 2026-12-11.

## Design

- **Pick screen.** A screen before the run, as DotA 2's hero pick. It shows the 6 recruits (job, traits, figure). The player picks 4 and confirms; confirm needs a fighter (any job but the Cleric). The 2 left are gone. No recruit stands in the Guild House.
- **Guild House.** The run's hub, as Aghanim's Labyrinth starts every act in one room. 3 roads, one per phase. Phase 1's opens at the start, phase 2's after phase 1's boss, phase 3's after phase 2's boss with both keys. A finished phase's road closes. On each return: vault, consumables stall, item merchant, and a full rest (health and mana). No hiring, no level.
- **First fork room.** Each phase's road leads to a fork room with no rewards. Its 2 roads: the 2 regions in phases 1 and 2 (until regions exist: the areas of column 1), the 2 areas of column 1 in phase 3.
- **Fork rooms.** Every Fight, Elite and Labyrinth area has 1 exit, to a fork room: the same small safe room, the phase's ground, no monsters, no level, no healing. It holds the area's rewards (each living merc's upgrade offer, the chest by road reward, a Labyrinth's bonus gold; the Lives choice) and 2 roads with signposts, or 1 before a single-area column. A rolled Event stands here. Phase 3's last fork room holds the Camp and the stair down. The area behind collapses once the bearer is in.
- **Boss reward room.** The boss field of phases 1 and 2 has 1 exit, to a fork room with no roads: each living merc's Covenant offer and the region's key. In place of roads, the Guild's portal (as Diablo 2's town portal): using it shows a short resolution screen, then the party stands in the Guild House. Phase 3 has none; the tomb ends the run.
- **Follows:** Aghanim's Labyrinth (one starting room per act, room reward then two doors), Diablo 2 (town portal, return to town), DotA 2 (hero pick).
- **Left out:** the regions and what the keys are. The Major Arcana and the Event redesign are drafted in `docs/design/19-omens-and-events.md`, not settled; the draft puts the Arcana draw in the Guild House before each phase, and a later node adds it to the hub.

## Interface

- `GameState.regionKeys: number` (0 to 2), saved as `keys`. (`GameState.keys` is the set of pressed keys.)
- A fork room is a stage kind; it is not a `MapNode`. The map graph and its stream draws do not change.
- Rewards are queued on entering the fork room, not on clearing the area.

## Changes

- v1: initial.
- v2: the key counter is `GameState.regionKeys` (boss-reward-room), since `keys` holds pressed keys. Design unchanged.
