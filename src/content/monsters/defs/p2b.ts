import BEACON from '../p2b/beacon';
import BEACON_KEEPER from '../p2b/beacon-keeper';
import EMBER_HUSK from '../p2b/ember-husk';
import GRAVEDIGGER from '../p2b/gravedigger';
import HOLLOW_RUNNER from '../p2b/hollow-runner';
import KILN_BRUTE from '../p2b/kiln-brute';
import PYRE_MONK from '../p2b/pyre-monk';
import type { MonsterDef } from './types';

// Phase 2 pairs: the Ember Kilns, the Signal Towers and the Plague Pits.
const DEFS: readonly MonsterDef[] = [
  KILN_BRUTE,
  EMBER_HUSK,
  BEACON_KEEPER,
  HOLLOW_RUNNER,
  PYRE_MONK,
  GRAVEDIGGER,
  BEACON,
];

export default DEFS;
