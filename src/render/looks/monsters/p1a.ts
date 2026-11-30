import type { PairKind } from '../../../content/monsters/defs/kinds';
import type { MonsterLook } from './types';

// Filled by the node that builds this group. One entry per monster.
const LOOKS: readonly (readonly [PairKind, MonsterLook])[] = [];

export default LOOKS;
