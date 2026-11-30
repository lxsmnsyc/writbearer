# Log: trap-damage

- Nothing existed: no `test/game/hazards.test.ts`, shares were 0.12 and 0.22.
- Set `SPIKES.share` and `VENT.share` to 0.4. Other traps (arrows, blade, floor) unchanged.
- Added `test/game/hazards.test.ts`: both kinds, first hit leaves the bearer standing, second puts it at 0.
- `test/gen/objective.test.ts` asserted 0.12 for spikes: updated to 0.4.
- Doc 14 trap table gives 40% for spike grate and fire vent.
