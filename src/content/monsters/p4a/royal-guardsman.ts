import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A guard of the throne in a plumed helm. It only attacks.
// Phase 3, small: the Throne Halls.
const ROYAL_GUARDSMAN: MonsterDef = {
  kind: 'royalGuardsman',
  name: 'Royal Guardsman',
  phase: 2,
  size: 'small',
  faction: 'guard',
  template: fixedStats(
    { hp: 420, attack: [58, 66], armor: 55, accuracy: 36, evasion: 26 },
    {
      name: 'Royal Guardsman',
      range: Range.Melee,
      kit: { reach: 1.3, interval: 1.5, hitAt: 0.55, moveSpeed: 2.1, notice: 6 },
      race: Race.Undead,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 3,
  card: monsterCard('royalGuardsman', 'Royal Guardsman', 3, {
    fits: [ItemType.Body],
    describe: '+6% max health.',
    modifiers: [{ stat: 'maxHp', percent: 6 }],
  }),
  bestiary: {
    who: 'A guard of the Old King’s throne, in a plumed helm, still standing his watch.',
    how: 'Only attacks. Heavily armored for its size, so armor breaking and area damage answer it.',
  },
  icon: 'hollowSoldier',
};

export default ROYAL_GUARDSMAN;
