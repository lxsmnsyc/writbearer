import GiHealing from '~icons/game-icons/healing';
import GiHolyWater from '~icons/game-icons/holy-water';
import GiMagicShield from '~icons/game-icons/magic-shield';
import GiSunSpear from '~icons/game-icons/sun-spear';
import { Range } from '../../../sim/types';
import { job, stats } from '../stats';
import type { JobDef } from '../types';
import CLERIC_UPGRADES from './upgrades';
import { AEGIS, AEGIS_ROWS, HEAL, SACRED_GROUND, SMITE, WARD, aegisText } from '../../cleric';
import CLERIC_WEAPON from '../../weapons/cleric';

// A priest of the old faith, before the Church went under. It mends the
// party. Its holy fire burns the Undead and the mad.
// Priests keep their vows.
const CLERIC: JobDef = {
  kind: 'cleric',
  template: {
    job: job('Cleric', 220, 20, 90, Range.Melee),
    base: stats(6, 5, 10, 14, 8, 12),
    // Bare hands. Its job weapon (`weapon` below) replaces it.
    weapon: { min: 4, max: 7, matk: 0 },
    kit: { reach: 1.0, interval: 1.2, hitAt: 0.55, moveSpeed: 2.6 },
  },
  discipline: 45,
  role: 'support',
  // Alone it cannot kill what attacks the bearer.
  fighter: false,
  hireable: true,
  blurb: 'Healer. Mends the party, smites the Undead.',
  spells: [WARD, HEAL, SACRED_GROUND, SMITE],
  innate: { name: 'Aegis', effect: AEGIS, describe: aegisText, rows: AEGIS_ROWS },
  upgrades: CLERIC_UPGRADES,
  weapon: CLERIC_WEAPON,
  starterBelt: [
    ['healingDraught', 1],
    ['manaTincture', 2],
  ],
  icons: {
    ward: GiMagicShield,
    heal: GiHealing,
    sacredGround: GiHolyWater,
    smite: GiSunSpear,
  },
};

export default CLERIC;
