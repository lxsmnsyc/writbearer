// Area effects of doc 18: names and texts only. The area-effects node builds
// their behavior in its own modules. Numbers are first guesses.

export type AreaEffectId =
  // On every enemy
  | 'brutal'
  | 'quick'
  | 'armored'
  | 'warded'
  | 'enraged'
  | 'venomous'
  | 'vampiric'
  | 'thorns'
  | 'manaBurn'
  | 'enchanted'
  | 'multishot'
  | 'unshaken'
  | 'mending'
  | 'crowded'
  // On large monsters only
  | 'deathBurst'
  | 'lastCall'
  | 'martyr'
  | 'shielded'
  | 'bound'
  | 'teleport';

/** The 14 effects that work on every enemy of an area. */
export const EVERY_ENEMY_EFFECTS: readonly AreaEffectId[] = [
  'brutal',
  'quick',
  'armored',
  'warded',
  'enraged',
  'venomous',
  'vampiric',
  'thorns',
  'manaBurn',
  'enchanted',
  'multishot',
  'unshaken',
  'mending',
  'crowded',
];

/** The 6 effects that work on large monsters only. */
export const LARGE_ONLY_EFFECTS: readonly AreaEffectId[] = [
  'deathBurst',
  'lastCall',
  'martyr',
  'shielded',
  'bound',
  'teleport',
];

export const AREA_EFFECT_NAME: Record<AreaEffectId, string> = {
  brutal: 'Brutal',
  quick: 'Quick',
  armored: 'Armored',
  warded: 'Warded',
  enraged: 'Enraged',
  venomous: 'Venomous',
  vampiric: 'Vampiric',
  thorns: 'Thorns',
  manaBurn: 'Mana Burn',
  enchanted: 'Enchanted',
  multishot: 'Multishot',
  unshaken: 'Unshaken',
  mending: 'Mending',
  crowded: 'Crowded',
  deathBurst: 'Death Burst',
  lastCall: 'Last Call',
  martyr: 'Martyr',
  shielded: 'Shielded',
  bound: 'Bound',
  teleport: 'Teleport',
};

export const AREA_EFFECT_TEXT: Record<AreaEffectId, string> = {
  brutal: 'Enemies deal 30% more damage.',
  quick: 'Enemies move 35% faster.',
  armored: 'Enemies have 15 more armor.',
  warded: 'Enemies take 30% less damage from spells.',
  enraged: 'Below half health, enemies attack 50% faster.',
  venomous: "Enemies' hits Poison. Poison cuts healing.",
  vampiric: 'Enemies heal 15% of the damage they deal.',
  thorns: 'Enemies throw back 10% of melee damage.',
  manaBurn: "Enemies' hits drain mana equal to a quarter of the damage.",
  enchanted:
    "The area rolls one element, Fire, Frost or Storm. Enemies' hits add 20% of their damage as that element, with its status.",
  multishot: 'Ranged enemies loose 1 more shot at once.',
  unshaken: 'Stuns, snares, fear and knockback last half as long on enemies.',
  mending: 'An enemy not hit for 3 seconds heals 2% of its health a second.',
  crowded: 'Every swarm and wave holds 25% more small monsters.',
  deathBurst:
    'A large monster bursts as it dies, in a 2.5 tile circle shown for 1 second, for 15% of health.',
  lastCall:
    'A large monster calls 3 of its small monsters at once when it falls below half health.',
  martyr:
    'When a large monster dies, small monsters within 6 tiles heal 30% of their health and deal 20% more damage for 10 seconds.',
  shielded:
    'A large monster carries a ward of 25% of its health that takes damage first and refills after 5 seconds unhit.',
  bound: "The area's large monsters share their health: a hit on one hurts all.",
  teleport:
    'A large monster blinks beside a merc every 6 seconds. The landing shows for 0.8 seconds first.',
};
