---
id: job-kits
title: Weapon tiers and the item pool as content
status: done
priority: must
type: feature
outline: false
milestone: hub-items
size: L
risk: medium
verify: pnpm vitest run test/content/item-pool.test.ts test/sim/weapon-tiers.test.ts test/content/jobs.test.ts
owns:
  - src/content/item-pool/**
  - src/content/weapons/**
  - src/sim/weapon.ts
  - src/content/jobs/types.ts
  - src/content/jobs/*/index.ts
  - test/content/item-pool.test.ts
  - test/sim/weapon-tiers.test.ts
  - test/content/jobs.test.ts
  - docs/roadmaps/writbearer/nodes/job-kits/
shared:
  - src/content/items.ts
reserves: []
provides: []
depends_on:
  - on: items-design
    kind: contract
    via: items-v2
  - on: recipes-shop
    kind: hard
    why: both edit src/content/items.ts and src/sim/item.ts; recipes-shop adds the 12 components, the tier, recipe and roles fields and priceOf, and this node writes the pairs and finished items on that shape
  - on: hidden-stats
    kind: hard
    why: the pairs and finished items are written with its Derived stats and modifiers
  - on: item-abilities
    kind: hard
    why: `base.ability` takes its `ItemAbility` type
  - on: item-ability-scripts
    kind: hard
    why: each finished item holds one of its 15 abilities by id from `ITEM_ABILITIES`
added: 2026-12-12
spent: 400000
---

# Weapon tiers and the item pool as content

## Goal

Build the item content of `contracts/items-v2.md` v7: each job's weapon line of 3 tiers as data in its own module, and the pool open to every job (12 components, 13 pairs, 15 finished items) with exact recipes, stats, hidden stats and the abilities attached. Nothing in the pool is dropped or rolled; the shop (recipes-shop) sells it.

## Context

- Source: `../../contracts/items-v2.md` tables "Job weapons", "Tier 1: components", "Tier 2: pairs", "Tier 3: finished items", "Abilities". Copy numbers from there, not from memory.
- Read the outcomes of item-slots (the weapon stub), hidden-stats (stat names and stacking as coded), item-abilities (`ItemBase.ability`) and item-ability-scripts (ability ids table), and recipes-shop (the item shape it lands: tier, recipe, roles, price, the 12 components). recipes-shop left `START_GOLD` at 180 with a TODO: set it here by the contract's "Gauging start gold", once the full pool and abilities exist, with `docs/roadmaps/writbearer/nodes/recipes-shop/gauge/gauge.mjs` (baseline row in recipes-shop's outcome). Run it in the foreground, one candidate at a time if a long run gets killed.
- Today: `src/sim/weapon.ts` holds `JOB_WEAPONS`, a stub with the contract's numbers (marked STUB, Vanguard tier names invented). `sim/builds.ts` already imports `content/jobs`, so the sim may read a job's weapon from its def. Each job def still lists `starterGear`.
- Control-status modifiers use the 7 ids of the contract's `CONTROL_STATUSES`. `slowed` and `rooted` gained thresholds in item-ability-scripts.

## Steps

- [ ] Weapons: add `weapon: JobWeapon` to the job def type and one `src/content/weapons/<job>.ts` per job (7), numbers and names from the table. Vanguard tiers keep block 35/40/45 with amount 60, armor 20/25/30. The Sellsword is two-handed with no block. Keep `weaponOf`, `nextWeaponCost`, `hasWeapon`, `weaponKindOf`, `hasShield`, `tierDamage` and `tierModifiers` with the same signatures, reading `JOBS[job].weapon`; delete the `JOB_WEAPONS` stub.
- [ ] Remove `starterGear` from the job def type and the 7 job modules (nothing reads it since item-slots), and the loop over it in `test/content/jobs.test.ts`.
- [ ] Components: if recipes-shop already added the 12, check each against the contract table and fix; otherwise add them.
- [ ] Pairs: `src/content/item-pool/pairs.ts`, 13 items, recipe `{ parts, fee: 100 }`, roles from the role table, the two part stats plus the light hidden stat as modifiers.
- [ ] Finished items: `src/content/item-pool/finished.ts`, 15 items, recipe `{ parts, fee: 200 }`, 3 per role, stats equal the sum of the two parts' stats, the strong hidden stat in place of the pair's light one (Mana Font has none), `base.ability = ITEM_ABILITIES[id]` with the ids from item-ability-scripts' outcome.
- [ ] Register all 40 items in `items.ts` with one spread line and add them to `BASE_BY_ID`; do not remove the old gear bases (old-item-cleanup does).
- [ ] Tests (below).

## Acceptance

- [ ] Every item has the id, name, tier, sockets (3, 2, 1), recipe, roles and modifiers of the contract: a table-driven test lists all 40 and compares (test).
- [ ] Every recipe's parts exist in the pool; a pair's modifiers equal its parts' stats plus one hidden modifier; a finished item's stats equal the sum of its parts' stats; every tier-2 and tier-3 item has `roles`; each role has at least 3 finished items (test).
- [ ] Prices follow: components 100, pairs 300, finished 600 through `priceOf` (test).
- [ ] Every finished item has exactly one ability and it is the one of the contract's Abilities table (kind and id) (test).
- [ ] Reaver's Fang's wearer swings faster and Briar Plate's wearer holds its armor and health: `deriveStats` over a built item shows the summed stats (test, one pair and one finished item per role).
- [ ] `weaponOf(job, 1..3)` returns the contract's damage, matk, armor and block for all 7 jobs; `nextWeaponCost` is 200, 400, null; the Sellsword has no block and `hands: 2`; only the Vanguard has `armor` and `block` (test).
- [ ] `JOB_WEAPONS` and `starterGear` are gone: `grep -rn "JOB_WEAPONS\|starterGear" src test` prints nothing.
- [ ] `run-sim.test.ts` and `slots.test.ts` still pass unchanged.
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm vitest run test/content test/sim/weapon-tiers.test.ts test/sim/slots.test.ts test/sim/run-sim.test.ts`

## Sizing

L. Coupling high (4 hard deps, shares `items.ts` and `item.ts` with recipes-shop). Size medium to high: about 12 new files (7 weapon, 3 pool, 2 tests) and 7 edited job modules, mostly tables. Uncertainty low, verifiability low (table-driven tests), context load medium (the contract's tables, 5 outcomes).

## Notes for the worker

- Never change numbers to taste; the contract is frozen. A wrong number is a change request.
- Write one named export per group, not one giant array literal in `items.ts`.
- Do not touch `uniques.ts`, `sets.ts`, `loot.ts`, `save.ts`, `compendium.ts`: old-item-cleanup owns the removals.
- Changeset: minor.
