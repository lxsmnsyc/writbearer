import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Element, Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A husk with nothing left inside. Spectral at level 3: a neutral hit loses
// up to half its damage (src/sim/elements.ts). As a large monster it draws
// the Bloats out of the water through its call (src/game/captains.ts).
// Phase 1, large: the Drowned Fen.
const DROWNED_WAILER: MonsterDef = {
  kind: 'drownedWailer',
  name: 'Drowned Wailer',
  phase: 0,
  size: 'large',
  faction: 'drowned',
  template: fixedStats(
    { hp: 640, attack: [46, 54], armor: 35, accuracy: 16, evasion: 6 },
    {
      name: 'Drowned Wailer',
      range: Range.Melee,
      kit: { reach: 1.2, interval: 1.8, hitAt: 0.6, moveSpeed: 1.5, notice: 5 },
      race: Race.Spirit,
      element: Element.Spectral,
      elementLevel: 3,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 8,
  card: monsterCard('drownedWailer', 'Drowned Wailer', 1, {
    fits: [ItemType.Accessory],
    describe: '+4 WIL.',
    modifiers: [{ base: 'wil', add: 4 }],
  }),
  bestiary: {
    who: 'A drowned giant with nothing left inside. Its wail is the last thing the water kept.',
    how: 'Spectral: plain blows lose up to half their force on it, so elemental gear answers it. It draws the Bloats out of the water.',
  },
  icon: 'husk',
};

export default DROWNED_WAILER;
