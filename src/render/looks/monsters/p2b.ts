import type { PairKind } from '../../../content/monsters/defs/kinds';
import BEACON from './p2b/beacon';
import BEACON_KEEPER from './p2b/beacon-keeper';
import EMBER_HUSK from './p2b/ember-husk';
import GRAVEDIGGER from './p2b/gravedigger';
import HOLLOW_RUNNER from './p2b/hollow-runner';
import KILN_BRUTE from './p2b/kiln-brute';
import PYRE_MONK from './p2b/pyre-monk';
import type { MonsterLook } from './types';

// Phase 2 pairs: the figures of the Ember Kilns, the Signal Towers and the Plague Pits.
const LOOKS: readonly (readonly [PairKind, MonsterLook])[] = [
  ['kilnBrute', KILN_BRUTE],
  ['emberHusk', EMBER_HUSK],
  ['beaconKeeper', BEACON_KEEPER],
  ['hollowRunner', HOLLOW_RUNNER],
  ['pyreMonk', PYRE_MONK],
  ['gravedigger', GRAVEDIGGER],
  ['beacon', BEACON],
];

export default LOOKS;
