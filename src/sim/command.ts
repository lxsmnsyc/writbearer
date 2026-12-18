import { TURNED_ID } from './ai/turned';
import type Sim from './sim';
import { Side } from './types';
import type Unit from './unit';

// A monster turned to the party's side fights on its own and takes no orders.
const isTurned = (u: Unit): boolean => u.statuses.has(TURNED_ID);

// The player's orders to the whole party, as in DotA 2: move, attack a unit,
// attack-move to a spot, hold, and stop. See docs/design/22-party-orders.md.

export const enum OrderKind {
  // Walk to a spot and fight nothing on the way
  Move = 0,
  // Every merc goes for one enemy
  Attack = 1,
  // Walk to a spot and fight what is met on the way
  AttackMove = 2,
  // Stay in place and fight what is in reach
  Hold = 3,
}

export type PartyOrder =
  | { kind: OrderKind.Move | OrderKind.AttackMove; x: number; z: number; angle: number }
  | { kind: OrderKind.Attack; target: Unit }
  | { kind: OrderKind.Hold };

/** Whether a unit takes the party's orders: the bearer and its own mercs. */
export function obeys(sim: Sim, u: Unit): boolean {
  return u.alive && u.side === Side.Party && (u === sim.bearer || !isTurned(u));
}

/** The mercs that take orders, in the order they joined, without the bearer. */
export function orderedMercs(sim: Sim): Unit[] {
  const out: Unit[] = [];
  for (const u of sim.living(Side.Party)) {
    if (u !== sim.bearer && !isTurned(u)) {
      out.push(u);
    }
  }
  return out;
}

/**
 * The spot of the merc in `slot` round a point the party faces `angle` from:
 * the first two at its sides, the next two behind them. A Loyal merc keeps
 * closer.
 */
export function formationSpot(
  x: number,
  z: number,
  angle: number,
  slot: number,
  loyal: boolean,
): { x: number; z: number } {
  const side = slot % 2 === 0 ? 1 : -1;
  const row = Math.floor(slot / 2);
  const ahead = 0.6 - row * 1.2;
  const spread = 1.1 * (loyal ? 0.75 : 1) + row * 0.6;
  return {
    x: x + Math.cos(angle) * ahead - Math.sin(angle) * spread * side,
    z: z + Math.sin(angle) * ahead + Math.cos(angle) * spread * side,
  };
}

/**
 * Gives the whole party an order, or none to stop. The bearer walks to a
 * Move or Attack-move's spot and stands still for the rest. Every merc drops
 * what it was doing.
 */
export function command(sim: Sim, order: PartyOrder | null): void {
  for (const u of sim.living(Side.Party)) {
    if (!obeys(sim, u)) {
      continue;
    }
    u.command = order;
    if (u === sim.bearer) {
      const walks = order?.kind === OrderKind.Move || order?.kind === OrderKind.AttackMove;
      u.order = walks ? { x: order.x, z: order.z } : null;
    } else {
      u.target = order?.kind === OrderKind.Attack ? order.target : null;
    }
  }
}

/** A Move or Attack-move from the bearer to a spot, facing the way it walks. */
export function walkTo(
  sim: Sim,
  kind: OrderKind.Move | OrderKind.AttackMove,
  x: number,
  z: number,
): void {
  const b = sim.bearer;
  const angle =
    b && Math.hypot(x - b.x, z - b.z) > 0.1 ? Math.atan2(z - b.z, x - b.x) : (b?.angle ?? 0);
  command(sim, { kind, x, z, angle });
}

/** Whether a merc on an Attack-move is fighting now, so the bearer waits. */
export function partyFighting(sim: Sim): boolean {
  for (const m of orderedMercs(sim)) {
    if (m.command?.kind === OrderKind.AttackMove && m.target?.alive) {
      return true;
    }
  }
  return false;
}
