import type RNG from '../core/rng';
import type { Spot } from '../sim/nav';
import type { Keep, Layout } from './fields';

// Ruins: loose shells of house walls, 2 to 4 tiles a side, each with one or
// two gaps, on open ground with streets between them. One shell lies in each
// cell of a loose grid, so streets are at least STREET wide.
const CELL = 10;
// Open ruins use wider cells and leave more of them empty
const CELL_OPEN = 14;
const FILL = 0.8;
const FILL_OPEN = 0.5;
const SIDE: [number, number] = [2, 4];
const STREET = 3;
const BLOCK_STEP = 0.9;
// A gap is wide enough for a body to pass between the wall blocks' edges
const GAP = 2.6;

const SIDES = ['north', 'south', 'west', 'east'] as const;
type Side = (typeof SIDES)[number];

/** Lays shells of house walls over a `size` field, recording each gap's middle. */
export default function ruins(
  rng: RNG,
  size: number,
  keep: readonly Keep[],
  out: Layout,
  open: boolean,
): void {
  const cell = open ? CELL_OPEN : CELL;
  const fill = open ? FILL_OPEN : FILL;
  const n = Math.floor(size / cell);
  const step = size / n;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (!rng.chance(fill)) {
        continue;
      }
      const w = rng.int(...SIDE);
      const h = rng.int(...SIDE);
      const x0 = i * step + rng.range(STREET / 2, Math.max(STREET / 2, step - w - STREET / 2));
      const z0 = j * step + rng.range(STREET / 2, Math.max(STREET / 2, step - h - STREET / 2));
      const middle = { x: x0 + w / 2, z: z0 + h / 2 };
      const reach = Math.hypot(w, h) / 2 + 1.5;
      const inside = x0 > 2 && z0 > 2 && x0 + w < size - 2 && z0 + h < size - 2;
      if (!inside || keep.some((k) => Math.hypot(k.x - middle.x, k.z - middle.z) < k.r + reach)) {
        continue;
      }
      shell(rng, x0, z0, w, h, out);
    }
  }
}

// The point `t` tiles along a side of the shell, from its north or west corner.
function edgePoint(side: Side, x0: number, z0: number, w: number, h: number, t: number): Spot {
  if (side === 'north') {
    return { x: x0 + t, z: z0 };
  }
  if (side === 'south') {
    return { x: x0 + t, z: z0 + h };
  }
  return { x: side === 'west' ? x0 : x0 + w, z: z0 + t };
}

// One shell's four walls, with a gap in one side and, half the time, in a second.
function shell(rng: RNG, x0: number, z0: number, w: number, h: number, out: Layout): void {
  const open = new Set<Side>([rng.pick(SIDES)]);
  if (rng.chance(0.5)) {
    open.add(rng.pick(SIDES));
  }
  const gaps = new Map<Side, Spot>();
  for (const side of open) {
    const alongX = side === 'north' || side === 'south';
    const length = alongX ? w : h;
    const t = rng.range(1, length - 1);
    gaps.set(side, edgePoint(side, x0, z0, w, h, t));
  }
  for (const side of SIDES) {
    const alongX = side === 'north' || side === 'south';
    const length = alongX ? w : h;
    const gap = gaps.get(side);
    for (let t = 0; t <= length + 0.01; t += BLOCK_STEP) {
      const p = edgePoint(side, x0, z0, w, h, t);
      if (gap && Math.hypot(gap.x - p.x, gap.z - p.z) < GAP / 2) {
        continue;
      }
      out.walls.push(p);
    }
  }
  out.gaps.push(...gaps.values());
}
