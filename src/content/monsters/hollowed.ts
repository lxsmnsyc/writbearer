import { Hunt } from '../../sim/ai';
import { Element, Race, Range } from '../../sim/types';
import type { Template } from '../jobs';
import { fixedStats } from './stats';

// The Hollowed beyond the first: the ones who whisper and the ones who hide.
const HOLLOWED = {
  // A Hollowed that follows the others and murmurs. Frail, and it keeps
  // behind them; the dread builds up in anyone within 4 tiles of it (set up
  // in dread-steps).
  // Phase 3, large: the Hollowed Warrens.
  whisperer: fixedStats(
    { hp: 1350, attack: [92, 92], armor: 70, accuracy: 36, evasion: 25 },
    {
      name: 'Whisperer',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.5, hitAt: 0.6, moveSpeed: 2.2, notice: 6 },
      race: Race.Human,
      element: Element.Occult,
      hunt: Hunt.Support,
    },
  ),
  // A Hollowed in a hood with long claws. It starts hidden and stalks the
  // bearer, strikes from 2 tiles and vanishes again (set up in dread-steps,
  // driven by ai/skulker).
  // Phase 3, large: the Dark Gardens.
  skulker: fixedStats(
    { hp: 1350, attack: [92, 92], armor: 90, accuracy: 36, evasion: 26 },
    {
      name: 'Skulker',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 0.8, hitAt: 0.45, moveSpeed: 3.4, notice: 8 },
      race: Race.Human,
      element: Element.Occult,
      attackElement: Element.Occult,
      hunt: Hunt.Assassin,
    },
  ),
} satisfies Record<string, Template>;

export default HOLLOWED;
