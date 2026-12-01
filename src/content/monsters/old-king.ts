import { Hunt } from '../../sim/ai';
import { Element, Race, Range } from '../../sim/types';
import type { Template } from '../jobs';
import { fixedStats } from './stats';

// The Old King's guard and dead. Stats are written for the phase of each
// one's encounter (doc 18, "Monster pairs"), inside its band for its size.
const OLD_KING = {
  // One of the Old King's dead. It goes for the bearer.
  // Phase 1, small: the Rim.
  hollowSoldier: fixedStats(
    { hp: 220, attack: [37, 43], armor: 30, accuracy: 13, evasion: 9 },
    {
      name: 'Hollow soldier',
      range: Range.Melee,
      kit: { reach: 1.2, interval: 1.3, hitAt: 0.6, moveSpeed: 2.0, notice: 5 },
      race: Race.Undead,
      hunt: Hunt.Bearer,
    },
  ),
  // A soldier of the Old King's guard with a long bow. It shoots from
  // behind its own and steps back from whoever comes close.
  // Phase 2, small: the Cliff Terraces.
  hollowArcher: fixedStats(
    { hp: 240, attack: [39, 43], armor: 15, accuracy: 24, evasion: 18 },
    {
      name: 'Hollow archer',
      range: Range.Ranged,
      kit: { reach: 6, interval: 1.8, hitAt: 0.7, moveSpeed: 1.9, notice: 6 },
      race: Race.Undead,
      hunt: Hunt.Nearest,
    },
  ),
  // A soldier of the Old King's guard behind a tower shield taller than it.
  // The shield takes most of every physical blow from the front, and it
  // turns slowly, so it is beaten from the side or behind, or with magic.
  // Phase 2, large: the Cliff Terraces.
  hollowShieldbearer: fixedStats(
    { hp: 900, attack: [67, 67], armor: 50, accuracy: 25, evasion: 14 },
    {
      name: 'Hollow Shieldbearer',
      range: Range.Melee,
      kit: { reach: 1.1, interval: 1.5, hitAt: 0.6, moveSpeed: 1.7, notice: 5, turn: 1.4 },
      modifiers: [
        { stat: 'blockChance', add: 100 },
        { stat: 'blockAmount', add: 80 },
      ],
      race: Race.Undead,
      hunt: Hunt.Nearest,
    },
  ),
  // A soldier of the Old King's guard with a curled horn instead of a spear.
  // When its pack wakes it runs for the nearest horn post, to blow it and
  // call a fresh pack. Lightly armored and quick, and weak once cornered.
  // Out of the pairs; written for phase 2, small, where the Siege Lines
  // keep the horn posts.
  hornBearer: fixedStats(
    { hp: 240, attack: [21, 25], armor: 10, accuracy: 21, evasion: 18 },
    {
      name: 'Horn-Bearer',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.4, hitAt: 0.6, moveSpeed: 2.6, notice: 5 },
      race: Race.Undead,
      hunt: Hunt.Nearest,
    },
  ),
  // A horn post: a pole with the guard's great horn on it. It does nothing,
  // and is there to be broken before a Horn-Bearer reaches it.
  // Phase 2, small, as the Horn-Bearer. Its attack is never used.
  hornPost: fixedStats(
    { hp: 330, attack: [19, 19], armor: 20, accuracy: 21, evasion: 14 },
    {
      name: 'Horn post',
      range: Range.Melee,
      kit: { reach: 0, interval: 99, hitAt: 0.5, moveSpeed: 0, notice: 0 },
      race: Race.Construct,
      hunt: Hunt.Nearest,
    },
  ),
  // One of the drowned townsfolk of the sunken capital, risen with the Old
  // King's guard. Slow and weak alone; it shambles at whoever is nearest.
  // Phase 1, small: the Burned Village.
  husk: fixedStats(
    { hp: 112, attack: [19, 23], armor: 0, accuracy: 10, evasion: 7 },
    {
      name: 'Husk',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.5, hitAt: 0.6, moveSpeed: 1.5, notice: 4 },
      race: Race.Undead,
      hunt: Hunt.Nearest,
    },
  ),
  // The last of the Old King's guard: a heavy, slow knight, pale and half
  // there. Spectral, so a plain blow loses a third of its force.
  // Phase 3, large: the Royal Crypts.
  revenantKnight: fixedStats(
    { hp: 1650, attack: [98, 106], armor: 92, accuracy: 38, evasion: 27 },
    {
      name: 'Revenant Knight',
      range: Range.Melee,
      kit: { reach: 1.3, interval: 1.8, hitAt: 0.6, moveSpeed: 1.4, notice: 5 },
      race: Race.Undead,
      element: Element.Spectral,
      elementLevel: 2,
      hunt: Hunt.Nearest,
    },
  ),
  // A golden statue of a guard. It stands still until the bearer passes
  // close, and neither stun nor fear takes hold of it (set up in guard-steps).
  // Phase 3, large: the Throne Halls.
  gildedEffigy: fixedStats(
    { hp: 2000, attack: [104, 112], armor: 98, accuracy: 37, evasion: 25 },
    {
      name: 'Gilded Effigy',
      range: Range.Melee,
      kit: { reach: 1.2, interval: 1.9, hitAt: 0.6, moveSpeed: 1.2, notice: 2.5 },
      race: Race.Construct,
      element: Element.Earth,
      hunt: Hunt.Nearest,
    },
  ),
} satisfies Record<string, Template>;

export default OLD_KING;
