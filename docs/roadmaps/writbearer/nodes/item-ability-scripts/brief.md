---
id: item-ability-scripts
title: The 12 item ability scripts
status: done
priority: must
type: feature
milestone: hub-items
size: M
risk: low
verify: pnpm typecheck && pnpm vitest run test/content/item-abilities.test.ts
owns:
  - src/content/item-abilities/
  - test/content/item-abilities.test.ts
  - docs/roadmaps/writbearer/nodes/item-ability-scripts/
shared:
  - src/sim/statuses.ts
reserves: []
provides: []
depends_on:
  - on: items-design
    kind: contract
    via: items-v2
  - on: item-abilities
    kind: hard
    why: the scripts are values of its ItemAbility types and run on its proc, active and aura runners
  - on: hidden-stats
    kind: hard
    why: Lantern Light, War Cadence and Wellspring write its hpRegen, attackSpeed and manaCostCut stats, and Bash, Maim and Snare fill buildup through its CheckBuildup rules
added: 2026-12-13
spent: 200000
---

# The 12 item ability scripts

## Goal

Write the 12 abilities of `contracts/items-v2.md` "Abilities" as `ItemAbility` values, one per finished item, exported by id from `src/content/item-abilities/` (`ITEM_ABILITIES: Record<string, ItemAbility>`): 3 actives (Toll, Stand Fast, Snare), 9 passives (Echo, Cleave, Bash, Counter Spikes, Last Oath, Arc, Rewind, Maim, Hex Mark) and 3 auras (Lantern Light, War Cadence, Wellspring), plus the status `hexed`. job-kits attaches them to the finished items by id.

## Context

- Contract v7: Briar Plate's ability is Briar Return, damage reflection with the damage type of the hit received (physical or magical). Reflection is not a stat; hidden-stats removed `Derived.thorns`. A `fixed` hit still passes armor, resistance and block, so pick the returned hit's type on purpose.

- From hidden-stats: `SLOWED` in `src/sim/statuses.ts` has no `threshold`, so Maim (Binder's Chain) cannot fill a slow bar. Add one here.

- Source: `contracts/items-v2.md` "Abilities" table (trigger, chance, cooldown, effect) and "Effect code". Numbers are first guesses.
- The runners, types and the `UnitItemAbility` event come from item-abilities; read its outcome. Auras are data only (radius and modifiers); actives implement `use`; passives implement `fire`.
- Reuse: `TAUNTED`, `STUN`, `SLOWED`, `ROOTED` in `src/sim/statuses.ts` (Bash, Maim and Snare fill their buildup bars through `unit.buildUp`, so immunity and resistance still apply); `hit` and `heal` in `src/sim/unit/hit.ts`; `DamageFlags.Reflected` for Counter Spikes, and a proc's own extra hit (Cleave, Arc) must not trigger procs again.
- New statuses in `src/sim/statuses.ts` (append): `hexed` (takes 15% more damage from every source for 4 s) and a short damage-cut status for Stand Fast (25% less damage for 5 s).

## Acceptance

- [ ] Each of the 12 ids exists in `ITEM_ABILITIES` with its name, kind, trigger, chance, cooldown and radius as the contract table says (test over the table).
- [ ] Toll heals every ally within 4 tiles for 15% of max health; Stand Fast taunts foes within 3 tiles for 3 s and cuts the wearer's damage taken by 25% for 5 s; Snare fills 100% of `rooted` on the target and foes within 2.5 tiles (test each, using a merc given the ability directly).
- [ ] Cleave hits foes within 1.5 tiles of the target for 30% of the hit and never on a ranged attack; Counter Spikes deals 40 plus 50% of armor to foes within 2 tiles; Arc jumps to 2 other foes for 30% as magical damage; none of their extra hits sets off a proc (test).
- [ ] Bash (15%, ICD 2 s) fills `stun`; Maim (25%) fills half of `slowed`; Hex Mark applies `hexed` once per target per 4 s; Last Oath heals 25% once below 30% health and waits 60 s; Rewind resets the spell's cooldown at 15% with ICD 8 s; Echo heals the most hurt other ally within 4 tiles for 30% of the heal, ICD 4 s (test each, seeded rng).
- [ ] Lantern Light, War Cadence and Wellspring change `hpRegen` +3, `attackSpeed` +15 and `manaCostCut` 15 for allies in radius (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Many small scripts in one folder, one test file, one shared append (`statuses.ts`). Size: 5 files, about 600 lines (medium); coupling: 2 hard dependencies (medium); the runners fix the pattern, so uncertainty is low. M.

## Notes for the worker

- One file per kind: `actives.ts`, `procs.ts`, `auras.ts`, `index.ts`. Do not edit `src/content/items.ts`; job-kits owns that.
- `statuses.ts` is shared: append the two statuses at the end.
- Roll chances only through the runner (it uses `sim.rng`); the scripts do not roll.
- Changeset: minor.
