import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import type Sim from '../../../sim/sim';
import { BLIND } from '../../../sim/statuses';
import { Race, Range } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import onBiteLanded from '../p1b/hit';
import { fixedStats } from '../stats';

// First numbers. fit-story tunes them.
const BLIND_TIME = 1;

/** Sets a scribe up: each ink throw that lands Blinds whoever it hit. */
export function scribeSteps(_unit: Unit, _template: unknown, sim: Sim): void {
  // Applied directly, not as buildup, so DEX does not resist it
  onBiteLanded(sim, 'scribe', (scribe, victim) => {
    victim.addStatus(BLIND, scribe, BLIND_TIME);
  });
}

// A copyist of the scriptorium, an ink pot at the belt and a quill in hand.
// Phase 3, small: the Scriptorium.
const SCRIBE: MonsterDef = {
  kind: 'scribe',
  name: 'Scribe',
  phase: 2,
  size: 'small',
  faction: 'church',
  template: fixedStats(
    { hp: 170, attack: [30, 36], armor: 22, accuracy: 35, evasion: 27 },
    {
      name: 'Scribe',
      range: Range.Ranged,
      kit: { reach: 5, interval: 1.8, hitAt: 0.55, moveSpeed: 1.8, notice: 6 },
      race: Race.Human,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 2,
  card: monsterCard('scribe', 'Scribe', 3, {
    fits: [ItemType.Accessory],
    describe: '+5% accuracy.',
    modifiers: [{ stat: 'accuracy', percent: 5 }],
  }),
  bestiary: {
    who: 'A copyist of the scriptorium who throws ink at what it cannot copy.',
    how: 'Throws ink from 5 tiles. A hit Blinds for 1 second, and a blinded merc misses more. It has few hit points: close in on it.',
  },
  icon: 'penitent',
  steps: [scribeSteps],
};

export default SCRIBE;
