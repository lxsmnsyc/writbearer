import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A guard of the siege line with a pike that reaches 2 tiles. It only attacks.
// Phase 2, small: the Siege Lines.
const HOLLOW_PIKEMAN: MonsterDef = {
  kind: 'hollowPikeman',
  name: 'Hollow Pikeman',
  phase: 1,
  size: 'small',
  faction: 'guard',
  template: fixedStats(
    { hp: 300, attack: [38, 44], armor: 35, accuracy: 24, evasion: 15 },
    {
      name: 'Hollow Pikeman',
      range: Range.Melee,
      kit: { reach: 2, interval: 1.6, hitAt: 0.55, moveSpeed: 1.9, notice: 5 },
      race: Race.Undead,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 3,
  card: monsterCard('hollowPikeman', 'Hollow Pikeman', 2, {
    fits: [ItemType.Weapon],
    describe: '+4 DEX.',
    modifiers: [{ base: 'dex', add: 4 }],
  }),
  bestiary: {
    who: 'A pikeman of the Old King’s siege line, hollow under the helm.',
    how: 'Its pike reaches 2 tiles, so it strikes before a melee merc can. It holds the line near its captain’s banner. Armor and a Vanguard in front answer it.',
  },
  icon: 'hollowSoldier',
};

export default HOLLOW_PIKEMAN;
