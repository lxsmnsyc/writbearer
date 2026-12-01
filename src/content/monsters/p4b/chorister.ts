import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { type Skill, Targeting } from '../../../sim/skill';
import { Element, Race, Range, Side } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
const HYMN_COOLDOWN = 3;
// Share of the patient's max health
const HYMN_SHARE = 0.03;
const HYMN_REACH = 8;

// The nearest other monster in reach that is hurt
function pickPatient(u: Unit): Unit | null {
  let best: Unit | null = null;
  let bestD = HYMN_REACH;
  for (const m of u.sim.living(Side.Monster)) {
    const d = u.distanceTo(m);
    if (m !== u && m.hp < m.derived.maxHp && d <= bestD) {
      best = m;
      bestD = d;
    }
  }
  return best;
}

/** Chorister. Every 3 seconds it heals the nearest hurt monster by 3% of its health. */
export const HYMN: Skill = {
  id: 'choristerHymn',
  name: 'Hymn',
  describe: () =>
    `Every ${HYMN_COOLDOWN} seconds heals the nearest monster ${HYMN_SHARE * 100}% of its health.`,
  cost: 0,
  cooldown: HYMN_COOLDOWN,
  windup: 0.3,
  recovery: 0.2,
  targeting: Targeting.Self,
  mends: true,
  wants(u) {
    return pickPatient(u) !== null;
  },
  elite() {
    return false;
  },
  release(u) {
    // Step 1: pick the nearest hurt monster
    const m = pickPatient(u);
    if (!m) {
      return;
    }
    // Step 2: heal it by a share of its max health
    u.heal(m, m.derived.maxHp * HYMN_SHARE);
  },
};

// A singer of the Church's choir, a candle in hand.
// Phase 3, small: the Reliquary.
const CHORISTER: MonsterDef = {
  kind: 'chorister',
  name: 'Chorister',
  phase: 2,
  size: 'small',
  faction: 'church',
  template: fixedStats(
    { hp: 260, attack: [30, 36], armor: 26, accuracy: 33, evasion: 27 },
    {
      name: 'Chorister',
      range: Range.Melee,
      kit: { reach: 1.1, interval: 1.6, hitAt: 0.55, moveSpeed: 1.9, notice: 6 },
      race: Race.Human,
      element: Element.Radiant,
      hunt: Hunt.Nearest,
      skills: [HYMN],
    },
  ),
  threat: 2,
  card: monsterCard('chorister', 'Chorister', 3, {
    fits: [ItemType.Accessory],
    describe: '+5 WIL.',
    modifiers: [{ base: 'wil', add: 5 }],
  }),
  bestiary: {
    who: 'A singer of the Church’s choir, walking with the relics and a candle in hand.',
    how: 'Every 3 seconds it heals the nearest monster 3% of its health. Kill the choir first with area damage, or the Casters priority.',
  },
  icon: 'penitent',
};

export default CHORISTER;
