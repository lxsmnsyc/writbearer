import type Sim from '../../src/sim/sim';
import { Side } from '../../src/sim/types';
import type Unit from '../../src/sim/unit';
import { inside } from '../../src/sim/warning';
import { within } from '../../src/sim/zone';

// The bearer as a player steers it in a boss fight: out of any warning on
// the ground it stands in, to the clear spot nearest where it wants to be,
// and otherwise back toward that spot.
//
// Two ways out. The boss tests keep the first, which their thresholds were
// set with: a spot 3 or 5.4 tiles off, the one nearest the bearer and where
// it wants to stand. The run sim takes the shortest way out (fit-parties):
// the first way ran the bearer back across a warning's middle toward its
// goal. The shortest way also skips walls and leaves a monster's burning
// ground.

const STEP = 3;
const DIRECTIONS = 12;

// The shortest way: directions tried, how finely each is walked, how far at
// most, and how far past the edge of the danger the bearer runs
const SHORT_DIRECTIONS = 16;
const PROBE = 0.2;
const REACH = 6;
const CLEAR = 0.8;

/** How the bearer leaves a warning. */
export interface DodgeOptions {
  // The shortest open way out, burning ground included (the run sim)
  shortest?: boolean;
}

// A warning on the ground
const inWarning = (sim: Sim, x: number, z: number): boolean =>
  sim.warnings.some((w) => inside(w, x, z));

// A warning, or a monster's zone that hurts each second, such as slag fire
const inDanger = (sim: Sim, x: number, z: number): boolean =>
  inWarning(sim, x, z) ||
  sim.zones.some(
    (zone) =>
      zone.pulse !== undefined && zone.owner.side === Side.Monster && within(zone, { x, z }),
  );

// Where each bearer is running to, kept until it is out
const escapes = new WeakMap<Unit, { x: number; z: number }>();

// A spot 3 or 5.4 tiles off, clear of every warning, nearest the bearer and
// where it wants to stand
function nearSpot(
  sim: Sim,
  bearer: Unit,
  home: { x: number; z: number },
): { x: number; z: number } | null {
  let best: { x: number; z: number } | null = null;
  let bestD = Infinity;
  for (let i = 0; i < DIRECTIONS; i++) {
    const a = (i / DIRECTIONS) * Math.PI * 2;
    for (const r of [STEP, STEP * 1.8]) {
      const x = Math.max(0.5, Math.min(sim.width - 0.5, bearer.x + Math.cos(a) * r));
      const z = Math.max(0.5, Math.min(sim.depth - 0.5, bearer.z + Math.sin(a) * r));
      if (inWarning(sim, x, z)) {
        continue;
      }
      const d = Math.hypot(x - bearer.x, z - bearer.z) + 0.3 * Math.hypot(x - home.x, z - home.z);
      if (d < bestD) {
        best = { x, z };
        bestD = d;
      }
    }
  }
  return best;
}

// The shortest way out: along each direction, the first clear spot with
// open floor all the way to it, and a little past it. Where it wants to
// stand only breaks near ties, so the bearer never runs across the middle.
function shortSpot(
  sim: Sim,
  bearer: Unit,
  home: { x: number; z: number },
): { x: number; z: number } | null {
  let best: { x: number; z: number } | null = null;
  let bestD = Infinity;
  for (let i = 0; i < SHORT_DIRECTIONS; i++) {
    const a = (i / SHORT_DIRECTIONS) * Math.PI * 2;
    for (let r = PROBE; r <= REACH; r += PROBE) {
      const x = Math.max(0.5, Math.min(sim.width - 0.5, bearer.x + Math.cos(a) * r));
      const z = Math.max(0.5, Math.min(sim.depth - 0.5, bearer.z + Math.sin(a) * r));
      // A wall on the way closes this direction
      if (sim.nav?.walkable(x, z) === false) {
        break;
      }
      if (inDanger(sim, x, z)) {
        continue;
      }
      const past = r + CLEAR;
      const px = Math.max(0.5, Math.min(sim.width - 0.5, bearer.x + Math.cos(a) * past));
      const pz = Math.max(0.5, Math.min(sim.depth - 0.5, bearer.z + Math.sin(a) * past));
      const spot =
        sim.nav?.walkable(px, pz) !== false && !inDanger(sim, px, pz) ? { x: px, z: pz } : { x, z };
      const d = r + 0.1 * Math.hypot(spot.x - home.x, spot.z - home.z);
      if (d < bestD) {
        best = spot;
        bestD = d;
      }
      break;
    }
  }
  return best;
}

/** Steers the bearer for a tick. `home` is where it wants to stand. */
export default function dodge(
  sim: Sim,
  bearer: Unit,
  home: { x: number; z: number },
  options: DodgeOptions = {},
): void {
  if (!bearer.alive) {
    return;
  }
  const warned = options.shortest === true ? inDanger : inWarning;
  if (!warned(sim, bearer.x, bearer.z)) {
    escapes.delete(bearer);
    const far = Math.hypot(home.x - bearer.x, home.z - bearer.z) > 0.6;
    bearer.order = far && !warned(sim, home.x, home.z) ? { ...home } : null;
    return;
  }
  const kept = escapes.get(bearer);
  if (kept && !warned(sim, kept.x, kept.z)) {
    bearer.order = { ...kept };
    return;
  }
  const best =
    options.shortest === true ? shortSpot(sim, bearer, home) : nearSpot(sim, bearer, home);
  bearer.order = best;
  if (best) {
    escapes.set(bearer, best);
  }
}
