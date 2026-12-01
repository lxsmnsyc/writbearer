import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Element, Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A husk charred in the kilns, still smouldering. Its hits are fire, so they
// build Burn on whoever they land on.
// Phase 2, small: the Ember Kilns.
const EMBER_HUSK: MonsterDef = {
  kind: 'emberHusk',
  name: 'Ember Husk',
  phase: 1,
  size: 'small',
  faction: 'hollowed',
  template: fixedStats(
    { hp: 130, attack: [22, 26], armor: 10, accuracy: 22, evasion: 16 },
    {
      name: 'Ember Husk',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.4, hitAt: 0.6, moveSpeed: 1.8, notice: 4 },
      race: Race.Undead,
      element: Element.Fire,
      attackElement: Element.Fire,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 2,
  card: monsterCard('emberHusk', 'Ember Husk', 2, {
    fits: [ItemType.Accessory],
    describe: '+4% max health.',
    modifiers: [{ stat: 'maxHp', percent: 4 }],
  }),
  bestiary: {
    who: 'A husk burned black in the kilns, with embers still in its ribs.',
    how: 'Its hits Burn. A Vanguard in front answers it, and frost slows it.',
  },
  icon: 'husk',
};

export default EMBER_HUSK;
