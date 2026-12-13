import { CONTROL_STATUSES, type ItemBase } from '../../sim/item';
import { Category } from '../../sim/stats';
import { DamageKind, Range } from '../../sim/types';
import {
  BLOODSTONE,
  FEATHER_BAND,
  HAWK_LENS,
  INK_STONE,
  IRON_PLATE,
  LUCKY_COIN,
  MANA_CRYSTAL,
  MENDING_MOSS,
  QUICK_GLOVES,
  SAGES_PEARL,
  WARDING_CLOTH,
  WHETSTONE,
} from './components';
import { pair } from './make';

// Tier 2: two exact components plus 100, both stats and a light hidden stat
// (items-v2). 300 gold each.

// Heals received +10%
export const VITAL_CHARM = pair(
  'vitalCharm',
  'Vital Charm',
  [BLOODSTONE, MENDING_MOSS],
  ['support', 'tank'],
  { heal: 'taken', percent: 10 },
);
// Heals the wearer casts +10%
export const CHAPEL_BELL = pair(
  'chapelBell',
  'Chapel Bell',
  [MENDING_MOSS, SAGES_PEARL],
  ['support'],
  { heal: 'dealt', percent: 10 },
);
// Spells cost 5% less mana
export const PRAYER_LOCKET = pair(
  'prayerLocket',
  'Prayer Locket',
  [MANA_CRYSTAL, SAGES_PEARL],
  ['support', 'caster'],
  { stat: 'manaCostCut', add: 5 },
);
// Takes 5% less physical damage
export const SPIKED_PLATE = pair(
  'spikedPlate',
  'Spiked Plate',
  [IRON_PLATE, BLOODSTONE],
  ['tank'],
  {
    reduce: Category.Kind,
    key: DamageKind.Physical,
    percent: 5,
  },
);
// Control statuses build up on the wearer at 0.9 times the rate
export const WARD_MANTLE = pair(
  'wardMantle',
  'Ward Mantle',
  [IRON_PLATE, WARDING_CLOTH],
  ['tank'],
  {
    buildupTaken: CONTROL_STATUSES,
    factor: 0.9,
  },
);
// Takes 5% less magical damage
export const SHADOW_VEIL = pair(
  'shadowVeil',
  'Shadow Veil',
  [FEATHER_BAND, WARDING_CLOTH],
  ['tank', 'control'],
  { reduce: Category.Kind, key: DamageKind.Magical, percent: 5 },
);
// Lifesteal 5%
export const BLADE_RING = pair('bladeRing', 'Blade Ring', [WHETSTONE, QUICK_GLOVES], ['damage'], {
  stat: 'lifesteal',
  add: 5,
});
// Crit damage +15%
export const KILLERS_EDGE = pair(
  'killersEdge',
  "Killer's Edge",
  [WHETSTONE, LUCKY_COIN],
  ['damage'],
  { stat: 'critDamage', add: 15 },
);
// Ranged damage +8%
export const MARKSMANS_LENS = pair(
  'marksmansLens',
  "Marksman's Lens",
  [HAWK_LENS, LUCKY_COIN],
  ['damage'],
  { amplify: Category.AttackRange, key: Range.Ranged, percent: 8 },
);
// Cooldowns 5% shorter
export const FOCUS_STONE = pair(
  'focusStone',
  'Focus Stone',
  [INK_STONE, MANA_CRYSTAL],
  ['caster'],
  { stat: 'cooldownCut', add: 5 },
);
// Magical damage +5%
export const SCHOLARS_LOCKET = pair(
  'scholarsLocket',
  "Scholar's Locket",
  [INK_STONE, SAGES_PEARL],
  ['caster'],
  { amplify: Category.Kind, key: DamageKind.Magical, percent: 5 },
);
// Control statuses from the wearer build up 10% faster
export const SEERS_LENS = pair(
  'seersLens',
  "Seer's Lens",
  [HAWK_LENS, INK_STONE],
  ['control', 'caster'],
  { buildupDealt: CONTROL_STATUSES, percent: 10 },
);
// Control statuses from the wearer last 0.5 s longer
export const SNARE_CORD = pair(
  'snareCord',
  'Snare Cord',
  [HAWK_LENS, QUICK_GLOVES],
  ['control', 'damage'],
  { statusTime: CONTROL_STATUSES, add: 0.5 },
);

/** The 13 pairs, in the contract's order. */
export const PAIRS: readonly ItemBase[] = [
  VITAL_CHARM,
  CHAPEL_BELL,
  PRAYER_LOCKET,
  SPIKED_PLATE,
  WARD_MANTLE,
  SHADOW_VEIL,
  BLADE_RING,
  KILLERS_EDGE,
  MARKSMANS_LENS,
  FOCUS_STONE,
  SCHOLARS_LOCKET,
  SEERS_LENS,
  SNARE_CORD,
];
