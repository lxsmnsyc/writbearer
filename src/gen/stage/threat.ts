// What each monster costs from an area's threat budget.
import { MONSTER_DEFS } from '../../content/monsters/defs';
import { PAIR_KINDS } from '../../content/monsters/defs/kinds';
import type { BuiltKind, MonsterKind } from '../../content/roster';

// Threat each built monster costs from a stage's budget. An elite costs more.
const BUILT_THREAT: Record<BuiltKind, number> = {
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

const isComplete = (t: Partial<Record<MonsterKind, number>>): t is Record<MonsterKind, number> =>
  PAIR_KINDS.every((kind) => t[kind] !== undefined);

// The new monsters' threat comes from their defs. An unbuilt kind costs
// nothing here, since it is never placed in a pack.
function threatTable(): Record<MonsterKind, number> {
  const table: Partial<Record<MonsterKind, number>> = { ...BUILT_THREAT };
  for (const kind of PAIR_KINDS) {
    table[kind] = MONSTER_DEFS.get(kind)?.threat ?? 0;
  }
  if (!isComplete(table)) {
    throw new Error('THREAT misses a kind');
  }
  return table;
}

export const THREAT: Record<MonsterKind, number> = threatTable();

// What a large monster costs, whatever it stands in for
export const LARGE_THREAT = 8;

/** The threat of a kind in an area: 8 for the area's large monster, else its own. */
export const threatOf = (kind: MonsterKind, large?: MonsterKind): number =>
  kind === large ? LARGE_THREAT : THREAT[kind];

export default THREAT;
