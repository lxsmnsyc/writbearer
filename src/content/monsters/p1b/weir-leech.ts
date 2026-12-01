import { Hunt } from '../../../sim/ai';
import { ItemType } from '../../../sim/item';
import type Sim from '../../../sim/sim';
import type { StatusDef } from '../../../sim/status';
import { Element, Race, Range } from '../../../sim/types';
import type Unit from '../../../sim/unit';
import monsterCard from '../defs/card';
import type { MonsterDef } from '../defs/types';
import { fixedStats } from '../stats';
import onBiteLanded from './hit';

// First numbers. fit-story tunes them.
const SLOW_TIME = 2;
// Move speed is multiplied by this: 0.8 is 20% slower
const SLOW_SPEED = 0.8;

/** A leech's hold: the bitten merc moves 20% slower for 2 seconds. */
export const LEECHED: StatusDef = {
  id: 'leeched',
  name: 'Leeched',
  duration: SLOW_TIME,
  immunity: 0,
  hostile: true,
  slow: SLOW_SPEED,
};

/** Sets a leech up: each bite that lands slows whoever it bit. */
export function leechSteps(_unit: Unit, _template: unknown, sim: Sim): void {
  onBiteLanded(sim, 'weirLeech', (bite, victim) => {
    victim.addStatus(LEECHED, bite, SLOW_TIME);
  });
}

// A long, flat leech of the mill race. It swims in the shallows and hangs on.
// Phase 1, small: the Mill Weir.
const WEIR_LEECH: MonsterDef = {
  kind: 'weirLeech',
  name: 'Weir Leech',
  phase: 0,
  size: 'small',
  faction: 'drowned',
  template: fixedStats(
    { hp: 90, attack: [16, 20], armor: 0, accuracy: 12, evasion: 7 },
    {
      name: 'Weir Leech',
      range: Range.Melee,
      kit: { reach: 0.9, interval: 1, hitAt: 0.5, moveSpeed: 2.4, notice: 5 },
      race: Race.Beast,
      element: Element.Venom,
      hunt: Hunt.Nearest,
    },
  ),
  threat: 2,
  card: monsterCard('weirLeech', 'Weir Leech', 1, {
    fits: [ItemType.Accessory],
    describe: '+4% max health.',
    modifiers: [{ stat: 'maxHp', percent: 4 }],
  }),
  bestiary: {
    who: 'A long leech of the mill race, fat on whatever the weir drowned.',
    how: 'Its bite slows a merc by 20% for 2 seconds. Cleanse and area damage answer it.',
  },
  icon: 'crawler',
  steps: [leechSteps],
};

export default WEIR_LEECH;
