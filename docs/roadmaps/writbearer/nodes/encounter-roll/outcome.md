# Outcome: encounter-roll

## Built

- `src/gen/encounters/`: `types.ts` (`EncounterId`, `EncounterDef`, `EncounterLook`, `Layout`, `PendingKind`, `PairMonster`), `phase1.ts` to `phase4.ts` (8 encounters each), `index.ts` (`ENCOUNTERS`, `encounterById`, `pairOf`, `BOSS_LOOK`).
- `src/gen/map-rolls/`: `index.ts` (`MapRollContext`, `MapRoll`, `MAP_ROLLS`), `encounters.ts` (`rollEncounters`, default export), no-op `rating-elite.ts` and `effects.ts`.
- `MapNode.encounter` and `effects`; `AreaPlan.encounter`, `effects` and `rating`; `Stage.encounter` and `effects`; `GameState.rating = 1`. `rollMap` runs `MAP_ROLLS` on the map stream's RNG after `generateLayerMap`; `buildStage` copies the three into the plan; `generateStage` copies encounter and effects onto the stage. `seenAs` clears them for an Ambush.
- `test/support/run-sim.ts` rolls the map rolls and passes `encounter` and `effects` to its plans.
- `test/gen/encounter-roll.test.ts`: 11 tests, 220 seeds per phase.
- Phase order, which decides seeds (do not reorder; append only):
  - Phase 1: burnedVillage, blightedWood, drownedFen, pilgrimRoad, rim, carrionField, titheBarn, millWeir.
  - Phase 2: cliffTerraces, chasmBridges, siegeLines, necropolis, blightSeam, emberKilns, signalTowers, plaguePits.
  - Phase 3: floodedCellars, cloister, sunkenStreets, barracks, hollowedWarrens, cistern, scriptorium, hollowedMarket.
  - Phase 4: palacePlazas, throneHalls, cathedral, darkGardens, royalCrypts, royalKennels, armory, reliquary.

### Stand-ins until the pairs nodes land

A monster not in `MONSTERS` fields its stand-in. Built monsters stand for themselves.

| Encounter | Large | Stands in | Small | Stands in |
|---|---|---|---|---|
| burnedVillage | gibbetKeeper | hollowShieldbearer | husk | built |
| blightedWood | rotwood | bloat | mite | built |
| drownedFen | drownedWailer | drownedBell | bloat | built |
| pilgrimRoad | cantor | built | penitentSlinger | built |
| rim | chainWarden | hollowShieldbearer | hollowSoldier | built |
| carrionField | graveGorger | bloat | carrionMoth | mite |
| titheBarn | titheBailiff | flagellant | titheTaker | built |
| millWeir | drownedMiller | drownedBell | weirLeech | husk |
| cliffTerraces | hollowShieldbearer | built | hollowArcher | built |
| chasmBridges | riftVulture | bloat | crawler | built |
| siegeLines | siegeCaptain | revenantKnight | hollowPikeman | hollowSoldier |
| necropolis | ossuaryPriest | built | boneThrall | penitent |
| blightSeam | blightMound | bloat | seamGrub | mite |
| emberKilns | kilnBrute | gildedEffigy | emberHusk | husk |
| signalTowers | beaconKeeper | hollowShieldbearer | hollowRunner | hollowSoldier |
| plaguePits | pyreMonk | confessor | gravedigger | penitent |
| floodedCellars | drownedBell | built | bilgeRat | husk |
| cloister | flagellant | built | penitent | built |
| sunkenStreets | confessor | built | chainAcolyte | penitent |
| barracks | hollowHalberdier | hollowShieldbearer | hollowCrossbowman | hollowArcher |
| hollowedWarrens | whisperer | built | hollowed | built |
| cistern | drownedDiver | drownedBell | cisternEel | husk |
| scriptorium | inquisitor | flagellant | scribe | penitent |
| hollowedMarket | hollowedButcher | skulker | hollowedUrchin | hollowed |
| palacePlazas | hollowedNoble | whisperer | hollowedCourtier | hollowed |
| throneHalls | gildedEffigy | built | royalGuardsman | hollowSoldier |
| cathedral | censerBearer | ossuaryPriest | sealZealot | penitent |
| darkGardens | skulker | built | crownMoth | mite |
| royalCrypts | revenantKnight | built | cryptShade | hollowSoldier |
| royalKennels | kennelBeast | skulker | hollowedHound | hollowed |
| armory | royalArmorer | revenantKnight | hollowSquire | hollowSoldier |
| reliquary | reliquaryBearer | flagellant | chorister | penitentSlinger |

Faction notes: the Blight has no built large monster besides the Brood Mother (a boss), so the Bloat leads for it. The drowned have only the Drowned Bell, so the Husk (the drowned townsfolk) is the small stand-in. Husk is filed under the Old King's guard in the code.

## Deviations

- Rework (maintainer, 2026-12-01): an area's objective follows its encounter. The roll picks the encounter first from the phase's encounters open at the column (an Ambush room takes only those listing Ambush; a Silence room any), by steps 2 to 5, then fits the objective (step 6). A room keeps its objective when the encounter lists it. Otherwise it takes one of the encounter's objectives that `objectivesFor(ctx.phase)` allows, rolls its challenge again from `CHALLENGES`, and swaps the mutators the new objective disallows for allowed ones, keeping the count where the pool has enough. Silence rooms and the run's opening Hunt keep theirs.
- Repeat rate: 22.9% of walks over the map of phases 1 to 3 (220 seeds each) meet an encounter twice. It was 40% when the pool was filtered by objective. A repeat happens only when step 5 runs: an Ambush room's pool minus its ancestors is empty, or a pool of open encounters is. A room of columns 1 to 4 that is not an Ambush never repeats.
- `rollEncounters` takes a fourth optional `pools` argument, for the 9th-encounter test. Step 6 draws differ with each encounter's list, so the test checks that the grown pool still fits every room and cuts repeats, not the stream's state.
- `graph.ts` exports `ALARMABLE`, the only edit to it besides the new fields.
- Endless: the roll applies `repeatOf(ctx.phase)` itself for the pool and for `objectivesFor`, so a raw phase index of 4 or more also works. `rollMap` passes `biome(g)`, which is already repeated. A test covers phase index 5.
- Ambush fallback: if no encounter lists Ambush at a column, the pool falls back to every open encounter. A data test shows every phase has an Ambush encounter open at every column an Ambush can lie in (columns 4 to 7), so the fallback stays unreachable.
- `pairOf` returns `PairMonster` (built or `PendingKind`), not `MonsterKind`, until monster-registry's `PairKind` replaces `PendingKind`.
- The map rolls and phase files use default exports (lint rule `prefer-default-export`).

## Stubs left

- `map-rolls/rating-elite.ts` (rating-gen) and `map-rolls/effects.ts` (area-effects) are no-ops.
- Looks and layouts are data only (encounter-looks applies them); packs ignore the pair (pair-packs).
- `pairOf` tests built monsters with `kind in MONSTERS`; monster-registry's `isBuilt` replaces it.

## Gotchas

- Do not insert or reorder encounters: the order decides seeds.
- Encounter names are not shown on the map or signpost.
- The roll may change a room's objective, challenge and mutators, so code that reads the map reads them after `MAP_ROLLS`. A hidden Ambush keeps its encounter on the node; `seenAs` clears it on the copy the map and signposts show.
- Contract `encounter.md` frozen at v1 as written. `status` left for the orchestrator.

## Proposed learnings

- Add map rolls to the end of `MAP_ROLLS`, never before | an earlier roll moves every later draw | src/gen/map-rolls | no

## Verification

- `pnpm typecheck`: clean. `rtk proxy pnpm lint`: no errors and no warnings.
- `pnpm vitest run test/gen --testTimeout 60000`: 108 passed. Full `pnpm vitest run --testTimeout 60000`: 109 files, 1122 passed, 1 skipped.
- `test/gen/encounter-roll.test.ts`: 15 tests over 220 seeds per phase.

## Size

- Estimated M, actual M.
- Risk estimated medium, measured low.
