import { EventPriority } from '../../core/event-emitter';
import { SimEvents } from '../events';
import { MIN_STAND_UP, STAND_UP_TIME } from '../lives';
import type Sim from '../sim';
import { DamageFlags, Side } from '../types';

const TEAR_SHARE = 0.3;

export default function setupDeathMechanics(sim: Sim): void {
  sim.on(SimEvents.UnitDies, EventPriority.Pre, (event) => {
    if (!event.source.alive) {
      event.disabled = true;
    }
  });

  // The corpse stays. Its unit keeps its place until it stands up or is
  // removed. A killing blow of 30% of max health or more, or a critical one,
  // tears a monster's body apart instead, and nothing is left to raise. A
  // merc's body is never torn: it always stands up again.
  sim.on(SimEvents.UnitDies, EventPriority.Exact, (event) => {
    const u = event.source;
    const blow = u.lastBlow;
    u.torn =
      u.side !== Side.Party &&
      blow !== null &&
      (blow.value >= u.derived.maxHp * TEAR_SHARE || (blow.flags & DamageFlags.Critical) !== 0);
    event.source.alive = false;
    event.source.ward = 0;
    event.source.cast = null;
    event.source.swing = -1;
    event.source.clearStatuses();
    // A merc with a life spends it and stands up after a while. One with none
    // stays down until the area is cleared (src/game/lives.ts).
    if (u.side === Side.Party && u !== sim.bearer && u.lives > 0) {
      u.lives--;
      u.standIn = Math.max(MIN_STAND_UP, STAND_UP_TIME - u.standSooner);
    }
  });

  // The wait runs down with the fight, and the merc stands up at full health.
  sim.on(SimEvents.Tick, EventPriority.Post, (event) => {
    for (const u of sim.units) {
      if (u.standIn < 0) {
        continue;
      }
      if (u.alive || u.side !== Side.Party) {
        u.standIn = -1;
        continue;
      }
      u.standIn -= event.dt;
      if (u.standIn <= 0) {
        u.standUp();
      }
    }
  });
}
