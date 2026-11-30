// The rolls that run on a layer map after `generateLayerMap`, each from the
// map stream's same RNG, in this order. Add to the end: an earlier draw moves
// every seed's later ones.
import type RNG from '../../core/rng';
import type { LayerMap } from '../graph';
import rollAreaEffects from './effects';
import rollEncounters from './encounters';
import addRatingElite from './rating-elite';

export interface MapRollContext {
  // Which phase's pool the map rolls from, counting from 0
  phase: number;
  rating: number;
  endless: boolean;
}

export type MapRoll = (rng: RNG, map: LayerMap, ctx: MapRollContext) => void;

export const MAP_ROLLS: readonly MapRoll[] = [
  // encounter-roll
  rollEncounters,
  // rating-gen
  addRatingElite,
  // area-effects
  rollAreaEffects,
];
