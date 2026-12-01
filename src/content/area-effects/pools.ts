// Which effects an area may be dealt, and which mutators they must not repeat.
// Numbers are first guesses.
import { MUTATORS, type Mutator } from '../../gen/graph';
import { type AreaEffectId, EVERY_ENEMY_EFFECTS, LARGE_ONLY_EFFECTS } from '../area-effects';

/** All 20 effects, in the order the deck is built before it is shuffled. */
export const ALL_EFFECTS: readonly AreaEffectId[] = [...EVERY_ENEMY_EFFECTS, ...LARGE_ONLY_EFFECTS];

/** What a boss may roll: the effects that need no small monsters and no large one. */
export const BOSS_EFFECTS: ReadonlySet<AreaEffectId> = new Set<AreaEffectId>([
  'brutal',
  'quick',
  'armored',
  'warded',
  'enraged',
  'vampiric',
  'unshaken',
  'mending',
  'enchanted',
]);

/** The effects each mutator makes redundant: one that repeats it is dealt again. */
export const MUTATOR_CLASH: Readonly<Partial<Record<Mutator, readonly AreaEffectId[]>>> = {
  // Both hit the monsters that fall below half health
  bloodMoon: ['enraged'],
  // Both burst a monster as it dies
  volatile: ['deathBurst'],
};

/** Whether an area's mutators make an effect a repeat. Quick is never dealt with Frenzy. */
export function clashesWith(
  effect: AreaEffectId,
  mutators: readonly string[] | undefined,
): boolean {
  for (const m of mutators ?? []) {
    if (m === 'frenzy' && effect === 'quick') {
      return true;
    }
    for (const mutator of MUTATORS) {
      if (m === mutator && MUTATOR_CLASH[mutator]?.includes(effect)) {
        return true;
      }
    }
  }
  return false;
}
