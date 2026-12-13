import { SimEvents } from '../events';
import type Sim from '../sim';
import { HealPriority } from '../types';

export default function setupHealMechanics(sim: Sim): void {
  // The dead cannot be healed.
  sim.on(SimEvents.UnitHeal, HealPriority.Pre, (event) => {
    if (!event.target.alive) {
      event.disabled = true;
    }
  });

  // Heals the source casts and the target receives, each added up, then multiplied.
  sim.on(SimEvents.UnitHeal, HealPriority.Amplify, (event) => {
    const dealt = event.source.stats.healDealt;
    const taken = event.target.stats.healTaken;
    event.value *= Math.max(0, 1 + dealt / 100) * Math.max(0, 1 + taken / 100);
  });

  sim.on(SimEvents.UnitHeal, HealPriority.Exact, (event) => {
    const { target } = event;
    const value = Math.max(0, Math.min(Math.floor(event.value), target.derived.maxHp - target.hp));
    target.hp += value;
    event.value = value;
  });
}
