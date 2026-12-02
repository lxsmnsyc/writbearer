import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import { addLight, removeLight } from '../../../sim/light';
import type Sim from '../../../sim/sim';
import type { StatusDef } from '../../../sim/status';
import { Element, Race, Range } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';
import onBiteLanded from './hit';

// First numbers. fit-story tunes them.
const DIM_TIME = 3;
// 0.4 is 40% less light
const DIM_SHARE = 0.4;

/** The light a moth's bite took, for a few seconds. */
export const DIMMED: StatusDef = {
  id: 'dimmed',
  name: 'Dimmed',
  duration: DIM_TIME,
  immunity: 0,
  hostile: true,
  setup: (s) => ({
    start() {
      addLight(s.unit, 'carrionMoth', { percent: -DIM_SHARE });
    },
    stop() {
      removeLight(s.unit, 'carrionMoth');
    },
  }),
};

/** Sets a moth up: each bite that lands dims the light of whoever it bit. */
export function mothSteps(_unit: Unit, _template: unknown, sim: Sim): void {
  onBiteLanded(sim, 'carrionMoth', (bite, victim) => {
    victim.addStatus(DIMMED, bite, DIM_TIME);
  });
}

// A pale moth that comes in threes, drawn to the lantern. It flies, so melee
// mercs reach it only when it lands to bite.
// Phase 1, small: the Carrion Field.
const CARRION_MOTH: MonsterDef = {
  kind: 'carrionMoth',
  name: 'Carrion Moth',
  phase: 0,
  size: 'small',
  faction: 'blight',
  template: fixedStats(
    { hp: 70, attack: [14, 18], armor: 0, accuracy: 13, evasion: 11 },
    {
      name: 'Carrion Moth',
      range: Range.Melee,
      kit: { reach: 0.9, interval: 1, hitAt: 0.5, moveSpeed: 3, notice: 7 },
      race: Race.Insect,
      element: Element.Venom,
      hunt: Hunt.Bearer,
      flies: 'dive',
    },
  ),
  threat: 2,
  card: monsterCard('carrionMoth', 'Carrion Moth', 1, {
    fits: [ItemType.Accessory],
    describe: '+4% evasion.',
    modifiers: [{ stat: 'evasion', percent: 4 }],
  }),
  bestiary: {
    who: 'A pale moth that feeds on the dead and flies to any light.',
    how: 'Flies in threes toward the lantern. Melee mercs reach it only when it lands to bite. Each bite dims the bearer’s light for 3 seconds. Rangers and area damage answer it.',
  },
  icon: 'mite',
  steps: [mothSteps],
};

export default CARRION_MOTH;
