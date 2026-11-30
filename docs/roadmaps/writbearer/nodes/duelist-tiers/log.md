# Log: duelist-tiers

- Branch renamed to `feat/duelist-tiers`, reset to `batch/writbearer`.
- Built 12 legendaries and 28 lines in `src/content/jobs/duelist/upgrades.ts`. All ids carry a `dl` prefix (orchestrator, ids must be unique across jobs).
- Range and bind lines are read in `spells.ts` through `countOf`, so the spell code and its AI `wants` agree.
- Damage lines share one wrapper per spell that sums every damage line, so two lines add.
