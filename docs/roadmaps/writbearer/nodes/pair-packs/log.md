# Log: pair-packs

- `factionPool(stage)` returns the encounter's swarm (twice) and large pack when `stage.encounter` is set, so waves, mobs and dealt elites already draw from the pair. The legacy table stays for areas with no encounter.
- `field.ts` now puts `encounter` and `effects` on the stage when it is made, since packs read them while the area forms.
- `bosses.ts` (not owned) needed a small edit: a dealt elite pack in an encounter area is a large pack led by its large monster. Without it a swarm's first monster became an elite.
- `areaBudget(index, ...)` keeps taking the area index and reads `columnOf(index)`, so `waves.ts` and `test/support/run-sim.ts` callers did not change.
- `test/sim/run-sim.test.ts` threatScale case moved to index 6 (column 7), since index 8 is now column 1.
- `test/game/flow.test.ts` seed 2 (horde, index 10) failed after the draws shifted: the trap field's pits cut off two spawn spots, because `layTrapField` did not check them. `field.ts` now passes the spots in `places`, and `dropCutOffSpots` drops spots the final nav cannot reach (ritual seed 2 had an altar seal one). Seeds 1 to 8 pass.
