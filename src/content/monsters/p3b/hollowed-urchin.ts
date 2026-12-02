import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A child of the market, Hollowed small and quick. It goes for the bearer and
// only attacks.
// Phase 3, small: the Hollowed Market.
const HOLLOWED_URCHIN: MonsterDef = {
  kind: 'hollowedUrchin',
  name: 'Hollowed Urchin',
  phase: 2,
  size: 'small',
  faction: 'hollowed',
  template: fixedStats(
    { hp: 120, attack: [36, 42], armor: 20, accuracy: 36, evasion: 34 },
    {
      name: 'Hollowed Urchin',
      range: Range.Melee,
      kit: { reach: 1.1, interval: 1.2, hitAt: 0.5, moveSpeed: 3.2, notice: 6 },
      race: Race.Undead,
      hunt: Hunt.Bearer,
    },
  ),
  threat: 2,
  card: monsterCard('hollowedUrchin', 'Hollowed Urchin', 3, {
    fits: [ItemType.Accessory],
    describe: '+5% evasion.',
    modifiers: [{ stat: 'evasion', percent: 5 }],
  }),
  bestiary: {
    who: 'A child of the market stalls, Hollowed small and quick.',
    how: 'Fast, and goes for the bearer. Only attacks. It has few hit points: any burst stops it.',
  },
  icon: 'hollowSoldier',
};

export default HOLLOWED_URCHIN;
