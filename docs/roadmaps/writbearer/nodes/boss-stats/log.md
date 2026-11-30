# Log: boss-stats

- Boss templates live in `src/content/bosses/templates.ts` (new, mine), not in the faction modules, which monster-stats owns. `monsters/table.ts` points MONSTERS at them. The old entries in blight.ts, church.ts and old-king.ts are dead data.
- `BossDef.layer` became `phase` (0 to 2): the Abbess was `layer: 2` and the Saint `layer: 3`, wrong for scaling by own phase.
- `spawnBoss(sim, phase, x, z, id?, areaPhase?)`; stage-spawn passes `phaseOf(stage.index)`. Story phases give scale 1.
- Level until monster-stats lands: bosses and their summons spawn at `FIXED_LEVEL` = 1. Accuracy and evasion read 1 over the written value until then; the test allows that.
- Phase 1 bosses fall to 2 mercs at level 6 in the sim. Summons are level 1 now. Left for monster-stats and fit-final.
- Saint set to the low end of its band (7200 hp, 76 to 92, armor 70): 8200 and 80 to 100 beat a level-22 party of 3 almost every time.
