---
id: hidden-stats
title: New item stats and hidden stats
status: done
priority: must
type: feature
milestone: hub-items
size: M
risk: medium
verify: pnpm typecheck && pnpm vitest run test/sim/hidden-stats.test.ts test/sim/damage.test.ts
owns:
  - src/sim/stats.ts
  - src/sim/mechanics/damage.ts
  - src/sim/mechanics/heal.ts
  - src/sim/mechanics/skill.ts
  - src/sim/mechanics/item-stats.ts
  - src/sim/unit/casting.ts
  - test/sim/hidden-stats.test.ts
  - docs/roadmaps/writbearer/nodes/hidden-stats/
shared:
  - src/sim/sim.ts
  - src/sim/mechanics/index.ts
  - test/sim/damage.test.ts
reserves: []
provides: []
depends_on:
  - on: items-design
    kind: contract
    via: items-v2
added: 2026-12-13
spent: 300000
---

# New item stats and hidden stats

## Goal

Add the stats `contracts/items-v2.md` "Hidden stats" marks as new, and make them work in the sim. `Derived` gains `attackSpeed`, `hpRegen`, `hpRegenAmp`, `lifesteal`, `critDamage`, `cooldownCut`, `manaCostCut` and `thorns`, all base 0. `Modifier` gains `heal`, `buildupOnHit`, `buildupDealt`, `buildupTaken` and `statusTime`, and `amplify` accepts `Category.Kind`. Every source combines by the contract's "Stacking" table. Items and cards then only write modifiers; they need no code of their own.

## Context

- Source: `contracts/items-v2.md` "Hidden stats", "Stacking", the `Derived` and `Modifier` blocks of "Interface". No item exists yet, so tests write `Modifier`s onto a spawned merc (`spawnMerc` in `src/content/roster.ts`, the `modifiers` field of `UnitSpec`).
- Today: `deriveStats` in `src/sim/stats.ts` sums `{ stat, add, percent }` per `DerivedStat` and floors the result; `startAttack` in `src/sim/unit/casting.ts` sets `cooldown = kit.interval`; `advanceSwing` in `src/sim/sim.ts` lands the blow at `kit.hitAt`; `Sim.tick` regenerates only mana; the amplify step in `src/sim/mechanics/damage.ts` has no `Category.Kind` row; `UnitHeal` has `HealPriority.Amplify` and no listener but the Uniques' (`src/content/uniques.ts`); `skillCost` fires `CheckSkillCost`; the Hollowed card (`src/content/cards.ts`) is today's `CheckBuildup` factor.
- Not in this node: the item ids, recipes and abilities (job-kits, item-ability-scripts), the cards' new values (card-percent).

## Steps

- [ ] `stats.ts`: add the 8 `Derived` fields and list them in `DERIVED_STATS`; keep the new ones unfloored where they are fractions (`hpRegen`, `attackSpeed` stay numbers, `lifesteal` and the cuts too). Add the 5 `Modifier` members and fold them into new `StatResult` maps (`healDealt`, `healTaken` as numbers; `buildupOnHit`, `buildupDealt`, `statusTime` keyed by status id; `buildupTaken` as a product).
- [ ] Combine by the Stacking table inside `deriveStats`: `attackSpeed` capped at 100; `manaCostCut` and `cooldownCut` as `1 - (1 - a)(1 - b)` over their sources, `manaCostCut` capped at 50; `critDamage` highest source only; `crit` sources (not the base `1 + dex * 0.3`) combine as independent chances; the rest add.
- [ ] `damage.ts`: add the `[Category.Kind, event.kind]` row to the amplify step; the Critical step multiplies by `CRITICAL_MULTIPLIER + critDamage / 100`.
- [ ] `casting.ts` and `sim.ts`: `startAttack` sets `cooldown = interval / (1 + attackSpeed / 100)` and `advanceSwing` advances the swing by `dt * (1 + attackSpeed / 100)`, so `hitAt` and recovery keep step. `Sim.tick` adds `hpRegen * (1 + hpRegenAmp / 100) * rate * dt` in the mana loop, with the same out-of-fight `rate`; no `UnitHeal` event.
- [ ] `skill.ts` and `casting.ts`: the cooldown set at windup is `skill.cooldown * (1 - cooldownCut / 100)`; `skillCost` applies `manaCostCut` after `CheckSkillCost`.
- [ ] `heal.ts`: a listener at `HealPriority.Amplify` multiplies a heal by `1 + (dealt of the source + taken of the target) / 100` as the contract says "additive each; the two multiply": `(1 + dealt / 100) * (1 + taken / 100)`. Lifesteal and thorns heals and hits go through the same path.
- [ ] New `mechanics/item-stats.ts`, registered in `mechanics/index.ts`: lifesteal (after a `BasicAttack` hit from the wearer that is not `Reflected`, a `UnitHeal` on the wearer for that share of the damage); thorns (when a melee basic attack damages the wearer, the attacker takes that share as physical damage with `DamageFlags.Reflected`; reflected hits never reflect); `buildupOnHit` (a `BasicAttack` hit adds `share` of the target's threshold for that status); `buildupDealt` and `buildupTaken` and `statusTime` on `CheckBuildup` and `CheckStatusDuration`.

## Acceptance

- [ ] Each of the 8 new `Derived` stats is raised by `{ stat, add }` and is 0 without a modifier (test).
- [ ] Attack speed +100% halves the swing interval and the blow still lands at the same share of the swing; +150% is capped at +100% (test).
- [ ] Health regeneration heals per second, faster out of a fight, scaled by `hpRegenAmp`, and fires no `UnitHeal` (test).
- [ ] Lifesteal heals the wearer for its share of a basic attack, applies heals received, and never fires on a `Reflected` hit (test).
- [ ] Thorns returns its share of a melee basic attack as a `Reflected` physical hit, and that hit does not reflect (test).
- [ ] Crit damage: two sources give the higher one; a crit deals `1.4 + critDamage / 100` times. Two crit sources roll as `1 - (1 - a)(1 - b)` (test).
- [ ] Cooldown reduction 5% and 20% give a cooldown of 0.76 times; no cap. Mana cost reduction 30% and 40% give 58% capped at 50% (test).
- [ ] An `amplify` on `Category.Kind` raises magical damage only; two sources add (test).
- [ ] `heal` dealt and taken both apply to one heal and multiply; `buildupDealt` adds, `buildupTaken` multiplies, `statusTime` adds seconds; `buildupOnHit` adds its share of the threshold per basic attack hit (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Size: 9 files, under 800 lines (medium). Blast radius: `Derived`, `Modifier` and the damage steps are core types (high), but the change only adds fields and rows, and `damage.test.ts` covers the steps. Uncertainty: low, the events and priorities exist. M.

## Notes for the worker

- Never reorder `Derived` or `Modifier`; append. Other nodes in later milestones read `Derived` too.
- `sim.ts` is shared with item-abilities (the `itemCooldowns` tick and aura sync): append your lines to the tick loop and to `advanceSwing`, do not restructure. If item-abilities landed first, rebase onto it.
- `damage.test.ts` is shared with item-slots-era edits: add tests, do not rewrite existing ones.
- Block stays on the Vanguard weapon; no `Derived` stat for it is added here.
- Write the stats as plain `Derived` numbers, as the contract says; no new `Modifier` member for the 6 hidden stats.
- Changeset: minor.
