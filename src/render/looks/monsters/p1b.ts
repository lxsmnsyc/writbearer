import type { PairKind } from '../../../content/monsters/defs/kinds';
import CARRION_MOTH from './p1b/carrion-moth';
import DROWNED_MILLER from './p1b/drowned-miller';
import GRAVE_GORGER from './p1b/grave-gorger';
import TITHE_BAILIFF from './p1b/tithe-bailiff';
import WEIR_LEECH from './p1b/weir-leech';
import type { MonsterLook } from './types';

// Phase 1 pairs: the figures of the Carrion Field, the Tithe Barn and the Mill Weir.
const LOOKS: readonly (readonly [PairKind, MonsterLook])[] = [
  ['graveGorger', GRAVE_GORGER],
  ['carrionMoth', CARRION_MOTH],
  ['titheBailiff', TITHE_BAILIFF],
  ['drownedMiller', DROWNED_MILLER],
  ['weirLeech', WEIR_LEECH],
];

export default LOOKS;
