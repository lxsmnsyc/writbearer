import type { AreaSpawnStep } from '../area-spawn';
import effects from './effects';
import endless from './endless';
import large from './large';
import rating from './rating';
import xp from './xp';

/**
 * Steps every monster passes after its template steps, in this order. Each
 * module belongs to one node, which fills it and never edits this list.
 */
export const AREA_SPAWN_STEPS: readonly AreaSpawnStep[] = [large, endless, rating, effects, xp];

export default AREA_SPAWN_STEPS;
