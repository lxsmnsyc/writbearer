import type Sim from '../sim';
import setupBuildupMechanics from './buildup';
import setupDamageMechanics from './damage';
import setupDeathMechanics from './death';
import setupHealMechanics from './heal';
import setupHitMechanics from './hit';
import setupItemStatMechanics from './item-stats';
import setupSkillMechanics from './skill';
import setupZoneMechanics from './zones';
import setupMorale from '../morale';
import setupConcealment from '../concealment';
import setupFlight from '../flight';

/**
 * Registers the base mechanics. They come before any skill or item, so they
 * run first among listeners of the same priority.
 */
export default function setupMechanics(sim: Sim): void {
  setupHitMechanics(sim);
  setupDamageMechanics(sim);
  setupBuildupMechanics(sim);
  setupHealMechanics(sim);
  setupItemStatMechanics(sim);
  setupDeathMechanics(sim);
  setupSkillMechanics(sim);
  setupZoneMechanics(sim);
  setupMorale(sim);
  setupConcealment(sim);
  setupFlight(sim);
}
