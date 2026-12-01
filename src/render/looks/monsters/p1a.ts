import type { PairKind } from '../../../content/monsters/defs/kinds';
import CHAIN_WARDEN from './p1a/chain-warden';
import DROWNED_WAILER from './p1a/drowned-wailer';
import GIBBET_KEEPER from './p1a/gibbet-keeper';
import ROTWOOD from './p1a/rotwood';
import type { MonsterLook } from './types';

// Phase 1 pairs: the figures of the Burned Village, the Blighted Wood, the
// Drowned Fen and the Rim.
const LOOKS: readonly (readonly [PairKind, MonsterLook])[] = [
  ['gibbetKeeper', GIBBET_KEEPER],
  ['rotwood', ROTWOOD],
  ['drownedWailer', DROWNED_WAILER],
  ['chainWarden', CHAIN_WARDEN],
];

export default LOOKS;
