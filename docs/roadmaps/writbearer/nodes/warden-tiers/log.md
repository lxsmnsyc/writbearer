# Log: warden-tiers

- Reset to batch/writbearer, branch feat/warden-tiers. Nothing built before.
- Rewrote `src/content/jobs/warden/upgrades.ts`: 12 legendaries, 32 lines (5 common and 3 elite per spell).
- Lines wrap the spell's `release` or `wants` (the folded spell is the argument), or change `cooldown` or `cost`. Numbers hard-coded in `spells.ts` (not owned) are repeated as named constants.
- A value import of `sim/builds` from a job module is an import cycle (builds reads JOBS): lint `import/no-cycle`, and `JOBS` undefined in `test/sim/warden.test.ts`. So the module reads counts from `unit.upgrades` itself and has a local `castLinked` that emits `UnitSkillRelease` as builds' does. Wrote `contracts/builds.change-request.md`.
- Never Surprised is gone with the elites. `seesAmbushes`, `springAmbush`, `ambushersArrive` stay as no-ops, since `src/game/game/route.ts` and `src/game/objective.ts` import them.
- `test/content/jobs.test.ts`: the Warden is counted by its legendaries (12) and 44 upgrades in all.
- Tests in `test/sim/builds.test.ts` (all upgrades are elites) and `test/sim/spell-impact.test.ts` (Trap Field) fail because of the removed upgrades. Not mine to edit.
- Other failures in a full run were 5 s timeouts under load from parallel agents (spawn, concealment); they pass alone.
- Rebased on builds v4: imports `castLinked` and `countOf` from `src/sim/links.ts`, local copies and the change request removed, shared jobs test taken from the batch, Trap Field case removed from spell-impact.
