// The affixes an elite rolls.
import { AFFIXES, type Affix } from '../../content/affixes';
import type RNG from '../../core/rng';

// How many affixes an elite rolls, by layer: one in the Marches, two in the
// Rift Road and the Undercroft, three in the Sunken Crown
export const AFFIX_COUNT = [1, 2, 2, 3];

/**
 * An elite's affixes, rolled from the layout stream. Bound only for a pack
 * to bind, Multishot only for an elite that shoots.
 */
export function rollAffixes(rng: RNG, layer: number, packSize: number, ranged = false): Affix[] {
  const pool = AFFIXES.filter(
    (a) => (a !== 'bound' || packSize >= 3) && (a !== 'multishot' || ranged),
  );
  const n = AFFIX_COUNT[Math.min(layer, AFFIX_COUNT.length - 1)];
  return rng.shuffle([...pool]).slice(0, n);
}
