import CARRION_MOTH from '../p1b/carrion-moth';
import DROWNED_MILLER from '../p1b/drowned-miller';
import GRAVE_GORGER from '../p1b/grave-gorger';
import TITHE_BAILIFF from '../p1b/tithe-bailiff';
import WEIR_LEECH from '../p1b/weir-leech';
import type { MonsterDef } from './types';

// Phase 1 pairs: the Carrion Field, the Tithe Barn and the Mill Weir.
const DEFS: readonly MonsterDef[] = [
  GRAVE_GORGER,
  CARRION_MOTH,
  TITHE_BAILIFF,
  DROWNED_MILLER,
  WEIR_LEECH,
];

export default DEFS;
