import type { PairKind } from '../../../content/monsters/defs/kinds';
import CISTERN_EEL from './p3b/cistern-eel';
import DROWNED_DIVER from './p3b/drowned-diver';
import HOLLOWED_BUTCHER from './p3b/hollowed-butcher';
import HOLLOWED_URCHIN from './p3b/hollowed-urchin';
import INQUISITOR from './p3b/inquisitor';
import SCRIBE from './p3b/scribe';
import type { MonsterLook } from './types';

// Phase 3 interior pairs: the figures of the Cistern, the Scriptorium and the Hollowed Market.
const LOOKS: readonly (readonly [PairKind, MonsterLook])[] = [
  ['drownedDiver', DROWNED_DIVER],
  ['cisternEel', CISTERN_EEL],
  ['inquisitor', INQUISITOR],
  ['scribe', SCRIBE],
  ['hollowedButcher', HOLLOWED_BUTCHER],
  ['hollowedUrchin', HOLLOWED_URCHIN],
];

export default LOOKS;
