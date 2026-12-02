import type { PairKind } from '../../../content/monsters/defs/kinds';
import CHORISTER from './p4b/chorister';
import HOLLOW_SQUIRE from './p4b/hollow-squire';
import HOLLOWED_HOUND from './p4b/hollowed-hound';
import KENNEL_BEAST from './p4b/kennel-beast';
import RELIQUARY_BEARER from './p4b/reliquary-bearer';
import ROYAL_ARMORER from './p4b/royal-armorer';
import type { MonsterLook } from './types';

// Phase 3 palace pairs: the figures of the Royal Kennels, the Armory and the Reliquary.
const LOOKS: readonly (readonly [PairKind, MonsterLook])[] = [
  ['kennelBeast', KENNEL_BEAST],
  ['hollowedHound', HOLLOWED_HOUND],
  ['royalArmorer', ROYAL_ARMORER],
  ['hollowSquire', HOLLOW_SQUIRE],
  ['reliquaryBearer', RELIQUARY_BEARER],
  ['chorister', CHORISTER],
];

export default LOOKS;
