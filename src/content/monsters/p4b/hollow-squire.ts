import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A squire of the armory, a bundle of spare blades on his back. It only attacks.
// Phase 3, small: the Armory.
const HOLLOW_SQUIRE: MonsterDef = {
  kind: 'hollowSquire',
  name: 'Hollow Squire',
  phase: 2,
  size: 'small',
  faction: 'guard',
  template: fixedStats(
    { hp: 280, attack: [42, 48], armor: 36, accuracy: 34, evasion: 26 },
    {
      name: 'Hollow Squire',
      range: Range.Melee,
      kit: { reach: 1.2, interval: 1.5, hitAt: 0.55, moveSpeed: 2.1, notice: 6 },
      race: Race.Undead,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 2,
  card: monsterCard('hollowSquire', 'Hollow Squire', 3, {
    fits: [ItemType.Weapon],
    describe: '+6 STR.',
    modifiers: [{ base: 'str', add: 6 }],
  }),
  bestiary: {
    who: 'A squire of the Old King’s armory, carrying spare blades for knights long dead.',
    how: 'Only attacks. Area damage clears the squires while the Armorer’s plate holds the rest.',
  },
  icon: 'hollowSoldier',
};

export default HOLLOW_SQUIRE;
