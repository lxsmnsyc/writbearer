---
id: be-minibosses
title: The nine missing mini-bosses
status: todo
priority: should
type: feature
outline: true
milestone: bestiary
size: XL
depends_on:
  - on: bp-ground
    kind: hard
    why: the Drowned Cantor's flood moves onto the rising-water helper that node adds
  - on: bp-link
    kind: hard
    why: the Whispering Choir and Shield-Oath use link groups from that node
  - on: pairs-p1a
    kind: hard
    why: mini-bosses built on the Drowned Wailer and Chain Warden
  - on: pairs-p1b
    kind: hard
    why: mini-bosses built on the Carrion Moth
  - on: pairs-p2a
    kind: hard
    why: mini-bosses built on the Rift Vulture
  - on: be-deep-church
    kind: hard
    why: the Tithe-Collector, Flayed Penitent and Ossuary Warden are built on the Tithe-Taker, Flagellant and Ossuary Priest
  - on: be-deep-dread
    kind: hard
    why: the Whispering Choir and Skulker Prince are built on the Whisperer (dreadAura) and the Skulker
  - on: be-deep-guard
    kind: hard
    why: the Gilded Champion is a Gilded Effigy, and the Last Herald calls Revenant Knights
  - on: affixes-to-effects
    kind: hard
    why: removes the fixed mini-boss modifiers; the new mini-bosses are written with skills, and Teleport and Mana Burn come as skills here, not as modifiers
---

# The nine missing mini-bosses

## Goal

The Bloated Reeve, Moth-Queen, Hooked Gaoler, Tithe-Collector, Flayed Penitent, Ossuary Warden, Whispering Choir, Skulker Prince and Gilded Champion; compendium entries and cards for all sixteen; each met at most once a run; the Bone Quartermaster's ground lines and the Drowned Cantor's flood. A mini-boss carries no modifier. It keeps its own skills, and where doc 13 gave it a fixed modifier it has a skill instead (`affixes-to-effects`).

## Context

- Source: `docs/design/13-bestiary.md#mini-bosses`
- Items: `../../COVERAGE.md`, entries with target `be-minibosses`.

## Orchestrator changes (2026-11-30)

- Mini-bosses never appear in Elite areas, and appear only in their base monster's encounter (doc 18, large-monsters node).
- A mini-boss's stats are its base monster's band stats plus its bonus (monster-stats). No monster levels.

## Orchestrator changes (2026-12-01)

- No fixed modifier: each mini-boss has a skill in its place. Area effects act on it like on any monster (doc 18 "Mini-bosses").
- Phase 3 mini-bosses stand in the encounters of the pool of 16. The Gilded Champion stands in the Throne Halls, which open in column 3.
