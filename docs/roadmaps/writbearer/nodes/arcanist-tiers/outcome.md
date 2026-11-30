# Outcome: arcanist-tiers

## Built

- `src/content/jobs/arcanist/upgrades.ts`: 12 legendaries and 32 common and elite lines, all ids prefixed `ar`. The old 12 elites are removed, with the exports `RIMED` and `SHARD_SLOW`.
- Frost Nova: Glacier, Frost Armor, Shard Ring (link to Frost Shard). Fireball: Meteor, Barrage, Thermal Shock (link to Frost Nova). Frost Shard: Shatter, Permafrost, Twin Bolts (link to Firebolt). Firebolt: Contagion, Font, Ember and Rime (link to Frost Nova).
- Every line of the Arcanist Lines table. Lines tied to a legendary use `requires`: Long Winter, Ready Armor, Big Rock, Cold Splinters. All four spells deal damage, so no legendary has `damage: true`.
- `test/sim/arcanist-upgrades.test.ts`: one test per legendary, one per spell holding all 3, and tests per line kind (damage, buildup, radius, cooldown and mana, requires).

## Deviations

- Link legendaries use `castLinked` and `countOf` from `src/sim/links.ts`.
- Nova, Fireball, Shard and Firebolt lines read their totals in one core `release` per spell. Barrage, Thermal Shock, Twin Bolts and Meteor live inside those cores, not as wrappers, so pick order cannot drop one.
- Base numbers added as constants: Glacier 8 s and 50% slow, Frost Armor 8 s, Shard Ring 8 tiles, Meteor 5 tiles, 300%, 4 s and 15 Burn a second, Barrage sight 12 tiles and 4 extra packs, Thermal 3x, Shatter 6 shards at 50% damage with 33 Chill (the Nova's), Contagion 2 tiles and 10 Burn a second, Font 2 mana.
- Shatter records Freeze just before the shard's damage lands, so a Frozen non-boss the shard kills outright still bursts. Its shard line also gives Frost Shard a `wants` for a Frozen non-boss in reach, because Freeze counts as Frost and Elemental Sense would pick Firebolt.
- Meteor has its own `wants` and `elite`: foes only over its radius, and no cast while an ally is in the blast and effective Discipline is under 60.
- Thermal Shock ends the Freeze when the Fireball hits, not when it would run out.
- Ember and Rime fires only on kills whose last hit was a Firebolt.
- A new Glacier zone replaces the Arcanist's earlier one, so the glacier follows the latest Nova.
- `test/content/jobs.test.ts`, `test/sim/builds.test.ts` and `test/sim/spell-impact.test.ts` are untouched.

## Stubs left

- Frost Nova has no centre in `spells.ts` (not owned). Frost Armor, Thermal Shock and Ember and Rime fire the Nova by moving the Arcanist to the spot for the one release, then back (`standingAt`).
- Meteor's burning ground reuses the `volcano` zone look. Glacier reuses `rimefield`, which has no look and draws the default dot.
- Shatter's 6 shards go to the nearest foes in turn within 6 tiles; with fewer foes, some get more than one.

## Gotchas

- Legendaries fold in pick order. A wrapper around `spell.release` is dropped by a later legendary that replaces `release`. Put behavior that must survive in the core.
- A Frost or Fire hit adds its own element buildup, so test buildup lines against a run without the line.

## Proposed learnings

- Read a spell's totals in one core release, not one wrapper per upgrade | fold order drops a wrapper | src/content/jobs/ | no

## Verification

- `pnpm typecheck` and `pnpm lint`: pass.
- `pnpm vitest run` on arcanist-upgrades, jobs, builds, spell-impact and arcanist: 81 passed.
- `pnpm test`: 970 to 971 passed; 2 to 3 timeouts in unrelated files (concealment, boss, spawn) that pass alone.
- `pnpm test:e2e`: not run.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured medium. The position stand-in for the Nova centre and AI play with Meteor and Barrage are untested.
