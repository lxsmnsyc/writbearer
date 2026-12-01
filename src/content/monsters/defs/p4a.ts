import CENSER_BEARER from '../p4a/censer-bearer';
import CRYPT_SHADE from '../p4a/crypt-shade';
import HOLLOWED_COURTIER from '../p4a/hollowed-courtier';
import HOLLOWED_NOBLE from '../p4a/hollowed-noble';
import ROYAL_GUARDSMAN from '../p4a/royal-guardsman';
import SEAL_ZEALOT from '../p4a/seal-zealot';
import type { MonsterDef } from './types';

// Phase 3 palace pairs: the Palace Plazas, Throne Halls, Cathedral of the Seal and Royal Crypts.
const DEFS: readonly MonsterDef[] = [
  HOLLOWED_NOBLE,
  HOLLOWED_COURTIER,
  ROYAL_GUARDSMAN,
  CENSER_BEARER,
  SEAL_ZEALOT,
  CRYPT_SHADE,
];

export default DEFS;
