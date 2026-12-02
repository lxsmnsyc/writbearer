import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Element, Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A pale grub of the rock. It only attacks. The Blight Mound buds them.
// Phase 2, small: the Blight Seam.
const SEAM_GRUB: MonsterDef = {
  kind: 'seamGrub',
  name: 'Seam Grub',
  phase: 1,
  size: 'small',
  faction: 'blight',
  template: fixedStats(
    { hp: 110, attack: [22, 26], armor: 10, accuracy: 22, evasion: 16 },
    {
      name: 'Seam Grub',
      range: Range.Melee,
      kit: { reach: 0.9, interval: 0.9, hitAt: 0.45, moveSpeed: 2.6, notice: 4 },
      race: Race.Insect,
      element: Element.Venom,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 1,
  card: monsterCard('seamGrub', 'Seam Grub', 2, {
    fits: [ItemType.Accessory],
    describe: '+4% evasion.',
    modifiers: [{ stat: 'evasion', percent: 4 }],
  }),
  bestiary: {
    who: 'A pale grub that lives in the Blight seams of the rock.',
    how: 'Only attacks. The Blight Mound buds a new one every 4 seconds. Area damage answers them, and breaking the Mound stops them.',
  },
  icon: 'mite',
};

export default SEAM_GRUB;
