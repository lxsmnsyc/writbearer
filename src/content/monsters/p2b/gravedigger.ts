import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A penitent who dug the pits and stayed. It only attacks.
// Phase 2, small: the Plague Pits.
const GRAVEDIGGER: MonsterDef = {
  kind: 'gravedigger',
  name: 'Gravedigger',
  phase: 1,
  size: 'small',
  faction: 'church',
  template: fixedStats(
    { hp: 260, attack: [38, 44], armor: 25, accuracy: 23, evasion: 16 },
    {
      name: 'Gravedigger',
      range: Range.Melee,
      kit: { reach: 1.2, interval: 1.6, hitAt: 0.6, moveSpeed: 1.7, notice: 5 },
      race: Race.Human,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 2,
  card: monsterCard('gravedigger', 'Gravedigger', 2, {
    fits: [ItemType.Weapon],
    describe: '+4 STR.',
    modifiers: [{ base: 'str', add: 4 }],
  }),
  bestiary: {
    who: 'A penitent who dug the plague pits, and was left to fill them.',
    how: 'Only attacks, with a shovel. Slow and sturdy: a Vanguard in front holds it while the party kills the Pyre Monk.',
  },
  icon: 'penitent',
};

export default GRAVEDIGGER;
