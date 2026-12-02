import type { PairKind } from '../../../content/monsters/defs/kinds';
import BLIGHT_MOUND from './p2a/blight-mound';
import BONE_THRALL from './p2a/bone-thrall';
import HOLLOW_PIKEMAN from './p2a/hollow-pikeman';
import RIFT_VULTURE from './p2a/rift-vulture';
import SEAM_GRUB from './p2a/seam-grub';
import SIEGE_CAPTAIN from './p2a/siege-captain';
import WAR_BANNER from './p2a/war-banner';
import type { MonsterLook } from './types';

// Phase 2 pairs: the figures of the Chasm Bridges, the Siege Lines, the Necropolis and the Blight Seam.
const LOOKS: readonly (readonly [PairKind, MonsterLook])[] = [
  ['riftVulture', RIFT_VULTURE],
  ['siegeCaptain', SIEGE_CAPTAIN],
  ['hollowPikeman', HOLLOW_PIKEMAN],
  ['boneThrall', BONE_THRALL],
  ['blightMound', BLIGHT_MOUND],
  ['seamGrub', SEAM_GRUB],
  ['warBanner', WAR_BANNER],
];

export default LOOKS;
