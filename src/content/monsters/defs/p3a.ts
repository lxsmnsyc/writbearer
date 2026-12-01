import BILGE_RAT from '../p3a/bilge-rat';
import CHAIN_ACOLYTE from '../p3a/chain-acolyte';
import HOLLOW_CROSSBOWMAN from '../p3a/hollow-crossbowman';
import HOLLOW_HALBERDIER from '../p3a/hollow-halberdier';
import type { MonsterDef } from './types';

// Phase 3 interior pairs: the Flooded Cellars, the Sunken Streets and the Barracks.
const DEFS: readonly MonsterDef[] = [
  BILGE_RAT,
  CHAIN_ACOLYTE,
  HOLLOW_HALBERDIER,
  HOLLOW_CROSSBOWMAN,
];

export default DEFS;
