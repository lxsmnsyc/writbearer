import { Hunt } from '../../sim/ai';
import { Element, Race, Range } from '../../sim/types';
import type { Template } from '../jobs';
import { BURST } from '../monster-skills';
import { fixedStats } from './stats';

// The Blight. Stats are written for the phase of each one's encounter
// (doc 18, "Monster pairs"), inside its band for its size.
const BLIGHT = {
  // A Blight mite: a crawler not yet grown. Quick, frail, and never alone.
  // Phase 1, small: the Blighted Wood. The Brood Mother lays the same.
  mite: fixedStats(
    { hp: 59, attack: [12, 15], armor: 0, accuracy: 10, evasion: 12 },
    {
      name: 'Mite',
      range: Range.Melee,
      kit: { reach: 0.8, interval: 0.9, hitAt: 0.45, moveSpeed: 2.8, notice: 4 },
      race: Race.Insect,
      element: Element.Venom,
      hunt: Hunt.Nearest,
    },
  ),
  // A Blight crawler. It bites whoever is closest.
  // Phase 2, small: the Chasm Bridges.
  crawler: fixedStats(
    { hp: 248, attack: [26, 30], armor: 10, accuracy: 21, evasion: 18 },
    {
      name: 'Crawler',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 0.8, hitAt: 0.5, moveSpeed: 2.6, notice: 5 },
      race: Race.Beast,
      element: Element.Venom,
      // Its bite builds up poison.
      attackElement: Element.Venom,
      hunt: Hunt.Nearest,
    },
  ),
  // A Blight bloat: a slow, swollen sac on legs. It walks into the party
  // and bursts in a cloud of Venom, shown on the ground first. Killed
  // before it bursts, it only pops.
  // Phase 1, small: the Drowned Fen.
  bloat: fixedStats(
    { hp: 133, attack: [30, 34], armor: 0, accuracy: 10, evasion: 7 },
    {
      name: 'Bloat',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 99, hitAt: 0.5, moveSpeed: 1.4, notice: 6 },
      race: Race.Insect,
      element: Element.Venom,
      attackElement: Element.Venom,
      hunt: Hunt.Bearer,
      skills: [BURST],
    },
  ),
} satisfies Record<string, Template>;

export default BLIGHT;
