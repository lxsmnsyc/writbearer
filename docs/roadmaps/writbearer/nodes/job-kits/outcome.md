# Outcome: job-kits

## Built

- Weapons: `src/content/weapons/<job>.ts` (7 files, default export `<JOB>_WEAPON`), numbers and names from items-v2 v7 "Job weapons". `JobDef.weapon: JobWeapon` in `src/content/jobs/types.ts`, set in each of the 7 job modules. `src/content/weapons/index.ts` exports `WEAPON_LINES` (the same objects by kind). `src/sim/weapon.ts` reads `WEAPON_LINES`. `weaponOf`, `nextWeaponCost`, `hasWeapon`, `weaponKindOf`, `hasShield`, `tierDamage` and `tierModifiers` keep their signatures. `JOB_WEAPONS` is gone.
- `starterGear` is gone from `JobDef`, the 7 job modules and `test/content/jobs.test.ts`.
- Pool: `src/content/item-pool/` holds `make.ts` (builders `component`, `pair`, `finished`, plus `statsOf` and `hiddenOf`), `components.ts` (12, `COMPONENTS`), `pairs.ts` (13, `PAIRS`), `finished.ts` (15, `FINISHED`). Each finished item sets `ability` to the export of `src/content/item-abilities` that `ITEM_ABILITIES[id]` holds.
- `src/content/items.ts`: `export *` of the 3 pool modules and `ITEM_POOL = [...COMPONENTS, ...PAIRS, ...FINISHED]`. `BASE_BY_ID` includes all 40. Old `BASES` untouched.
- `CONTROL_STATUSES` in `src/sim/item.ts` (the 7 ids of the contract).
- `START_GOLD` = 100 in `src/game/game/state.ts`.
- Tests: `test/content/item-pool.test.ts` (table of all 40 items against the contract, recipes, sums, roles, prices, abilities, worn stats per role), `test/sim/weapon-tiers.test.ts`.
- Changeset: `.changeset/full-item-pool-and-weapon-lines.md` (minor).

## START_GOLD gauge

`node docs/roadmaps/writbearer/nodes/recipes-shop/gauge/gauge.mjs "$PWD" <seeds> <candidate>`, one candidate per call, foreground.

| Candidate | Seeds | Runs | Phase 1 beaten | Mercs lost (mean) | Gold >= 400 at visit 2 (of beaten) | Gold >= 400 (of all) | Mean gold at visit 2 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| baseline v1 (180) | 48 | 192 | 69.3% | 1.78 | 100.0% | 69.3% | 1282 |
| 100 | 48 | killed (exit 144 after more than 180 s) | | | | | |
| 100 | 24 | 96 | 71.9% | 1.96 | 100.0% | 71.9% | 1286 |
| baseline v1 (180) | 24 | 96 | 70.8% | 1.70 | 100.0% | 70.8% | 1295 |

- Chosen: `START_GOLD = 100`. It is the smallest candidate. Its beat share (71.9%) is within 5 points of the baseline on the same 24 seeds (70.8%), and 100% of beaten runs hold 400 at visit 2.
- The 48-seed run of candidate 100 was killed, so the decision rests on 24 seeds (S1 to S24, 96 runs). Candidates 200 to 600 were not run: the target takes the smallest passing one.
- The gold share is read over beaten runs, as recipes-shop did. Over all runs no candidate can reach 75% unless its beat share does, and the baseline itself has 69.3%.

## Run sim

- `run-sim.test.ts` passes unchanged with S6 and S7 pinned, both before and after `START_GOLD` moved to 100. No rescan was needed.
- `startKit: 'v1'` now reads `V1_BODY` in `test/support/run-sim.ts` (Vanguard and Warden hauberk, Cleric vestments, the rest jerkin), the body armor the old `starterGear` listed.

## What old-item-cleanup removes

- The old gear in `BASES` (`src/content/items.ts`) and the `ItemBase` fields only it uses (`weapon`, `damage`, `matk`, `armor`, `block`, `requirements`, `jobs`), and the old `ItemType` members.
- `src/content/uniques.ts`, `src/content/sets.ts` and their users.
- `startKit: 'v1'`, `V1_BODY` and `wearV1Kit` in `test/support/run-sim.ts`, and the baseline row of the gauge. They need the hauberk, jerkin and vestments bases.
- The local `CONTROL` list in `src/sim/item-procs.ts` can switch to `CONTROL_STATUSES`.

## Deviations

- `sim/weapon.ts` reads `WEAPON_LINES` from `src/content/weapons/index.ts`, not `JOBS[job].weapon`. Importing `content/jobs` from the sim closes an import cycle (`jobs/sellsword/upgrades.ts` imports `weaponKindOf`), which `import/no-cycle` refuses. The job defs hold the same objects. A test checks `weaponOf(kind, level)` is `JOBS[kind].weapon.tiers[level - 1]`.
- `JobWeapon` keeps the `kind` field item-slots added (the figure needs it).
- Vanguard tiers 2 and 3 have no name in the contract. They stay "Sword and Tower Shield II" and "III".
- A built item sums the flat adds of one stat from its parts into one modifier. Executioner's Edge has one `crit` 10, not two `crit` 5. hidden-stats combines crit sources as independent chances, and the contract's table says +10 crit.
- Edited outside owned paths: `src/sim/item.ts` (`CONTROL_STATUSES`), `src/game/game/state.ts` (`START_GOLD`), `test/support/run-sim.ts` (`V1_BODY`), `test/game/recipes.test.ts` (shop groups now include Control).
- The brief places pairs and finished items in `item-pool/`. The components moved there too, so `items.ts` holds one spread line.

## Stubs left

- None from this node. recipes-shop's `STUB` marks in `items.ts` are gone.

## Gotchas

- `hiddenOf(base)` reads a `WeakMap` filled by the builders. A built item made elsewhere has none.
- `items.ts` re-exports every pool item, so `import { HYMNAL } from 'src/content/items'` still works.
- The job modules' comment over `template.weapon` now says the job weapon replaces the bare weapon.

## Verification

- `pnpm typecheck`: pass.
- `pnpm exec oxlint src test e2e`: pass.
- `pnpm vitest run test/content/item-pool.test.ts test/sim/weapon-tiers.test.ts test/content/jobs.test.ts`: pass.
- Full suite in chunks: `test/game test/sim` 122 files, 1363 passed, 1 skipped. `test/gen` 19 files, 159 passed. `test/content test/core test/render test/support` 9 files, 73 passed.
- `grep -rn "JOB_WEAPONS\|starterGear" src test`: nothing.
- e2e not run (no browser).

## Size

- Estimated L, actual M. Most of it was tables; the pool shape from recipes-shop needed only one change (summing stats).
- Risk estimated medium, measured low. The run sim's pinned seeds still win; the gauge decision rests on 24 seeds.
