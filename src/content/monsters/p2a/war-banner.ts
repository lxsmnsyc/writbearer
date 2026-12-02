import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// The Siege Captain's banner: a post that does nothing but stand. It has no
// weight in a pack and gives no experience. Mercs break it like a horn post.
// Phase 2, small: the Siege Lines.
const WAR_BANNER: MonsterDef = {
  kind: 'warBanner',
  name: 'War banner',
  phase: 1,
  size: 'small',
  faction: 'guard',
  template: fixedStats(
    { hp: 330, attack: [19, 19], armor: 20, accuracy: 21, evasion: 14 },
    {
      name: 'War banner',
      range: Range.Melee,
      kit: { reach: 0, interval: 99, hitAt: 0.5, moveSpeed: 0, notice: 0 },
      race: Race.Construct,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 0,
  card: monsterCard('warBanner', 'War banner', 2, {
    fits: [ItemType.Accessory],
    describe: '+3% max health.',
    modifiers: [{ stat: 'maxHp', percent: 3 }],
  }),
  bestiary: {
    who: 'The war banner of a siege captain, planted where its line must hold.',
    how: 'Monsters within 5 tiles of it deal 20% more damage. It does not fight. Break it as you break a horn post, or pull the Pikemen away from it. It falls when its captain dies.',
  },
  icon: 'hollowSoldier',
};

export default WAR_BANNER;
