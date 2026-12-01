import { Hunt } from '../../sim/ai';
import { Element, Race, Range, Rank } from '../../sim/types';
import { fixedStats } from '../monsters/stats';

// The four built bosses' templates, written for their phase's boss band
// (doc 18 "Bosses"). A boss has no level: these numbers are what it spawns
// with. MONSTERS (`monsters/table.ts`) lists them under their ids.
//
// Worked example for the bb-* nodes: pick the phase's band, set health,
// attack, armor, accuracy and evasion inside it with `fixedStats`, and put the
// rest (kit, race, element, hunt) beside them. A boss with a flock or split
// health sits low on health. A heavily armored one sits low on health and high
// on armor. Accuracy and evasion are one number per phase.
//
//   Phase 1: health 2800 to 4700, attack 43 to 62, armor 20 to 70, accuracy 19, evasion 11
//   Phase 2: health 5600 to 8400, attack 67 to 95, armor 40 to 100, accuracy 29, evasion 21
//
// A moved boss takes its new phase's row, so the Drowned Choir (phase 1) and the
// Usurper (phase 2) are written inside these rows. Phase 3 has no boss.

// Phase 1: a Blight crawler grown huge, swollen with eggs. Slow, and she lays
// mites. Her skill and her frenzy are set up in brood.ts.
const BROOD_MOTHER = fixedStats(
  { hp: 4400, attack: [50, 60], armor: 45, accuracy: 19, evasion: 11, mana: 120 },
  {
    name: 'Brood Mother',
    range: Range.Melee,
    kit: { reach: 1.8, interval: 1.5, hitAt: 0.5, moveSpeed: 1.5, notice: 6 },
    race: Race.Insect,
    rank: Rank.Boss,
    element: Element.Venom,
    attackElement: Element.Venom,
    hunt: Hunt.Nearest,
  },
);

// Phase 1: the head of the Penitents who keep the seal. She keeps back, calls
// her flock and sanctifies it, so her health sits low in the band.
const ABBESS = fixedStats(
  { hp: 3300, attack: [45, 55], armor: 25, accuracy: 19, evasion: 11, mana: 240 },
  {
    name: 'The Abbess',
    range: Range.Melee,
    kit: { reach: 1.0, interval: 1.4, hitAt: 0.6, moveSpeed: 2.0, notice: 6 },
    race: Race.Human,
    rank: Rank.Boss,
    element: Element.Radiant,
    hunt: Hunt.Support,
  },
);

// Phase 2: the Old King's captain, holding the road down. Heavy armor, so
// his health sits low and his armor high.
const GATEKEEPER = fixedStats(
  { hp: 6000, attack: [70, 85], armor: 95, accuracy: 29, evasion: 21, mana: 60 },
  {
    name: 'The Gatekeeper',
    range: Range.Melee,
    kit: { reach: 1.6, interval: 1.8, hitAt: 0.6, moveSpeed: 1.7, notice: 6 },
    race: Race.Undead,
    rank: Rank.Boss,
    hunt: Hunt.Nearest,
  },
);

// Parked: in no pool and on no phase row, so these numbers are the old phase 3
// ones and stay as they were until a phase fits her. A saint of the Church who
// listened too long.
const HOLLOWED_SAINT = fixedStats(
  { hp: 7200, attack: [76, 92], armor: 70, accuracy: 32, evasion: 24 },
  {
    name: 'The Hollowed Saint',
    range: Range.Melee,
    kit: { reach: 1.2, interval: 1.1, hitAt: 0.45, moveSpeed: 2.8, notice: 6 },
    race: Race.Human,
    rank: Rank.Boss,
    element: Element.Occult,
    attackElement: Element.Occult,
    hunt: Hunt.Assassin,
  },
);

const BOSS_TEMPLATES = {
  broodMother: BROOD_MOTHER,
  abbess: ABBESS,
  gatekeeper: GATEKEEPER,
  hollowedSaint: HOLLOWED_SAINT,
};

export default BOSS_TEMPLATES;
