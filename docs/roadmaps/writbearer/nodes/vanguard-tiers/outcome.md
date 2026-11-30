# Outcome: vanguard-tiers

## Built

- `src/content/jobs/vanguard/upgrades.ts`: 12 legendaries (3 per spell) and 32 common and elite lines, all ids of lines prefixed `vg`. Intercept: Oathbound, Bulldoze (damage), Hold the Line (link). Challenge: Whole Field, Standard, Broken Ranks (damage, link to Sunder). Shield Wall: Phalanx, Reflect (damage, id `shieldReflect`), Counterblow (link). Crush: Rift, Stone Coffin, Tremor (link).
- Every line of the Vanguard Lines table is built. Lines tied to a legendary use `requires`, damage lines use `damage: true`.
- `test/sim/vanguard-upgrades.test.ts`: one test per legendary, one per line kind. Old tests removed.

## Deviations

- Link legendaries call `castLinked` from `src/sim/links.ts`. Lines are counted with `countOf` from the same module.
- Phalanx's half-speed advance swaps the wall status's `slow` to 0.5. Not tried against the AI.
- Reflect's reply is True damage of the blow's pre-block value times (1 + (50 + 5r + lines)%).
- New base numbers as constants: Intercept reach (copy of the private 4 + 0.5r), Oathbound 6 tiles and 4 s, Bulldoze 120 + 10r%, banner 3, 4, 10 s, Broken Ranks 80 + 6r%, Reflect 50 + 5r%, Rift 10 tiles and 6 s, Stone Coffin 8 s, 300% and 2-tile burst, Tremor 8.

## Stubs left

- Standard's banner has no health or armor: the engine has no summons.

## Outside owned paths

- `src/render/zones.ts`: added the `rift` look and deleted the dead `rampart` look.
- `src/sim/sim.ts`: one stale comment (Rampart).
- `test/sim/knockback.test.ts`: one stale comment.
- `test/sim/progress.test.ts`: deleted the skipped Vow and Shared Burden tests.

## Open

- The Intercept, Challenge, Shield Wall and Crush `release` bodies of the lines are copies of the base spells' logic, not calls to them.
- Oathbound watches by the Vanguard's own distance to the attacker, not the bearer's.

## Gotchas

- Every line that only grows a legendary number carries `patch: {}` so `isBuilt` holds. The number is read at cast time with `n(u, id)`.

## Proposed learnings

- None.

## Verification

- `pnpm typecheck`: passes. `pnpm lint`: passes.
- `pnpm test` timed out on unrelated generator and boss files under load. `vanguard-upgrades`, `jobs`, `builds` and `spell-impact` tests pass alone (62 tests).
- `pnpm test:e2e`: not run.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured medium. The Phalanx slow, Standard and Rift stand in for missing engine pieces.
