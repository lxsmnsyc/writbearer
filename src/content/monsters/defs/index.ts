import MOTH from './moth';
import P1A from './p1a';
import P1B from './p1b';
import P2A from './p2a';
import P2B from './p2b';
import P3A from './p3a';
import P3B from './p3b';
import P4A from './p4a';
import P4B from './p4b';
import type { PairKind } from './kinds';
import type { MonsterDef } from './types';

export { PAIR_KINDS, type PairKind } from './kinds';
export { default as monsterCard } from './card';
export type { MonsterDef, Size } from './types';

// One group file per pairs node. A node fills its own file and edits nothing else.
const GROUPS: readonly (readonly MonsterDef[])[] = [P1A, P1B, P2A, P2B, P3A, P3B, P4A, P4B, MOTH];

function collect(): ReadonlyMap<PairKind, MonsterDef> {
  const defs = new Map<PairKind, MonsterDef>();
  for (const group of GROUPS) {
    for (const def of group) {
      defs.set(def.kind, def);
    }
  }
  return defs;
}

/** Every built new monster, by kind. `isBuilt` is in table.ts, which holds MONSTERS. */
export const MONSTER_DEFS: ReadonlyMap<PairKind, MonsterDef> = collect();
