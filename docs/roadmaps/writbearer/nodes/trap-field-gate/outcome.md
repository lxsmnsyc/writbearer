# Outcome: trap-field-gate

## Done

- `src/gen/stage/hazards.ts`: `layTrapField` returns at once unless `holdsTrapField(stage.encounter)` is true. The 8 stone encounters are a set there. An area with no encounter holds no field.
- Trap damage: `src/game/rocks.ts` already reads `rulesFor(ratingOf(sim)).trapShare` for the plate's rock. Nothing changed there. Pits deal no damage. A test checks a plate takes 40% at rating 1 and 100% at rating 7.
- `test/gen/trap-field.test.ts` (new): over 24 seeds, the 8 stone encounters hold a field in 25% to 60% of fights, every other encounter in none, plus the plate damage test.
- Stage snapshot updated, changeset added (`patch`).

## Deviations

- The gate is a set of ids in `hazards.ts`, not a flag. The encounter look's `ground` does not separate the 8 (Siege Lines and the Necropolis also stand on rock or flagstone), and a `stone` flag would edit `src/gen/encounters/types.ts` and four phase files, which this node does not own. A new encounter rolls no field until it is listed in the set.
- `test/game/rocks-pits.test.ts` (not in the brief's paths) now gives its two plans `encounter: 'throneHalls'`, since its plans had none and so no longer roll a field.

## Seeds

- The field rolls on its own fork of the stage stream and draws nothing from `rng`, so skipping it moves no draw of any other field or later stage.
- Stages that change are only those that held a field and are not in a stone encounter, plus every stage with no encounter (tests, old saves). Their plates, pits and rubble props disappear. In the snapshot, 3 tests changed hashes: plain fields and arenas, every objective, and mini-bosses with mutators (`boneQuartermaster/escort/1/9`, `drownedCantor/ritual/4242/18`).
