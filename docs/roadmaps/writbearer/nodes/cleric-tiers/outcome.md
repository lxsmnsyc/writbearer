# Outcome: cleric-tiers

## Built

- `src/content/jobs/cleric/upgrades.ts`: 12 legendaries (3 per spell) and every line of the Cleric Lines table, ids prefixed `cl`. Ward: Host Ward, Reflecting Ward (damage), Mending Ward (link to Heal). Heal: Resurrection, Martyr, Wrath (damage). Sacred Ground: Hallowed Field (damage), Sanctuary, Bulwark of Faith (link to Ward). Smite: Exorcism, Judgement, Holy Ground (link to Sacred Ground).
- Lines tied to a legendary use `requires`; damage lines use `damage: true`. Shares and thresholds cap at 100%; cooldown and mana lines multiply by (1 - share)^count.
- `test/sim/cleric-upgrades.test.ts`: one test per legendary, one per line kind, one per spell with all 3 legendaries in two pick orders.

## Deviations

- Wrath is kept as built: a strike for the healed amount with the bane lines of Smite, not a `castLinked`. It strikes directly for the healed amount with Smite's bane multiplier. It does not call `castLinked` on Smite, because its damage is the healed amount.
- Resurrection keeps Heal's cost and cooldown. A raise costs 20 extra mana and waits 20 s (module constants), since a spell cannot change cost per target.
- Review fixes: Reflecting Ward bursts for at most the pool that broke and resets its count when the Ward rises. Soak counts are kept per Cleric and holder. Hallowed Field burns only aware enemies. Exorcism spares bosses and named mini-bosses. Martyr works once per area. Holy Ground's zone has its own kind `holyGround`, so it does not block the AI's Sacred Ground cast.
- Hallowed Field is a zone of radius 60 centered on the target.
- Smite numbers (110 + 10r, bane 1.5) are copies of private constants in `src/content/cleric.ts`.
- Removed the old upgrades Cleanse, Wall of Faith, Twin Ward, Renew, Veil, Consecrate, Pilgrim's Rest, Turn Undead, Purge, Holy Light and the exported `PURGED`.
- Outside owned paths: `test/sim/control.test.ts` (deleted the Cleanse case), `test/sim/item-bonuses.test.ts` (`renew` replaced by `clMartyr`).

## Stubs left

- None. Revive, zones, ward and `castLinked` exist in the engine.

## Gotchas

- A legendary must call the inner `release`. Exorcism wears the target to 1 health so inner legendaries (Holy Ground) see the kill.
- Reflecting Ward and Mending Ward each keep their own soak count, so neither consumes the other's break.
- Ward break is read at Block (before) and Post (after) priority of `UnitDamage`.

## Proposed learnings

- A wrapping legendary calls the inner release | pick order folds legendaries | src/content/jobs/ | yes, test all 3 in two pick orders

## Verification

- `pnpm typecheck` and `pnpm lint`: pass.
- Cleric, jobs, builds, spell-impact, control and item-bonuses tests: pass.
- `pnpm test`: all pass; concealment timed out once under load and passed alone.
- `pnpm test:e2e`: not run.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured medium. Resurrection, Wrath and Hallowed Field are first guesses.
