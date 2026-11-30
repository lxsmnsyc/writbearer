# Log: ranger-tiers

- Rewrote src/content/jobs/ranger/upgrades.ts: 12 legendaries, 5+5+4+5 common and 3+3+2+3 elite lines. Each spell has one release that reads counts, so lines and legendaries stack.
- castLinked and countOf come from src/sim/links.ts (builds v4), no cycle.
- Deleted 3 old-upgrade tests in test/sim/flyers.test.ts (Pin Down, Eagle Eye).
