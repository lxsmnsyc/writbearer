import { Hunt } from '../../sim/ai';
import { Element, Race, Range } from '../../sim/types';
import type { Template } from '../jobs';
import { HYMN } from '../monster-skills';
import { fixedStats } from './stats';

// The Church's Penitents and their keepers. Stats are written for the phase
// of each one's encounter (doc 18, "Monster pairs"), inside its band for its
// size.
const CHURCH = {
  // A Penitent with a sling. It keeps well back and slings stones at the
  // bearer. Radiant, as the Church's keepers are.
  // Phase 1, small: the Pilgrim Road.
  penitentSlinger: fixedStats(
    { hp: 116, attack: [31, 35], armor: 0, accuracy: 17, evasion: 12 },
    {
      name: 'Penitent slinger',
      range: Range.Ranged,
      kit: { reach: 6, interval: 1.5, hitAt: 0.6, moveSpeed: 2.6, notice: 6 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Bearer,
    },
  ),
  // A Penitent of the Church, keeping the seal with a knife. Fast and fragile,
  // and it wants the bearer. Radiant, so holy attacks cannot hurt it.
  // Phase 3, small: the Cloister.
  penitent: fixedStats(
    { hp: 260, attack: [26, 30], armor: 20, accuracy: 30, evasion: 24 },
    {
      name: 'Penitent',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.0, hitAt: 0.55, moveSpeed: 2.4, notice: 6 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Bearer,
    },
  ),
  // A Penitent who leads the rites in song. It keeps behind the others and
  // mends them with a long hymn.
  // Phase 1, large: the Pilgrim Road. Its mana pays for five hymns.
  cantor: fixedStats(
    { hp: 500, attack: [40, 44], armor: 30, accuracy: 14, evasion: 8, mana: 110 },
    {
      name: 'Penitent Cantor',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.4, hitAt: 0.6, moveSpeed: 2.1, notice: 5 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Support,
      skills: [HYMN],
    },
  ),
  // A Penitent who listened too long to the whispers. It lopes past anyone
  // in its way to claw at the bearer, and its touch is Occult: dread builds
  // up in whoever it strikes.
  // Phase 3, small: the Hollowed Warrens.
  hollowed: fixedStats(
    { hp: 357, attack: [31, 36], armor: 20, accuracy: 30, evasion: 24 },
    {
      name: 'Hollowed',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 0.75, hitAt: 0.45, moveSpeed: 3.0, notice: 7 },
      race: Race.Human,
      element: Element.Occult,
      attackElement: Element.Occult,
      hunt: Hunt.Assassin,
    },
  ),
  // The Undercroft's priest of bones. It keeps behind the others and raises
  // the fallen as husks. Radiant, as the Church's keepers are.
  // Phase 2, large: the Necropolis.
  ossuaryPriest: fixedStats(
    { hp: 750, attack: [55, 58], armor: 50, accuracy: 21, evasion: 14 },
    {
      name: 'Ossuary Priest',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.4, hitAt: 0.6, moveSpeed: 2.1, notice: 5 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Support,
    },
  ),
  // A Penitent who collects the Church's due. Fast, with a sack on its back:
  // it takes an item from the pack and runs for the way out.
  // Phase 1, small: the Tithe Barn.
  titheTaker: fixedStats(
    { hp: 125, attack: [22, 26], armor: 0, accuracy: 15, evasion: 12 },
    {
      name: 'Tithe-Taker',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.0, hitAt: 0.55, moveSpeed: 2.9, notice: 7 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Bearer,
    },
  ),
  // A Penitent who hears confessions with a chain. Its blows take what a
  // merc holds, the weapon first.
  // Phase 3, large: the Sunken Streets.
  confessor: fixedStats(
    { hp: 1000, attack: [68, 72], armor: 70, accuracy: 30, evasion: 20 },
    {
      name: 'Confessor',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.1, hitAt: 0.55, moveSpeed: 2.2, notice: 6 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Bearer,
    },
  ),
  // A Penitent who scourges itself. The more it is hurt, the harder it hits,
  // and its lash opens wounds.
  // Phase 3, large: the Cloister.
  flagellant: fixedStats(
    { hp: 1000, attack: [68, 74], armor: 70, accuracy: 30, evasion: 20 },
    {
      name: 'Flagellant',
      range: Range.Melee,
      kit: { reach: 1.2, interval: 1.0, hitAt: 0.5, moveSpeed: 2.4, notice: 6 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Bearer,
    },
  ),
} satisfies Record<string, Template>;

export default CHURCH;
