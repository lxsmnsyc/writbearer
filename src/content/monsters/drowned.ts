import { Hunt } from '../../sim/ai';
import { Element, Race, Range } from '../../sim/types';
import type { Template } from '../jobs';
import { fixedStats } from './stats';

// The drowned of the Undercroft.
const DROWNED = {
  // A cracked bell hung in the flooded hall. It never moves and never
  // strikes: while other monsters stand near it, it rings Dread across a wide
  // area (set up in dread-steps).
  // Phase 3, large: the Flooded Cellars. Its attack is never used.
  drownedBell: fixedStats(
    { hp: 1500, attack: [92, 92], armor: 78, accuracy: 36, evasion: 25 },
    {
      name: 'Drowned Bell',
      range: Range.Melee,
      kit: { reach: 0, interval: 99, hitAt: 0.5, moveSpeed: 0, notice: 6 },
      race: Race.Construct,
      element: Element.Spectral,
      hunt: Hunt.Nearest,
    },
  ),
} satisfies Record<string, Template>;

export default DROWNED;
