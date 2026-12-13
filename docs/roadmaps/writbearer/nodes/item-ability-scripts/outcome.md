# Outcome: item-ability-scripts

## Built

The 15 abilities of `contracts/items-v2.md` v7 (the brief said 12; Briar Return, Echo's table row and the contract's 15 items are built), as `ItemAbility` values.

- `src/content/item-abilities/index.ts`: `ITEM_ABILITIES: Record<string, ItemAbility>` and each ability as a named export.
- `actives.ts`, `procs.ts`, `auras.ts`, `near.ts` (helpers: `alliesWithin`, `foesAround`, `fillBar`).
- `test/content/item-abilities.test.ts` (15 tests, each ability on a fixture item).
- `.changeset/item-ability-scripts.md` (minor).

## Ids and how job-kits attaches them

Set `base.ability = ITEM_ABILITIES[id]` (or the named export) on the finished item. Same id counts once per merc.

| Item | id |
|---|---|
| Hymnal | `echo` |
| Pilgrim's Lantern | `lanternLight` |
| Sanctuary Bell | `toll` |
| Reaver's Fang | `cleave` |
| Executioner's Edge | `bash` |
| War Horn | `warCadence` |
| Briar Plate | `briarReturn` |
| Oath Ring | `lastOath` |
| Bastion Shield | `standFast` (export `STAND_FAST_ABILITY`) |
| Sorcerer's Crown | `arc` |
| Hourglass | `rewind` |
| Mana Font | `wellspring` |
| Binder's Chain | `maim` |
| Hexing Lens | `hexMark` |
| Binding Bolas | `snare` |

## Statuses (src/sim/statuses.ts)

- `HEXED` (`hexed`): 4 s, takes 15% more damage from every source, true damage included. Appended.
- `STAND_FAST` (`standFast`): 5 s, 25% less damage from every source, buff. Appended.
- `SLOWED` and `ROOTED` gained `threshold: threshold('vit')`, so Maim and Snare can fill their bars. `ROOTED` was also bar-less; Snare needs it. Statuses given directly still work.
- Both new statuses scale at `DamagePriority.Reduce` with integer percent math (115, 75) to avoid 114.999 floors.

## Choices

- Briar Return: same `kind`, element and range as the hit received, `fixed` 25% of damage taken, flags `Reflected | Pierce | Sure | Flank`. Pierce skips armor and resistance and Flank skips block, so the share arrives whole except for flat soft defense. Reflected sets off nothing.
- Cleave and Arc extra hits carry `AoE | Pierce | Sure`, never `BasicAttack` or `Skill`, so they trigger no proc and no lifesteal.
- Arc picks the 2 nearest other foes to the target within 4 tiles. Bash, Maim, Snare fill share of `def.threshold(target)` through `buildUp` (immunity and resistance apply).
- Enemy picking goes through `hostiles` (content rule).

## Deviations

- Brief said 12 scripts and "Counter Spikes"; built the contract's 15 and Briar Return. `ROOTED` threshold added beyond the brief's SLOWED.
- Extra file `near.ts`.

## Gotchas

- Maim's `slowed` lasts 1.2 s (existing def); a first guess to tune.
- Rewind resets after the windup sets the cooldown (runner fires at `EventPriority.Post`).
- Echo heals only another ally; an ally at full health is skipped.
