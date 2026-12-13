---
id: regions
title: Regions: contracts for phases 1 and 2, and their keys
status: todo
priority: later
type: feature
outline: true
size: L
depends_on:
  - on: guild-hub
    kind: hard
    why: regions are picked at the first fork room the hub adds
added: 2026-12-12
---

# Regions: contracts for phases 1 and 2, and their keys

## Goal

Phases 1 and 2 are Guild contracts to regions; the first fork room offers 2 regions; each region sets its encounter pool, boss pool, ground and look; each boss gives a key. The regions themselves, the keys, and whether a region serves either phase are open (`docs/design/17-phases.md#regions`). Parked by the maintainer on 2026-12-13: phases 1 and 2 are not tied to the capital by place, so no region pick is needed now. Keys stay a plain count (built). When regions come, a region can serve either phase and the signposts show its rolled boss (`docs/design/17-phases.md#regions`).
