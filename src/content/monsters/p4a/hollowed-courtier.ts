import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Element, Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A Hollowed of the court. It only attacks. Each one that dies near a Noble
// feeds it (see hollowed-noble.ts).
// Phase 3, small: the Palace Plazas.
const HOLLOWED_COURTIER: MonsterDef = {
  kind: 'hollowedCourtier',
  name: 'Hollowed Courtier',
  phase: 2,
  size: 'small',
  faction: 'hollowed',
  template: fixedStats(
    { hp: 280, attack: [38, 44], armor: 22, accuracy: 34, evasion: 29 },
    {
      name: 'Hollowed Courtier',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.0, hitAt: 0.5, moveSpeed: 2.4, notice: 6 },
      race: Race.Human,
      element: Element.Occult,
      attackElement: Element.Occult,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 2,
  card: monsterCard('hollowedCourtier', 'Hollowed Courtier', 3, {
    fits: [ItemType.Accessory],
    describe: '+4% evasion.',
    modifiers: [{ stat: 'evasion', percent: 4 }],
  }),
  bestiary: {
    who: 'A Hollowed of the court, still in its ruff, bowing to a noble who is no longer there.',
    how: 'Only attacks. Each one that dies within 6 tiles of a Hollowed Noble feeds it, so use area damage away from the Noble, or kill the Noble first.',
  },
  icon: 'hollowed',
};

export default HOLLOWED_COURTIER;
