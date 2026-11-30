# Log: cleric-tiers

- Reset branch to batch/writbearer, renamed to feat/cleric-tiers.
- Rewrote src/content/jobs/cleric/upgrades.ts: 12 legendaries, every line of the table, ids prefixed cl.
- Lines wrap the release of the spell as folded; legendaries wrap last and always call the inner release (orchestrator lesson). Exorcism wears the target to 1 health and lets the inner release kill it.
- Rewrote test/sim/cleric-upgrades.test.ts. Per spell, a test with all 3 legendaries in two pick orders.
- Removed the Cleanse test in control.test.ts; item-bonuses.test.ts uses clMartyr.
