import { CONTROL_STATUSES, type ItemBase } from '../../sim/item';
import { Category } from '../../sim/stats';
import { DamageKind, Range } from '../../sim/types';
import {
  ARC,
  BASH,
  BRIAR_RETURN,
  CLEAVE,
  ECHO,
  HEX_MARK,
  LANTERN_LIGHT,
  LAST_OATH,
  MAIM,
  REWIND,
  SNARE,
  STAND_FAST_ABILITY,
  TOLL,
  WAR_CADENCE,
  WELLSPRING,
} from '../item-abilities';
import {
  BLOODSTONE,
  HAWK_LENS,
  INK_STONE,
  IRON_PLATE,
  LUCKY_COIN,
  MANA_CRYSTAL,
  MENDING_MOSS,
  QUICK_GLOVES,
  SAGES_PEARL,
  WHETSTONE,
} from './components';
import { finished } from './make';
import {
  BLADE_RING,
  CHAPEL_BELL,
  FOCUS_STONE,
  KILLERS_EDGE,
  MARKSMANS_LENS,
  PRAYER_LOCKET,
  SCHOLARS_LOCKET,
  SEERS_LENS,
  SHADOW_VEIL,
  SNARE_CORD,
  SPIKED_PLATE,
  VITAL_CHARM,
  WARD_MANTLE,
} from './pairs';

// Tier 3: an exact pair and component plus 200, the parts' stats, a strong
// hidden stat in place of the pair's light one, and one ability (items-v2).
// 600 gold each, 3 per role.

// Support

// Heals the wearer casts +25%; Echo
export const HYMNAL = finished(
  'hymnal',
  'Hymnal',
  [CHAPEL_BELL, MENDING_MOSS],
  ['support'],
  { heal: 'dealt', percent: 25 },
  ECHO,
);
// Heals received +10%; Lantern Light
export const PILGRIMS_LANTERN = finished(
  'pilgrimsLantern',
  "Pilgrim's Lantern",
  [VITAL_CHARM, SAGES_PEARL],
  ['support'],
  { heal: 'taken', percent: 10 },
  LANTERN_LIGHT,
);
// Spells cost 5% less mana; Toll
export const SANCTUARY_BELL = finished(
  'sanctuaryBell',
  'Sanctuary Bell',
  [PRAYER_LOCKET, BLOODSTONE],
  ['support'],
  { stat: 'manaCostCut', add: 5 },
  TOLL,
);

// Damage

// Lifesteal 15%; Cleave
export const REAVERS_FANG = finished(
  'reaversFang',
  "Reaver's Fang",
  [BLADE_RING, WHETSTONE],
  ['damage'],
  { stat: 'lifesteal', add: 15 },
  CLEAVE,
);
// Crit damage +40% (x1.8 in place of x1.4); Bash
export const EXECUTIONERS_EDGE = finished(
  'executionersEdge',
  "Executioner's Edge",
  [KILLERS_EDGE, LUCKY_COIN],
  ['damage'],
  { stat: 'critDamage', add: 40 },
  BASH,
);
// Ranged damage +8%; War Cadence
export const WAR_HORN = finished(
  'warHorn',
  'War Horn',
  [MARKSMANS_LENS, QUICK_GLOVES],
  ['damage'],
  { amplify: Category.AttackRange, key: Range.Ranged, percent: 8 },
  WAR_CADENCE,
);

// Tank

// Takes 10% less physical damage; Briar Return
export const BRIAR_PLATE = finished(
  'briarPlate',
  'Briar Plate',
  [SPIKED_PLATE, IRON_PLATE],
  ['tank'],
  { reduce: Category.Kind, key: DamageKind.Physical, percent: 10 },
  BRIAR_RETURN,
);
// Health regeneration +200%; Last Oath
export const OATH_RING = finished(
  'oathRing',
  'Oath Ring',
  [VITAL_CHARM, BLOODSTONE],
  ['tank'],
  { stat: 'hpRegenAmp', add: 200 },
  LAST_OATH,
);
// Control statuses build up on the wearer at 0.8 times the rate; Stand Fast
export const BASTION_SHIELD = finished(
  'bastionShield',
  'Bastion Shield',
  [WARD_MANTLE, IRON_PLATE],
  ['tank'],
  { buildupTaken: CONTROL_STATUSES, factor: 0.8 },
  STAND_FAST_ABILITY,
);

// Caster

// Magical damage +15% (spell amp); Arc
export const SORCERERS_CROWN = finished(
  'sorcerersCrown',
  "Sorcerer's Crown",
  [SCHOLARS_LOCKET, INK_STONE],
  ['caster'],
  { amplify: Category.Kind, key: DamageKind.Magical, percent: 15 },
  ARC,
);
// Cooldowns 20% shorter; Rewind
export const HOURGLASS = finished(
  'hourglass',
  'Hourglass',
  [FOCUS_STONE, MANA_CRYSTAL],
  ['caster'],
  { stat: 'cooldownCut', add: 20 },
  REWIND,
);
// No hidden stat; Wellspring
export const MANA_FONT = finished(
  'manaFont',
  'Mana Font',
  [PRAYER_LOCKET, SAGES_PEARL],
  ['caster'],
  null,
  WELLSPRING,
);

// Control

// Control statuses from the wearer last 1.5 s longer; Maim
export const BINDERS_CHAIN = finished(
  'bindersChain',
  "Binder's Chain",
  [SNARE_CORD, HAWK_LENS],
  ['control'],
  { statusTime: CONTROL_STATUSES, add: 1.5 },
  MAIM,
);
// Control statuses from the wearer build up 30% faster; Hex Mark
export const HEXING_LENS = finished(
  'hexingLens',
  'Hexing Lens',
  [SEERS_LENS, INK_STONE],
  ['control'],
  { buildupDealt: CONTROL_STATUSES, percent: 30 },
  HEX_MARK,
);
// Takes 5% less magical damage; Snare
export const BINDING_BOLAS = finished(
  'bindingBolas',
  'Binding Bolas',
  [SHADOW_VEIL, HAWK_LENS],
  ['control'],
  { reduce: Category.Kind, key: DamageKind.Magical, percent: 5 },
  SNARE,
);

/** The 15 finished items, 3 per role, in the contract's order. */
export const FINISHED: readonly ItemBase[] = [
  HYMNAL,
  PILGRIMS_LANTERN,
  SANCTUARY_BELL,
  REAVERS_FANG,
  EXECUTIONERS_EDGE,
  WAR_HORN,
  BRIAR_PLATE,
  OATH_RING,
  BASTION_SHIELD,
  SORCERERS_CROWN,
  HOURGLASS,
  MANA_FONT,
  BINDERS_CHAIN,
  HEXING_LENS,
  BINDING_BOLAS,
];
