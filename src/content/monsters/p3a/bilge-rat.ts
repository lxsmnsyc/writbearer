import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Element, Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A rat of the flooded cellars. It only attacks, and it comes in numbers.
// Phase 3, small: the Flooded Cellars.
const BILGE_RAT: MonsterDef = {
  kind: 'bilgeRat',
  name: 'Bilge Rat',
  phase: 2,
  size: 'small',
  faction: 'drowned',
  template: fixedStats(
    { hp: 150, attack: [30, 34], armor: 20, accuracy: 33, evasion: 30 },
    {
      name: 'Bilge Rat',
      range: Range.Melee,
      kit: { reach: 0.9, interval: 0.8, hitAt: 0.45, moveSpeed: 3.0, notice: 6 },
      race: Race.Beast,
      element: Element.Venom,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 1,
  card: monsterCard('bilgeRat', 'Bilge Rat', 3, {
    fits: [ItemType.Accessory],
    describe: '+4% evasion.',
    modifiers: [{ stat: 'evasion', percent: 4 }],
  }),
  bestiary: {
    who: 'A rat that swarms through the water of the flooded cellars.',
    how: 'Only attacks, and comes in numbers. Area damage answers it, and a Vanguard in front keeps it off the back line.',
  },
  icon: 'mite',
};

export default BILGE_RAT;
