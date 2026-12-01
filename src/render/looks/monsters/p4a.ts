import type { PairKind } from '../../../content/monsters/defs/kinds';
import CENSER_BEARER from './p4a/censer-bearer';
import CRYPT_SHADE from './p4a/crypt-shade';
import HOLLOWED_COURTIER from './p4a/hollowed-courtier';
import HOLLOWED_NOBLE from './p4a/hollowed-noble';
import ROYAL_GUARDSMAN from './p4a/royal-guardsman';
import SEAL_ZEALOT from './p4a/seal-zealot';
import type { MonsterLook } from './types';

// Phase 3 palace pairs: the figures of the Palace Plazas, Throne Halls, Cathedral of the Seal and Royal Crypts.
const LOOKS: readonly (readonly [PairKind, MonsterLook])[] = [
  ['hollowedNoble', HOLLOWED_NOBLE],
  ['hollowedCourtier', HOLLOWED_COURTIER],
  ['royalGuardsman', ROYAL_GUARDSMAN],
  ['censerBearer', CENSER_BEARER],
  ['sealZealot', SEAL_ZEALOT],
  ['cryptShade', CRYPT_SHADE],
];

export default LOOKS;
