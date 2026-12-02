import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A lightly armed soldier of the signal posts. It moves 50% faster than a
// Hollow soldier (2.0) and goes for the bearer. It only attacks.
// Phase 2, small: the Signal Towers.
const HOLLOW_RUNNER: MonsterDef = {
  kind: 'hollowRunner',
  name: 'Hollow Runner',
  phase: 1,
  size: 'small',
  faction: 'guard',
  template: fixedStats(
    { hp: 120, attack: [26, 30], armor: 10, accuracy: 23, evasion: 20 },
    {
      name: 'Hollow Runner',
      range: Range.Melee,
      kit: { reach: 1.3, interval: 1.2, hitAt: 0.55, moveSpeed: 3.0, notice: 6 },
      race: Race.Undead,
      hunt: Hunt.Bearer,
    },
  ),
  threat: 3,
  card: monsterCard('hollowRunner', 'Hollow Runner', 2, {
    fits: [ItemType.Accessory],
    describe: '+5% evasion.',
    modifiers: [{ stat: 'evasion', percent: 5 }],
  }),
  bestiary: {
    who: 'A courier of the signal posts, stripped of armor to run the faster.',
    how: 'Moves 50% faster than a Hollow soldier and goes for the bearer. Only attacks. It has little armor and few hit points: a Vanguard in front, or any burst, stops it.',
  },
  icon: 'hollowSoldier',
};

export default HOLLOW_RUNNER;
