import { Hunt } from '../../sim/ai';
import { Element, Race, Range, Rank } from '../../sim/types';
import type { Template } from '../jobs';
import { fixedStats } from './stats';

// What the bearer carried down.
const CREDITOR = {
  // The Creditor, woken in the bearer's body when the seal breaks. Doc 18
  // "The Creditor" fixes its stats, whatever the tomb's index. Its souls and
  // its skill are set up in creditor.ts.
  creditor: fixedStats(
    { hp: 12000, attack: [80, 95], armor: 60, accuracy: 40, evasion: 32, mana: 200 },
    {
      name: 'The Creditor',
      range: Range.Melee,
      kit: { reach: 1.5, interval: 1.2, hitAt: 0.5, moveSpeed: 2.2, notice: 20 },
      race: Race.Human,
      rank: Rank.Boss,
      element: Element.Occult,
      attackElement: Element.Occult,
      hunt: Hunt.Nearest,
    },
  ),
} satisfies Record<string, Template>;

export default CREDITOR;
