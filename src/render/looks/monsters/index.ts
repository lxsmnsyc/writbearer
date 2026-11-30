import type { PairKind } from '../../../content/monsters/defs/kinds';
import MOTH from './moth';
import P1A from './p1a';
import P1B from './p1b';
import P2A from './p2a';
import P2B from './p2b';
import P3A from './p3a';
import P3B from './p3b';
import P4A from './p4a';
import P4B from './p4b';
import type { MonsterLook } from './types';

export type { MonsterLook, RigParts } from './types';

const GROUPS: readonly (readonly (readonly [PairKind, MonsterLook])[])[] = [
  P1A,
  P1B,
  P2A,
  P2B,
  P3A,
  P3B,
  P4A,
  P4B,
  MOTH,
];

function collect(): ReadonlyMap<PairKind, MonsterLook> {
  const looks = new Map<PairKind, MonsterLook>();
  for (const group of GROUPS) {
    for (const [kind, look] of group) {
      looks.set(kind, look);
    }
  }
  return looks;
}

/** How each new monster is drawn, by kind. */
export const MONSTER_LOOKS: ReadonlyMap<PairKind, MonsterLook> = collect();
