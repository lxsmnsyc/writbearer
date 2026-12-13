import type { JobWeapon } from '../../sim/weapon';
import ARCANIST_WEAPON from './arcanist';
import CLERIC_WEAPON from './cleric';
import DUELIST_WEAPON from './duelist';
import RANGER_WEAPON from './ranger';
import SELLSWORD_WEAPON from './sellsword';
import VANGUARD_WEAPON from './vanguard';
import WARDEN_WEAPON from './warden';

/**
 * Each merc job's weapon line, by kind. The job defs hold the same objects as
 * `weapon`; src/sim/weapon.ts reads this table because importing the job
 * modules from the sim would close an import cycle.
 */
const WEAPON_LINES: Readonly<Record<string, JobWeapon>> = {
  vanguard: VANGUARD_WEAPON,
  warden: WARDEN_WEAPON,
  sellsword: SELLSWORD_WEAPON,
  ranger: RANGER_WEAPON,
  duelist: DUELIST_WEAPON,
  arcanist: ARCANIST_WEAPON,
  cleric: CLERIC_WEAPON,
};

export default WEAPON_LINES;
