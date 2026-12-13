# Log: job-kits

- Reset to batch/writbearer. Weapons in `src/content/weapons/<job>.ts`, registry `src/content/weapons/index.ts` (`WEAPON_LINES`); `weaponOf` reads it, job defs hold the same objects as `weapon`. Reading `JOBS` from `sim/weapon.ts` would close an import cycle (sellsword upgrades import `weaponKindOf`).
- `starterGear` removed from `JobDef` and the 7 job modules; `run-sim.ts` v1 baseline kit now names the body armor per job (`V1_BODY`).
- Pool moved to `src/content/item-pool/{make,components,pairs,finished}.ts`; `items.ts` re-exports and spreads them into `ITEM_POOL`.
- Built items sum same-stat flat adds into one modifier (Executioner's Edge crit 10 is one source, not two of 5).
- `CONTROL_STATUSES` added to `src/sim/item.ts` (contract interface; nothing had it).
- recipes.test.ts shop groups now include Control.
- Typecheck, lint, item-pool/weapon-tiers/jobs/recipes/slots tests, run-sim.test.ts pass (S6, S7 still win).
- Gauge baseline v1 (180): 192 runs, 69.3% beaten, 1.78 lost, 100% >= 400 of beaten, mean gold 1282. Same as recipes-shop's row. Target: beaten >= 64.3%.
- Gauge 100 at 48 seeds: killed (exit 144). At 24 seeds: 71.9% beaten, 1.96 lost, 100% >= 400. Baseline at 24: 70.8%, 1.70. START_GOLD = 100.
- run-sim.test.ts passes at 100. Full suite in chunks passes.
