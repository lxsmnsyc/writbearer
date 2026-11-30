# Log: vanguard-tiers

- Reset to batch/writbearer, branch feat/vanguard-tiers.
- Replaced the 12 old elites with 12 legendaries and 44 lines in `upgrades.ts`.
- Lint found an import cycle with builds.ts. Used local `linkCast` and `n`; wrote `contracts/builds.change-request.md`.
- `test/content/jobs.test.ts` Vanguard counts use legendaries only. `test/sim/builds.test.ts` old-elites test skips tiered upgrades.
- `test/sim/concealment.test.ts` timed out once under load, passes alone; not touched.
- Rebased on the batch: imports from `src/sim/links.ts`, dropped local shim, change request and edits to the shared tests.
