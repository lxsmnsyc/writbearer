# Outcome: item-abilities

## Built

- `src/sim/item.ts` (appended): `AbilityRule`, `ProcTrigger`, `ItemAbility` (active, passive, aura), `ItemBase.ability?` (the field a finished item sets; item-slots left `ItemDef` unbuilt, so the field sits on `ItemBase` today), `abilitiesOf(unit)` (working items, each id once).
- `src/sim/unit.ts`: `itemCooldowns: Map<string, number>`. `src/sim/sim.ts`: ticks it beside `skillCooldowns`; calls `syncItemAbilities(sim, dt)` at the top of `Sim.tick`.
- `src/sim/ai/item-abilities.ts`: `useItemAbilities(sim, unit)` (called from `think` after `drinkFromBelt`), `ruleHolds`, `eliteNear`, `resetItemCooldowns(unit)`, `activeRows(unit, toggles)` (panel data).
- `src/sim/item-procs.ts`: `syncItemProcs(unit)`, `procListeners(unit)`.
- `src/sim/auras.ts`: `syncAuras(sim)`, `syncItemAbilities(sim, dt)` (every 0.5 s: procs, then auras), `auraStatus(aura)`.
- Event `SimEvents.UnitItemAbility` (`{ source, ability, target }`, `EventPriority`) in `events.ts` and `events/skills.ts`.
- `src/ui/merc-panel.tsx`: an "Item abilities" section: name, cooldown, Auto/Elites/Off, description. Writes `toggles.skills[id]`.
- `test/sim/item-abilities.test.ts` (29 tests), `.changeset/item-abilities.md` (minor).

## Runner API for item-ability-scripts

An item sets `base.ability`. Fixtures in the test file show each kind (`active`, `passive`, `makeAura`).

```ts
// active: instant, cooldown shared per id
{ kind: 'active', id: 'toll', name, describe, cooldown: 30, radius: 4, rule: 'alliesHurt',
  use: (unit, sim) => { /* effect */ } }
// passive: chance 0..1 (1 rolls nothing), cooldown = ICD seconds
{ kind: 'passive', id: 'bash', name, describe, trigger: 'attackHit', chance: 0.15, cooldown: 2,
  fire: (unit, event, sim) => { /* event is the one that set it off; narrow by trigger */ } }
// aura: data only
{ kind: 'aura', id: 'lantern', name, describe, radius: 4, modifiers: [{ stat: 'hpRegen', add: 3 }] }
```

Event per trigger: `attackHit`, `attacked`, `spellHit`, `lowHealth` get `UnitDamageEvent`; `healCast` `UnitHealEvent`; `windup` `UnitSkillWindupEvent`; `controlApplied` `StatusEvent` (`status.unit` is the foe).

## AI rules

Fires when alive, Party, not bearer, not disabled, mode not Off, `itemCooldowns` 0, rule holds, and for Elites an aware elite or boss within 8 tiles (an unruly merc's Elites is Auto through `obeyed`). One active per think, first in slot order. Cooldown is set before `use`. Rules as the contract: alliesHurt (2 below 60% or 1 below 35%, wearer counted, same side, within radius), foesNear (3 aware foes or 1 aware elite in radius), targetPack (target within 6 tiles, elite or boss, or 2 other foes within radius of it).

## Passives

- One listener per ability id per unit, added or removed by `syncItemProcs`. A listener also checks the wearer still holds the id, so a stale one never fires.
- Order: ICD check, then chance (`sim.rng.chance`, no roll at chance 1), then ICD set, then `fire`, then `UnitItemAbility`.
- ICD lives in `itemCooldowns[id]`. `controlApplied` keeps its ICD per target (Hex Mark), by sim time.
- A passive does not re-enter itself while it fires (Echo's heal does not trigger Echo).
- `attackHit`: basic attack, value above 0, not `Reflected`, not `DoT`; `melee` needs `Range.Melee`. `attacked`: any hostile hit that is not `Reflected` or `DoT`, spells included (Briar Return reflects magical too). `spellHit`: `Skill` flag. `lowHealth`: the hit carries health from at or above `below * maxHp` to under it. `healCast`: a heal the wearer sends while `unit.cast` is set (lifesteal never counts).
- `Reflected` hits never trigger anything.

## Auras

One status `aura:<id>` per aura, made at first use, modifiers from the aura. Held 1 s, refreshed every 0.5 s; every sync removes `aura:*` statuses a unit no longer earns, so one leaves within 0.5 s. Allies are the same side, wearer included.

## Toggle

`toggles.skills[abilityId]` with `SkillMode`, default Auto. No `SAVE_VERSION` change, no new field.

## Deviations

- `Unit.itemCooldowns` is a field (contract and brief say so) though `src/sim/unit/CLAUDE.md` prefers a WeakMap.
- `gear.ts` (outside owned paths) calls the syncs.
- `ItemBase.ability` instead of `ItemDef.ability` (no `ItemDef` yet).
- The `attacked` comment in the contract says basic attack; built as any hostile hit, as Briar Return needs.
- The merc-panel rows read the cooldown when the sheet opens (the sim is paused while it is open).

## Gotchas

- `equip` and `unequip` (`src/sim/unit/gear.ts`) call `syncItemProcs` and `syncAuras` at once; a direct `equipment.set` still waits up to 0.5 s.
- No bulk spell-cooldown reset exists today, only per-spell ones. `resetItemCooldowns` is ready for a node that adds one.
- Active cooldowns are `cooldown * (1 - cooldownCut / 100)`.
- `CONTROL` ids are a local list in `item-procs.ts`; swap for `CONTROL_STATUSES` when it lands in `item.ts`.
