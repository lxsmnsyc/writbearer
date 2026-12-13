# Outcome: hidden-stats

## Built

The 7 new `Derived` stats, the 5 new `Modifier` members, `amplify` on `Category.Kind`, and the sim behavior of each. Contract: `contracts/items-v2.md` v6.

- `src/sim/stats.ts`: `Derived` gains `attackSpeed`, `hpRegen`, `hpRegenAmp`, `lifesteal`, `critDamage`, `cooldownCut`, `manaCostCut` (appended, base 0, unfloored). `Modifier` gains `heal`, `buildupOnHit`, `buildupDealt`, `buildupTaken`, `statusTime`. `StatResult` gains `healDealt`, `healTaken` (numbers) and the maps `buildupOnHit`, `buildupDealt`, `buildupTaken`, `statusTime` (by status id). Exports `ATTACK_SPEED_CAP` (100) and `MANA_COST_CUT_CAP` (50).
- `src/sim/mechanics/damage.ts`: `[Category.Kind, event.kind]` row in the amplify step; the Critical step uses `CRITICAL_MULTIPLIER + critDamage / 100`.
- `src/sim/unit/casting.ts`: `startAttack` sets `cooldown = interval / (1 + attackSpeed / 100)`; `skillCost` applies `manaCostCut` after `CheckSkillCost`.
- `src/sim/sim.ts`: `advanceSwing` advances by `dt * (1 + attackSpeed / 100)`; the mana loop of `Sim.tick` adds health regeneration at the same `rate`, with no `UnitHeal`.
- `src/sim/mechanics/skill.ts`: the cooldown set at windup is `skill.cooldown * (1 - cooldownCut / 100)`.
- `src/sim/mechanics/heal.ts`: `HealPriority.Amplify` listener, `(1 + dealt / 100) * (1 + taken / 100)`.
- `src/sim/mechanics/item-stats.ts` (new, registered in `mechanics/index.ts`): lifesteal, `buildupOnHit` at `DamagePriority.Post`; `buildupDealt` at `ValuePriority.Additive` and `buildupTaken` at `ValuePriority.Multiplicative` on `CheckBuildup`; `statusTime` at `ValuePriority.Additive` on `CheckStatusDuration`.
- `test/sim/hidden-stats.test.ts`: 26 tests, one or more per acceptance line.
- `.changeset/hidden-stats.md`: minor.

## Stacking as coded

| Stat | Code |
|---|---|
| attackSpeed | sum of adds, then `min(100, ...)` |
| hpRegen, hpRegenAmp, lifesteal | sum of adds (percent field also works) |
| critDamage | highest `add` of any one modifier, 0 floor |
| crit | base `1 + dex * 0.3` plus `1 - prod(1 - a/100)` over the modifiers' adds, then the percent factor |
| cooldownCut | `1 - prod(1 - a/100)` over modifiers, no cap |
| manaCostCut | same, then `min(50, ...)` |
| amplify Kind | adds within the category, as every other amplify |
| healDealt, healTaken | each sums; the heal multiplies the two |
| buildupDealt | sums per status, applied as `1 + percent / 100` |
| buildupTaken | product of factors per status |
| statusTime | sums seconds per status |
| buildupOnHit | sums shares per status |

One modifier counts as one source. A source that holds two `crit` adds is two sources; item-slots should pass one modifier per item and card.

## Hooks left

- item-ability-scripts: `Stand Fast`'s damage cut can use `reduce`; `Hex Mark` can use `amplify` on a status, not on the stats here. Abilities that fill a bar (Bash, Maim, Snare) call `target.buildUp(def, source, share * threshold)`; `item-stats.ts` has the `statusById` lookup (private) if they need ids to defs. `slowed` has no `threshold` today, so a `slowed` bar fill (Maim, Binder's Chain) needs a threshold on `SLOWED` first.
- card-percent: `{ buildupOnHit: 'poison', share: 0.15 }` is the Crawler card; `{ buildupTaken: ['dread'], factor: 0.5 }` is the Hollowed card, replacing the `CheckBuildup` listener in `src/content/cards.ts`. This node did not touch the card code.
- `src/content/uniques.ts` has its own `HealPriority.Amplify` listener (removed by item-slots); until then a Unique's heal bonus and `healDealt` would both apply.

## Deviations

None outside owned and shared paths. `damage.test.ts` was not edited; the amplify test sits in `hidden-stats.test.ts`.

## Gotchas

- `hp` can now hold a fraction (regeneration); the merc panel already rounds up for display.
- `Derived.crit` for several `crit` modifiers is now an independent combination, not a sum. No existing test depended on it.
- A crit multiplier of `1.4 + 0.4` is `1.7999999999999998`, so a hit of 100 floors to 179, not 180. The test allows it.
- Thorns is not built here (maintainer, 2026-12-13): damage reflection is an item ability for item-ability-scripts, with its damage type set per item (physical, magical, or the type received, as DotA 2). `Derived.thorns`, its code and tests were removed. Kept: `DamageFlags.Reflected` and the skip of `Reflected` hits in `item-stats.ts`, so lifesteal and buildup-on-hit never fire from a reflected hit.
- Finding for the reflection ability: a hit with `fixed` still passes armor, resistance, soft defense and block (only `DamageKind.True` or the `Pierce` flag skips hard defense, and block reads physical hits without `Flank`). The ability must pick its kind and flags on purpose. A test showed `True` returns the share whole.
- Lifesteal reads the damage dealt (after defense), not the roll.
