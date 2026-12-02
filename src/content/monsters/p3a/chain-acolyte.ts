import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Element, Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A novice of the Confessors with a short chain. It only attacks.
// Phase 3, small: the Sunken Streets.
const CHAIN_ACOLYTE: MonsterDef = {
  kind: 'chainAcolyte',
  name: 'Chain Acolyte',
  phase: 2,
  size: 'small',
  faction: 'church',
  template: fixedStats(
    { hp: 320, attack: [38, 44], armor: 32, accuracy: 34, evasion: 27 },
    {
      name: 'Chain Acolyte',
      range: Range.Melee,
      kit: { reach: 1.5, interval: 1.4, hitAt: 0.55, moveSpeed: 2.2, notice: 6 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 2,
  card: monsterCard('chainAcolyte', 'Chain Acolyte', 3, {
    fits: [ItemType.Shield],
    describe: '+10 resistance.',
    modifiers: [{ stat: 'resistance', add: 10 }],
  }),
  bestiary: {
    who: 'A novice of the Confessors, sent into the streets with a short chain.',
    how: 'Only attacks. Radiant, so holy attacks cannot hurt it. Area damage answers the pack, and a Vanguard in front holds it off the Confessor’s target.',
  },
  icon: 'penitent',
};

export default CHAIN_ACOLYTE;
