// What each monster costs from an area's threat budget.
import type { MonsterKind } from '../../content/roster';

// Threat each monster costs from a stage's budget. An elite costs more.
export const THREAT: Record<MonsterKind, number> = {
  mite: 1,
  husk: 1,
  crawler: 2,
  penitent: 2,
  hollowSoldier: 3,
  hornBearer: 2,
  hollowArcher: 2,
  hollowShieldbearer: 3,
  bloat: 2,
  penitentSlinger: 2,
  hornPost: 0,
  hollowed: 3,
  cantor: 3,
  // Bosses are never rolled into a pack. They wait in their fields.
  broodMother: 20,
  gatekeeper: 20,
  abbess: 20,
  hollowedSaint: 20,
  creditor: 20,
  ossuaryPriest: 4,
  titheTaker: 3,
  confessor: 3,
  flagellant: 3,
  revenantKnight: 6,
  gildedEffigy: 6,
  drownedBell: 4,
  whisperer: 4,
  skulker: 5,
};

export default THREAT;
