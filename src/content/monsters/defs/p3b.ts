import CISTERN_EEL from '../p3b/cistern-eel';
import DROWNED_DIVER from '../p3b/drowned-diver';
import HOLLOWED_BUTCHER from '../p3b/hollowed-butcher';
import HOLLOWED_URCHIN from '../p3b/hollowed-urchin';
import INQUISITOR from '../p3b/inquisitor';
import SCRIBE from '../p3b/scribe';
import type { MonsterDef } from './types';

// Phase 3 interior pairs: the Cistern, the Scriptorium and the Hollowed Market.
const DEFS: readonly MonsterDef[] = [
  DROWNED_DIVER,
  CISTERN_EEL,
  INQUISITOR,
  SCRIBE,
  HOLLOWED_BUTCHER,
  HOLLOWED_URCHIN,
];

export default DEFS;
