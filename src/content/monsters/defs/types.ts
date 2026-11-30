import type { ItemBase } from '../../../sim/item';
import type { IconName } from '../../../ui/icons';
import type { BestiaryEntry } from '../../bestiary';
import type { Template } from '../../jobs';
import type { SpawnStep } from '../spawn-steps';
import type { PairKind } from './kinds';

export type Size = 'large' | 'small';

/**
 * Everything that defines one new monster, from docs/design/18-difficulty.md.
 * One module per group under src/content/monsters/defs, registered in
 * MONSTER_DEFS. Its figure is a MonsterLook in src/render/looks/monsters.
 */
export interface MonsterDef {
  // From PAIR_KINDS
  kind: PairKind;
  name: string;
  // The phase whose stat band it sits in, 0 to 3
  phase: 0 | 1 | 2 | 3;
  size: Size;
  faction: 'blight' | 'drowned' | 'church' | 'guard' | 'hollowed';
  // Built with fixedStats
  template: Template;
  // Small: 1 a swarm kind, 2 the rest, 3 a soldier kind. Large: 8.
  threat: number;
  // Built with monsterCard
  card: ItemBase;
  bestiary: BestiaryEntry;
  // An existing icon is fine
  icon: IconName;
  // Its own template steps, run after SPAWN_STEPS
  steps?: readonly SpawnStep[];
}
