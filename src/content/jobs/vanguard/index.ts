import GiDefensiveWall from '~icons/game-icons/defensive-wall';
import GiHammerDrop from '~icons/game-icons/hammer-drop';
import GiShieldImpact from '~icons/game-icons/shield-impact';
import GiShouting from '~icons/game-icons/shouting';
import { Range } from '../../../sim/types';
import { job, stats } from '../stats';
import type { JobDef } from '../types';
import VANGUARD_UPGRADES from './upgrades';
import {
  CHALLENGE,
  CRUSH,
  INTERCEPT,
  SHIELD_WALL_SKILL,
  SUNDER,
  SUNDER_ROWS,
  sunderText,
} from '../../vanguard';
import VANGUARD_WEAPON from '../../weapons/vanguard';

// The guard: holds the line with a tower shield and taunts. Soldiers drill,
// so it starts well disciplined.
const VANGUARD: JobDef = {
  kind: 'vanguard',
  template: {
    job: job('Vanguard', 300, 30, 40, Range.Melee),
    base: stats(14, 5, 16, 1, 8, 6),
    // Bare hands. Its job weapon (`weapon` below) replaces it.
    weapon: { min: 6, max: 10, matk: 0 },
    kit: { reach: 1.1, interval: 1.0, hitAt: 0.55, moveSpeed: 2.6 },
  },
  discipline: 40,
  role: 'guard',
  fighter: true,
  hireable: true,
  blurb: 'Tank. Holds the line with a tower shield and taunts.',
  spells: [INTERCEPT, CHALLENGE, SHIELD_WALL_SKILL, CRUSH],
  innate: { name: 'Sunder', effect: SUNDER, describe: sunderText, rows: SUNDER_ROWS },
  upgrades: VANGUARD_UPGRADES,
  weapon: VANGUARD_WEAPON,
  starterBelt: [['healingDraught', 2]],
  icons: {
    intercept: GiShieldImpact,
    challenge: GiShouting,
    shieldWall: GiDefensiveWall,
    crush: GiHammerDrop,
  },
};

export default VANGUARD;
