import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Element, Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A pale eel of the cistern. Its bite is Storm, so it builds Shock on whoever
// it bites.
// Phase 3, small: the Cistern.
const CISTERN_EEL: MonsterDef = {
  kind: 'cisternEel',
  name: 'Cistern Eel',
  phase: 2,
  size: 'small',
  faction: 'drowned',
  template: fixedStats(
    { hp: 150, attack: [34, 40], armor: 20, accuracy: 34, evasion: 30 },
    {
      name: 'Cistern Eel',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.3, hitAt: 0.5, moveSpeed: 2.2, notice: 5 },
      race: Race.Beast,
      element: Element.Storm,
      attackElement: Element.Storm,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 2,
  card: monsterCard('cisternEel', 'Cistern Eel', 3, {
    fits: [ItemType.Accessory],
    describe: '+4% max health.',
    modifiers: [{ stat: 'maxHp', percent: 4 }],
  }),
  bestiary: {
    who: 'A long pale eel that never saw daylight, charged by the water it lives in.',
    how: 'Its bite builds Shock, and a full bar stuns for a moment. A high DEX resists it.',
  },
  icon: 'crawler',
};

export default CISTERN_EEL;
