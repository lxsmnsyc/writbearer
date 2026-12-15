// How a Guard merc keeps to the bearer out of a fight. It stands still while
// the bearer stays close, follows once the bearer walks off, and mills about
// when the bearer stands still for a while. Each merc reacts on its own
// delay, so the party never moves as one body.
import type Sim from '../sim';
import type Unit from '../unit';

// A merc starts to follow once the bearer is this far away, in tiles.
// A Rally shout pulls it in closer.
export const LEASH = 3;
export const RALLY_LEASH = 1.8;
// How far behind the bearer a following merc stops.
const HEEL = 1.4;
// How long each merc waits before it follows, per place in the party.
const REACT = 0.2;
// How long the bearer stands still before a merc mills about, at the least.
const MILL_AFTER = 2.5;
// How far from the bearer a milling merc goes, closest and furthest.
const MILL_NEAR = 1.2;
const MILL_FAR = 2.4;

/** A merc's state while it keeps to the bearer. Not saved: it rebuilds itself. */
export interface Heel {
  following: boolean;
  // Time left before the merc starts to follow, or -1 when not counting
  wait: number;
  // Where the merc is milling to, if it is
  spot: { x: number; z: number } | null;
  // How long the merc has stood idle
  idle: number;
  // How many times it has milled, so each spot differs
  mills: number;
  // When it last kept to the bearer, so a fight in between starts it afresh
  at: number;
}

// A number from 0 to 1 fixed by its inputs, so the sim stays deterministic
// without drawing from its stream.
function hash(a: number, b: number): number {
  const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return s - Math.floor(s);
}

/** Moves a Guard merc by the bearer, out of a fight. */
export function heel(
  sim: Sim,
  u: Unit,
  bearer: Unit,
  slot: number,
  count: number,
  dt: number,
  leash = LEASH,
): void {
  let h = u.heel;
  // A merc that did something else since its last step starts afresh.
  if (!h || sim.time - h.at > dt * 2 + 1e-6) {
    h = { following: false, wait: -1, spot: null, idle: 0, mills: 0, at: sim.time };
    u.heel = h;
  }
  h.at = sim.time;
  const d = u.distanceTo(bearer);
  if (!h.following && d > leash) {
    // Each merc notices the bearer has gone on its own delay.
    if (h.wait < 0) {
      h.wait = REACT * (slot + 1);
    }
    h.wait -= dt;
    if (h.wait > 0) {
      return;
    }
    h.following = true;
    h.wait = -1;
    h.spot = null;
  }
  if (h.following) {
    // A spot behind the bearer, along the way it faces, each merc to its own side.
    const a = bearer.angle;
    const back = HEEL + (slot % 2) * 0.5;
    const side = (slot - (count - 1) / 2) * 0.9;
    const gx = bearer.x - Math.cos(a) * back - Math.sin(a) * side;
    const gz = bearer.z - Math.sin(a) * back + Math.cos(a) * side;
    if (u.travel(gx, gz, dt, 0.3)) {
      h.following = false;
      h.idle = 0;
    }
    return;
  }
  h.wait = -1;
  // Still: once the bearer has stood a while, the merc wanders about it.
  if (h.spot) {
    if (u.travel(h.spot.x, h.spot.z, dt, 0.2)) {
      h.spot = null;
      h.idle = 0;
    }
    return;
  }
  h.idle = bearer.order ? 0 : h.idle + dt;
  if (h.idle < MILL_AFTER + hash(slot, h.mills) * 3) {
    return;
  }
  h.mills += 1;
  h.idle = 0;
  const angle = hash(slot + 7, h.mills) * Math.PI * 2;
  const r = MILL_NEAR + hash(slot + 13, h.mills) * (MILL_FAR - MILL_NEAR);
  const spot = sim.clamp({ x: bearer.x + Math.cos(angle) * r, z: bearer.z + Math.sin(angle) * r });
  // Only a spot in plain sight of the bearer, never past a wall.
  if (!sim.nav || sim.nav.clear(bearer.x, bearer.z, spot.x, spot.z)) {
    h.spot = spot;
  }
}
