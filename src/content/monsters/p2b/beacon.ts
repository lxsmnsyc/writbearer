import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// The Beacon Keeper's beacon: a post that does nothing but burn. It has no
// weight in a pack and gives no experience. Mercs break it like a horn post.
// Phase 2, small: the Signal Towers.
const BEACON: MonsterDef = {
  kind: 'beacon',
  name: 'Beacon',
  phase: 1,
  size: 'small',
  faction: 'guard',
  template: fixedStats(
    { hp: 330, attack: [19, 19], armor: 20, accuracy: 21, evasion: 14 },
    {
      name: 'Beacon',
      range: Range.Melee,
      kit: { reach: 0, interval: 99, hitAt: 0.5, moveSpeed: 0, notice: 0 },
      race: Race.Construct,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 0,
  card: monsterCard('beacon', 'Beacon', 2, {
    fits: [ItemType.Accessory],
    describe: '+3% max health.',
    modifiers: [{ stat: 'maxHp', percent: 3 }],
  }),
  bestiary: {
    who: 'The signal fire of a beacon keeper, lit to call the garrison down.',
    how: 'While it burns, a sleeping pack wakes and marches in every 10 seconds, up to 3 times. It does not fight. Break it as you break a horn post. It falls when its keeper dies.',
  },
  icon: 'hollowSoldier',
};

export default BEACON;
