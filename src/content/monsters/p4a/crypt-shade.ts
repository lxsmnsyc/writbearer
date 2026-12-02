import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Element, Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A dead guard so faded it is Spectral. At level 2 a neutral hit loses 30% of
// its damage (src/sim/elements.ts), the nearest the table has to a third.
// Phase 3, small: the Royal Crypts.
const CRYPT_SHADE: MonsterDef = {
  kind: 'cryptShade',
  name: 'Crypt Shade',
  phase: 2,
  size: 'small',
  faction: 'guard',
  template: fixedStats(
    { hp: 260, attack: [46, 52], armor: 24, accuracy: 35, evasion: 33 },
    {
      name: 'Crypt Shade',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.2, hitAt: 0.5, moveSpeed: 2.2, notice: 6 },
      race: Race.Spirit,
      element: Element.Spectral,
      elementLevel: 2,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 2,
  card: monsterCard('cryptShade', 'Crypt Shade', 3, {
    fits: [ItemType.Accessory],
    describe: '+4 WIL.',
    modifiers: [{ base: 'wil', add: 4 }],
  }),
  bestiary: {
    who: 'A dead guard of the royal crypts, so faded that only a pale shape is left.',
    how: 'Spectral: it takes about 30% less from neutral hits, so elemental gear and Radiant answer it.',
  },
  icon: 'husk',
};

export default CRYPT_SHADE;
