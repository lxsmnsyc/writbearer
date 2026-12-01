import BLIGHT_MOUND from '../p2a/blight-mound';
import BONE_THRALL from '../p2a/bone-thrall';
import HOLLOW_PIKEMAN from '../p2a/hollow-pikeman';
import RIFT_VULTURE from '../p2a/rift-vulture';
import SEAM_GRUB from '../p2a/seam-grub';
import SIEGE_CAPTAIN from '../p2a/siege-captain';
import WAR_BANNER from '../p2a/war-banner';
import type { MonsterDef } from './types';

// Phase 2 pairs: the Chasm Bridges, the Siege Lines, the Necropolis and the Blight Seam.
const DEFS: readonly MonsterDef[] = [
  RIFT_VULTURE,
  SIEGE_CAPTAIN,
  HOLLOW_PIKEMAN,
  BONE_THRALL,
  BLIGHT_MOUND,
  SEAM_GRUB,
  WAR_BANNER,
];

export default DEFS;
