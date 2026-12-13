---
id: item-abilities
title: Item abilities: actives, passive procs and auras
status: done
priority: must
type: feature
milestone: hub-items
size: M
risk: medium
verify: pnpm typecheck && pnpm vitest run test/sim/item-abilities.test.ts
owns:
  - src/sim/ai/item-abilities.ts
  - src/sim/item-procs.ts
  - src/sim/auras.ts
  - src/ui/merc-panel.tsx
  - test/sim/item-abilities.test.ts
  - docs/roadmaps/writbearer/nodes/item-abilities/
shared:
  - src/sim/item.ts
  - src/sim/unit.ts
  - src/sim/sim.ts
  - src/sim/ai/think.ts
  - src/sim/events.ts
  - src/sim/events/skills.ts
reserves: []
provides: []
depends_on:
  - on: items-design
    kind: contract
    via: items-v2
  - on: item-slots
    kind: hard
    why: abilities and auras are read from the items in the 4 slots, and both edit src/sim/item.ts and src/sim/unit.ts
added: 2026-12-13
spent: 330000
---

# Item abilities: actives, passive procs and auras

## Goal

Build the three runners of `contracts/items-v2.md` "Abilities" and "Code it needs", with no real ability in them: the `ItemAbility` types, the active runner with its 3 AI rules and the Auto, Elites or Off toggle, the proc runner (chance, internal cooldown, once per name per merc, on the sim's seeded stream) and the aura sync. The 12 scripts are a later node (`item-ability-scripts`); tests here use small abilities written in the test file.

## Context

- Source: `contracts/items-v2.md` "Item abilities: actives", "Abilities", "Trigger / Hook today", "Stacking" (auras, named passives, actives).
- Today: potions are drunk by `drinkFromBelt` (`src/sim/ai/merc.ts`), called from `think` in `src/sim/ai/think.ts` for a living, non-bearer, non-disabled party unit; spell cooldowns tick in `Sim.tick` (`src/sim/sim.ts`); `Toggles.skills` in `src/sim/ai/orders.ts` is keyed by skill id with `SkillMode` (Auto, Elites, Off), so an ability id fits without a shape change; `obeyed` already turns Elites into Auto for an unruly merc; statuses with `modifiers` call `unit.recalc()` on start and end (`src/sim/unit/statuses.ts`).
- The slot storage and how to list a merc's items come from item-slots; read its outcome for the accessor and use it.

## Steps

- [ ] `item.ts`: add `AbilityRule`, `ProcTrigger`, `ItemAbility` as in the contract; `ItemDef.ability` is item-slots' or job-kits' field, so add only the types and a helper `abilitiesOf(unit): ItemAbility[]` that lists each id once per unit.
- [ ] `unit.ts` and `sim.ts`: `unit.itemCooldowns: Map<string, number>`, ticked beside `skillCooldowns` and reset where spell cooldowns reset; aura sync called from `Sim.tick` every 0.5 s.
- [ ] `ai/item-abilities.ts`: `useItemAbilities(unit)`, called in `think` beside `drinkFromBelt`; the checks of the contract (alive, party, not bearer, not disabled, mode not Off, cooldown 0, rule, Elites needs an aware elite or boss within 8 tiles); one active per merc per think; `alliesHurt`, `foesNear`, `targetPack` rule functions. Emits `UnitItemAbility` (append to `events.ts` and `events/skills.ts`).
- [ ] `item-procs.ts`: one listener per ability name per merc, set up and torn down as items enter and leave slots; hooks per trigger as the contract's "Hook today" table (`attackHit`, `attacked`, `spellHit`, `healCast`, `lowHealth`, `windup`, `controlApplied`); chance from `sim.rng`; internal cooldown in `itemCooldowns`; `melee` and `below` options.
- [ ] `auras.ts`: allies within `radius`, the wearer included, hold a short status per aura id that carries the aura's modifiers; refreshed every 0.5 s; the same aura counts once per ally, different auras add. One `StatusDef` per aura id, made at first use.
- [ ] `ui/merc-panel.tsx`: a row per active beside the spells, with the mode toggle and the cooldown; default Auto; no fire button.

## Acceptance

- [ ] An active fires only when its rule holds, its mode is not Off, its cooldown is 0, and at most one fires per merc per think (test, one case per rule).
- [ ] Elites mode waits for an aware elite or boss within 8 tiles; a merc that does not obey elites treats it as Auto (test).
- [ ] The cooldown ticks in `Sim.tick`, is shared by two items with the same ability id, and resets with spell cooldowns (test).
- [ ] A passive fires on its trigger with the set chance on the seeded stream: two sims with one seed log the same procs; internal cooldown blocks a second fire; two copies of one named ability give one listener (test).
- [ ] Leaving a slot removes the listener and the aura (test).
- [ ] An aura gives its modifiers to allies in radius including the wearer, drops them when an ally leaves radius within 0.5 s, and two wearers of the same aura give one copy (test).
- [ ] The merc panel shows each active with its mode and cooldown; changing the mode writes `toggles.skills[id]` (test of the row data, plus `pnpm typecheck`).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Size: about 10 files, 600 lines (medium). Coupling: one hard dependency, shared `sim.ts`, `unit.ts`, `item.ts` (medium). Uncertainty: new mechanic, but the events and the potion check exist (medium). Verifiability: tests. M, with the 12 scripts split out so it stays M.

## Notes for the worker

- Ships no real ability. Do not add anything to `src/content/items.ts`.
- `sim.ts` and `unit.ts` are shared with hidden-stats (regen and swing speed) and item-slots: append lines only. If hidden-stats landed, rebase onto it.
- `item.ts` is shared with item-slots, recipes-shop and card-percent: append types only.
- Replay safety: every roll uses `sim.rng`; no `Math.random`.
- Changeset: minor.
