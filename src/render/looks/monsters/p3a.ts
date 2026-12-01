import type { PairKind } from '../../../content/monsters/defs/kinds';
import BILGE_RAT from './p3a/bilge-rat';
import CHAIN_ACOLYTE from './p3a/chain-acolyte';
import HOLLOW_CROSSBOWMAN from './p3a/hollow-crossbowman';
import HOLLOW_HALBERDIER from './p3a/hollow-halberdier';
import type { MonsterLook } from './types';

// Phase 3 pairs: the figures of the Flooded Cellars, the Sunken Streets and the Barracks.
const LOOKS: readonly (readonly [PairKind, MonsterLook])[] = [
  ['bilgeRat', BILGE_RAT],
  ['chainAcolyte', CHAIN_ACOLYTE],
  ['hollowHalberdier', HOLLOW_HALBERDIER],
  ['hollowCrossbowman', HOLLOW_CROSSBOWMAN],
];

export default LOOKS;
