import CHAIN_WARDEN from '../p1a/chain-warden';
import DROWNED_WAILER from '../p1a/drowned-wailer';
import GIBBET_KEEPER from '../p1a/gibbet-keeper';
import ROTWOOD from '../p1a/rotwood';
import type { MonsterDef } from './types';

// Phase 1 pairs: the large monsters of the Burned Village, the Blighted Wood,
// the Drowned Fen and the Rim. Their small partners are built already.
const DEFS: readonly MonsterDef[] = [GIBBET_KEEPER, ROTWOOD, DROWNED_WAILER, CHAIN_WARDEN];

export default DEFS;
