import CHORISTER from '../p4b/chorister';
import HOLLOW_SQUIRE from '../p4b/hollow-squire';
import HOLLOWED_HOUND from '../p4b/hollowed-hound';
import KENNEL_BEAST from '../p4b/kennel-beast';
import RELIQUARY_BEARER from '../p4b/reliquary-bearer';
import ROYAL_ARMORER from '../p4b/royal-armorer';
import type { MonsterDef } from './types';

// Phase 3 palace pairs: the Royal Kennels, the Armory and the Reliquary.
const DEFS: readonly MonsterDef[] = [
  KENNEL_BEAST,
  HOLLOWED_HOUND,
  ROYAL_ARMORER,
  HOLLOW_SQUIRE,
  RELIQUARY_BEARER,
  CHORISTER,
];

export default DEFS;
