import type { Template } from '../jobs';
import OLD_KING from './old-king';
import CHURCH from './church';
import BLIGHT from './blight';
import CREDITOR from './creditor';
import DROWNED from './drowned';
import HOLLOWED from './hollowed';
import BOSS_TEMPLATES from '../bosses/templates';
import { MONSTER_DEFS } from './defs';
import { type PairKind, isPairKind } from './defs/kinds';

// Every monster, in one order. Add a monster to its faction module and list it here.
export const MONSTERS = {
  hollowSoldier: OLD_KING.hollowSoldier,
  hollowArcher: OLD_KING.hollowArcher,
  penitentSlinger: CHURCH.penitentSlinger,
  hollowShieldbearer: OLD_KING.hollowShieldbearer,
  hornBearer: OLD_KING.hornBearer,
  hornPost: OLD_KING.hornPost,
  penitent: CHURCH.penitent,
  cantor: CHURCH.cantor,
  hollowed: CHURCH.hollowed,
  husk: OLD_KING.husk,
  mite: BLIGHT.mite,
  crawler: BLIGHT.crawler,
  bloat: BLIGHT.bloat,
  broodMother: BOSS_TEMPLATES.broodMother,
  gatekeeper: BOSS_TEMPLATES.gatekeeper,
  abbess: BOSS_TEMPLATES.abbess,
  hollowedSaint: BOSS_TEMPLATES.hollowedSaint,
  creditor: CREDITOR.creditor,
  ossuaryPriest: CHURCH.ossuaryPriest,
  titheTaker: CHURCH.titheTaker,
  confessor: CHURCH.confessor,
  flagellant: CHURCH.flagellant,
  revenantKnight: OLD_KING.revenantKnight,
  gildedEffigy: OLD_KING.gildedEffigy,
  drownedBell: DROWNED.drownedBell,
  whisperer: HOLLOWED.whisperer,
  skulker: HOLLOWED.skulker,
} satisfies Record<string, Template>;

/** A monster built in the table above. */
export type BuiltKind = keyof typeof MONSTERS;

/** Every monster kind, built or not: an unbuilt PairKind has no template and never spawns. */
export type MonsterKind = BuiltKind | PairKind;

/** Whether a string is a kind in MONSTERS. */
export const isBuiltKind = (kind: string): kind is BuiltKind => Object.hasOwn(MONSTERS, kind);

/** Whether a kind has a template: in MONSTERS or MONSTER_DEFS. */
export function isBuilt(kind: string): kind is MonsterKind {
  return isBuiltKind(kind) || (isPairKind(kind) && MONSTER_DEFS.has(kind));
}

/** A kind's template, or undefined for a PairKind not built yet. */
export function templateOf(kind: MonsterKind): Template | undefined {
  if (isBuiltKind(kind)) {
    return MONSTERS[kind];
  }
  return MONSTER_DEFS.get(kind)?.template;
}
