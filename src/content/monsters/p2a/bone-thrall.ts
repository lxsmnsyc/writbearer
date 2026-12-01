import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A skeleton of the necropolis. It only attacks. The Ossuary Priest raises
// the party's kills as these.
// Phase 2, small: the Necropolis.
const BONE_THRALL: MonsterDef = {
  kind: 'boneThrall',
  name: 'Bone Thrall',
  phase: 1,
  size: 'small',
  faction: 'church',
  template: fixedStats(
    { hp: 150, attack: [26, 30], armor: 15, accuracy: 22, evasion: 16 },
    {
      name: 'Bone Thrall',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.3, hitAt: 0.55, moveSpeed: 1.9, notice: 5 },
      race: Race.Undead,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 2,
  card: monsterCard('boneThrall', 'Bone Thrall', 2, {
    fits: [ItemType.Accessory],
    describe: '+4% max health.',
    modifiers: [{ stat: 'maxHp', percent: 4 }],
  }),
  bestiary: {
    who: 'A skeleton of the necropolis, bound to the Church’s priests.',
    how: 'Only attacks. The Ossuary Priest raises the party’s kills as Thralls, at most 3 at once. Area damage and Consecrate answer them.',
  },
  icon: 'husk',
};

export default BONE_THRALL;
