// The 32 encounters of doc 17, and what reads them.
import { MONSTERS } from '../../content/roster';
import PHASE_1 from './phase1';
import PHASE_2 from './phase2';
import PHASE_3 from './phase3';
import PHASE_4 from './phase4';
import type { EncounterDef, EncounterId, PairMonster } from './types';

export type {
  EncounterDef,
  EncounterId,
  EncounterLook,
  Layout,
  PairMonster,
  PendingKind,
} from './types';

/** The encounters of each phase. The order decides seeds: append, never reorder. */
export const ENCOUNTERS: readonly (readonly EncounterDef[])[] = [
  PHASE_1,
  PHASE_2,
  PHASE_3,
  PHASE_4,
];

const BY_ID: ReadonlyMap<EncounterId, EncounterDef> = new Map(
  ENCOUNTERS.flat().map((def) => [def.id, def]),
);

export function encounterById(id: EncounterId): EncounterDef {
  const def = BY_ID.get(id);
  if (!def) {
    throw new Error(`no encounter ${id}`);
  }
  return def;
}

// Until monster-registry lands, a monster is built when MONSTERS has it.
const isBuilt = (kind: string): boolean => kind in MONSTERS;

/**
 * The pair an area fields: the encounter's own monsters, or for each one not
 * built the built stand-in of its faction.
 */
export function pairOf(
  def: EncounterDef,
  built: (kind: string) => boolean = isBuilt,
): {
  large: PairMonster;
  small: PairMonster;
  largeStandsIn: boolean;
  smallStandsIn: boolean;
} {
  const largeStandsIn = !built(def.large);
  const smallStandsIn = !built(def.small);
  return {
    large: largeStandsIn ? def.standIn.large : def.large,
    small: smallStandsIn ? def.standIn.small : def.small,
    largeStandsIn,
    smallStandsIn,
  };
}

/** The encounter whose look each boss field takes (doc 17 "Boss fields"). */
export const BOSS_LOOK: Readonly<Record<string, EncounterId>> = {
  broodMother: 'blightedWood',
  lanternEater: 'blightedWood',
  drownedReeve: 'drownedFen',
  abbess: 'pilgrimRoad',
  gatekeeper: 'siegeLines',
  siegeCrew: 'siegeLines',
  bridgeWarden: 'chasmBridges',
  ossuaryBishop: 'necropolis',
  drownedChoir: 'floodedCellars',
  hollowedSaint: 'hollowedWarrens',
  facelessRegent: 'hollowedWarrens',
  usurper: 'barracks',
};
