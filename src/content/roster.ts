// The monster table and the spawn functions. This barrel keeps the import
// path; the table is in src/content/monsters and the spawn code in spawn.ts.
import type { JobKind } from './jobs';

export type { Template } from './jobs';
export { type BuiltKind, isBuilt, MONSTERS, type MonsterKind, templateOf } from './monsters/table';

/** The bearer, or a merc job. */
export type MercKind = 'bearer' | JobKind;

export {
  spawnBearer,
  spawnDisguisedAssassin,
  spawnMerc,
  spawnMonster,
  spawnRefugee,
  type MonsterOptions,
} from './spawn';
export { bandOf, placeOf, type Place } from './monsters/place';
