import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Element, Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A kennel hound Hollowed with its masters: quick, and it only attacks.
// Phase 3, small: the Royal Kennels.
const HOLLOWED_HOUND: MonsterDef = {
  kind: 'hollowedHound',
  name: 'Hollowed Hound',
  phase: 2,
  size: 'small',
  faction: 'hollowed',
  template: fixedStats(
    { hp: 200, attack: [40, 46], armor: 24, accuracy: 35, evasion: 31 },
    {
      name: 'Hollowed Hound',
      range: Range.Melee,
      kit: { reach: 1.1, interval: 1.3, hitAt: 0.5, moveSpeed: 3.4, notice: 8 },
      race: Race.Beast,
      element: Element.Occult,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 2,
  card: monsterCard('hollowedHound', 'Hollowed Hound', 3, {
    fits: [ItemType.Accessory],
    describe: '+5% evasion.',
    modifiers: [{ stat: 'evasion', percent: 5 }],
  }),
  bestiary: {
    who: 'A hound of the Old King’s kennels, still wearing its collar.',
    how: 'Quick. Only attacks. A snare holds it, and area damage clears a pack.',
  },
  icon: 'crawler',
};

export default HOLLOWED_HOUND;
