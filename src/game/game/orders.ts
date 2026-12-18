// The party's orders, as the player gives them: Attack waits for a click on
// an enemy or the ground, Hold and Stop act at once, and the bar shows which
// order the party is on.
import { OrderKind, command, walkTo } from '../../sim/command';
import { Side } from '../../sim/types';
import type Unit from '../../sim/unit';
import type GameState from './state';

/** An order the bar offers. Move has no button: it is the right-click. */
export type OrderId = 'attack' | 'hold' | 'stop';

export interface OrderEntry {
  id: OrderId;
  key: string;
  name: string;
  // Whether the party is on this order now, or Attack waits for its click
  active: boolean;
}

export const ORDER_KEY: Record<OrderId, string> = { attack: 'a', hold: 'h', stop: 's' };
const ORDER_NAME: Record<OrderId, string> = { attack: 'Attack', hold: 'Hold', stop: 'Stop' };
export const ORDERS: readonly OrderId[] = ['attack', 'hold', 'stop'];

// How near the click an enemy must be to be the one attacked, in tiles
const PICK_REACH = 1.5;
// Seconds an order's word shows over the bearer's head, and its marker on the ground
const CALLOUT_TIME = 1.2;
export const MARKER_TIME = 0.8;

// Whether the party may take orders now
const free = (g: GameState): boolean => !g.over && !g.paused && !g.finale && g.sim.bearer !== null;

function callout(g: GameState, text: string): void {
  g.callout = { text, until: g.time + CALLOUT_TIME };
}

/** The enemy in sight nearest a point on the screen, within a tile and a half of it. */
export function enemyAt(g: GameState, clientX: number, clientY: number): Unit | null {
  const p = g.renderer.unproject(clientX, clientY);
  let best: Unit | null = null;
  let bestD = PICK_REACH;
  for (const m of g.sim.living(Side.Monster)) {
    const d = Math.hypot(m.x - p.x, m.z - p.z);
    if (d < bestD && g.renderer.sees(m.x, m.z)) {
      best = m;
      bestD = d;
    }
  }
  return best;
}

/** Gives an order from its key or button. Attack waits for a left-click. */
export function giveOrder(g: GameState, id: OrderId): void {
  if (!free(g)) {
    return;
  }
  if (id === 'attack') {
    g.aiming = true;
    g.canvas.style.cursor = 'crosshair';
    return;
  }
  g.aiming = false;
  g.goFor({});
  command(g.sim, id === 'hold' ? { kind: OrderKind.Hold } : null);
  callout(g, `${ORDER_NAME[id]}!`);
}

/** Drops a waiting Attack without giving it. */
export function cancelAim(g: GameState): void {
  g.aiming = false;
  g.canvas.style.cursor = '';
}

/**
 * The left-click that finishes Attack: on an enemy, the party goes for it;
 * on the ground, it attack-moves there.
 */
export function aimAt(g: GameState, clientX: number, clientY: number): void {
  cancelAim(g);
  if (!free(g)) {
    return;
  }
  g.goFor({});
  const enemy = enemyAt(g, clientX, clientY);
  if (enemy) {
    command(g.sim, { kind: OrderKind.Attack, target: enemy });
  } else {
    const spot = g.sim.clamp(g.renderer.unproject(clientX, clientY));
    walkTo(g.sim, OrderKind.AttackMove, spot.x, spot.z);
    g.marker = { x: spot.x, z: spot.z, attack: true, until: g.time + MARKER_TIME };
  }
  callout(g, 'Attack!');
}

/** A right-click's Move to a spot, with its marker on the ground. */
export function moveTo(g: GameState, x: number, z: number, marked = true): void {
  if (!free(g)) {
    return;
  }
  walkTo(g.sim, OrderKind.Move, x, z);
  if (marked) {
    g.marker = { x, z, attack: false, until: g.time + MARKER_TIME };
  }
}

// The order the party is on now, by the bearer's, or a merc's if it has none
function current(g: GameState): OrderKind | null {
  const bearer = g.sim.bearer;
  if (bearer?.command) {
    return bearer.command.kind;
  }
  for (const m of g.mercs()) {
    if (m.alive && m.command) {
      return m.command.kind;
    }
  }
  return null;
}

/** Each order's key and name, and whether the party is on it now. */
export function orderBar(g: GameState): OrderEntry[] {
  const kind = current(g);
  const out: OrderEntry[] = [];
  for (const id of ORDERS) {
    let active = false;
    if (id === 'attack') {
      active = g.aiming || kind === OrderKind.Attack || kind === OrderKind.AttackMove;
    } else if (id === 'hold') {
      active = kind === OrderKind.Hold;
    }
    out.push({ id, key: ORDER_KEY[id], name: ORDER_NAME[id], active });
  }
  return out;
}
