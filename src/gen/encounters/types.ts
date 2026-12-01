// The shapes of an encounter: doc 17's name, pair, look, layout and objectives.
import type { MonsterKind } from '../../content/roster';
import type { Objective } from '../graph';
import type { Ground } from '../layers';
import type { PropKind } from '../stage/props';

/**
 * The monsters of doc 18 not built yet. monster-registry's `PairKind`
 * replaces this union when it lands.
 */
export type PendingKind =
  | 'gibbetKeeper'
  | 'rotwood'
  | 'drownedWailer'
  | 'chainWarden'
  | 'graveGorger'
  | 'carrionMoth'
  | 'titheBailiff'
  | 'drownedMiller'
  | 'weirLeech'
  | 'riftVulture'
  | 'siegeCaptain'
  | 'hollowPikeman'
  | 'boneThrall'
  | 'blightMound'
  | 'seamGrub'
  | 'kilnBrute'
  | 'emberHusk'
  | 'beaconKeeper'
  | 'hollowRunner'
  | 'pyreMonk'
  | 'gravedigger'
  | 'bilgeRat'
  | 'chainAcolyte'
  | 'hollowHalberdier'
  | 'hollowCrossbowman'
  | 'drownedDiver'
  | 'cisternEel'
  | 'inquisitor'
  | 'scribe'
  | 'hollowedButcher'
  | 'hollowedUrchin'
  | 'hollowedNoble'
  | 'hollowedCourtier'
  | 'royalGuardsman'
  | 'censerBearer'
  | 'sealZealot'
  | 'cryptShade'
  | 'kennelBeast'
  | 'hollowedHound'
  | 'royalArmorer'
  | 'hollowSquire'
  | 'reliquaryBearer'
  | 'chorister'
  | 'crownMoth';

/** A monster of a pair: built, or not yet. */
export type PairMonster = MonsterKind | PendingKind;

/** The 32 encounters, in the order of the pools. */
export type EncounterId =
  // Phase 1
  | 'burnedVillage'
  | 'blightedWood'
  | 'drownedFen'
  | 'pilgrimRoad'
  | 'carrionField'
  | 'titheBarn'
  | 'millWeir'
  | 'rim'
  // Phase 2
  | 'cliffTerraces'
  | 'chasmBridges'
  | 'necropolis'
  | 'emberKilns'
  | 'siegeLines'
  | 'signalTowers'
  | 'plaguePits'
  | 'blightSeam'
  // Phase 3
  | 'floodedCellars'
  | 'cloister'
  | 'sunkenStreets'
  | 'cistern'
  | 'scriptorium'
  | 'barracks'
  | 'hollowedMarket'
  | 'royalKennels'
  | 'hollowedWarrens'
  | 'palacePlazas'
  | 'throneHalls'
  | 'darkGardens'
  | 'armory'
  | 'cathedral'
  | 'reliquary'
  | 'royalCrypts';

export type Layout = 'grove' | 'cavern' | 'bridges' | 'halls' | 'ruins';

export interface EncounterLook {
  ground: Ground;
  layout: Layout;
  // "Grove, dense", "Grove, sparse", "Ruins, open"
  density?: 'dense' | 'sparse' | 'open';
  // Patch counts as [least, most]; absent means the phase's ground row
  patches?: { water?: [number, number]; embers?: [number, number]; blossoms?: [number, number] };
  // Scenery, existing kinds; "as rubble" reads as 'rubble'
  props: readonly PropKind[];
}

export interface EncounterDef {
  id: EncounterId;
  name: string;
  phase: 0 | 1 | 2;
  // The first fight column (1 to 4) it may roll in, as doc 17 writes it
  opens: number;
  large: PairMonster;
  small: PairMonster;
  // Built monsters of the same faction for a pair that is not built
  standIn: { large: MonsterKind; small: MonsterKind };
  // Doc 17's objectives column. Silence is in none: a Silence room takes any.
  objectives: readonly Objective[];
  // Stone ground: the encounter may hold a trap field (doc 17 "Trap field")
  stone?: boolean;
  look: EncounterLook;
}
