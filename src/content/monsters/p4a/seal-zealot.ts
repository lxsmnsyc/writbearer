import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { Element, Race, Range } from '../../../sim/types';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// A zealot of the Church's last stand. It runs past the party at the bearer
// and only attacks.
// Phase 3, small: the Cathedral of the Seal.
const SEAL_ZEALOT: MonsterDef = {
  kind: 'sealZealot',
  name: 'Seal Zealot',
  phase: 2,
  size: 'small',
  faction: 'church',
  template: fixedStats(
    { hp: 240, attack: [44, 50], armor: 26, accuracy: 35, evasion: 31 },
    {
      name: 'Seal Zealot',
      range: Range.Melee,
      kit: { reach: 1.0, interval: 1.1, hitAt: 0.5, moveSpeed: 2.8, notice: 7 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Assassin,
    },
  ),
  threat: 2,
  card: monsterCard('sealZealot', 'Seal Zealot', 3, {
    fits: [ItemType.Shield],
    describe: '+8 resistance.',
    modifiers: [{ stat: 'resistance', add: 8 }],
  }),
  bestiary: {
    who: 'A zealot of the Church’s last stand, with the seal on a cord at its neck.',
    how: 'Runs past the party at the bearer, and only attacks. Radiant, so holy attacks cannot hurt it. Guard stance and Intercept hold it off the bearer.',
  },
  icon: 'penitent',
};

export default SEAL_ZEALOT;
