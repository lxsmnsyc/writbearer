// The 44 monsters of doc 18 not built today, and the Siege Captain's banner, by the group file that fills them.
export const PAIR_KINDS = [
  // p1a
  'gibbetKeeper',
  'rotwood',
  'drownedWailer',
  'chainWarden',
  // p1b
  'graveGorger',
  'carrionMoth',
  'titheBailiff',
  'drownedMiller',
  'weirLeech',
  // p2a
  'riftVulture',
  'siegeCaptain',
  'hollowPikeman',
  'boneThrall',
  'blightMound',
  'seamGrub',
  // The Siege Captain's banner, a post that breaks like a horn post
  'warBanner',
  // p2b
  'kilnBrute',
  'emberHusk',
  'beaconKeeper',
  'hollowRunner',
  'pyreMonk',
  'gravedigger',
  // The Beacon Keeper's beacon, a post that breaks like a horn post
  'beacon',
  // p3a
  'bilgeRat',
  'chainAcolyte',
  'hollowHalberdier',
  'hollowCrossbowman',
  // p3b
  'drownedDiver',
  'cisternEel',
  'inquisitor',
  'scribe',
  'hollowedButcher',
  'hollowedUrchin',
  // p4a
  'hollowedNoble',
  'hollowedCourtier',
  'royalGuardsman',
  'censerBearer',
  'sealZealot',
  'cryptShade',
  // p4b
  'kennelBeast',
  'hollowedHound',
  'royalArmorer',
  'hollowSquire',
  'reliquaryBearer',
  'chorister',
  // moth
  'crownMoth',
] as const;

export type PairKind = (typeof PAIR_KINDS)[number];

const PAIR_SET: ReadonlySet<string> = new Set(PAIR_KINDS);

/** Whether a string is one of the 44 new kinds, built or not. */
export const isPairKind = (kind: string): kind is PairKind => PAIR_SET.has(kind);
