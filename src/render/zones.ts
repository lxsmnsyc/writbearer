import type { Zone } from '../sim/zone';
import type { Pt } from './draw';
import { C } from './palette';
import type { Iso } from './rig';

/**
 * Draws the mark that stands at a zone's middle, at `at`, a whole pixel.
 * The ring around it is drawn for every zone, in its element's color.
 */
export type ZoneLook = (ctx: CanvasRenderingContext2D, at: Pt, zone: Zone, iso: Iso) => void;

// A pole, with a flag or a spark at its top
const pole =
  (flag: string, w: number, h: number): ZoneLook =>
  (ctx, { x, y }) => {
    ctx.fillStyle = C.wood;
    ctx.fillRect(x, y - 16, 1, 16);
    ctx.fillStyle = flag;
    ctx.fillRect(x + 1, y - 16, w, h);
  };

/**
 * The mark of each skill's zone, by zone kind. A new zone kind adds one
 * entry here. Kinds without one get a small dot in the element's color.
 */
export const ZONE_LOOKS: Partial<Record<string, ZoneLook>> = {
  banner: pole(C.blood, 5, 4),
  lightningRod: pole(C.storm, 2, 2),
  // A straw dummy on a stake
  bait: (ctx, { x, y }) => {
    ctx.fillStyle = C.cloth;
    ctx.fillRect(x - 1, y - 9, 3, 7);
    ctx.fillRect(x - 3, y - 7, 7, 1);
    ctx.fillStyle = C.wood;
    ctx.fillRect(x, y - 2, 1, 2);
  },
  // A slab of ice, standing where the wall is
  iceWall: (ctx, { x, y }) => {
    ctx.fillStyle = C.frost;
    ctx.fillRect(x - 6, y - 7, 13, 7);
    ctx.fillStyle = C.bone;
    ctx.fillRect(x - 6, y - 7, 13, 1);
  },
  // A crack in the ground, glowing
  volcano: (ctx, { x, y }) => {
    ctx.fillStyle = C.blood;
    ctx.fillRect(x - 4, y - 1, 9, 2);
    ctx.fillStyle = C.flame;
    ctx.fillRect(x - 2, y - 1, 5, 1);
  },
  // The Censer-Bearer's smoke: a grey haze over the whole circle, thick at the middle
  censerSmoke: (ctx, { x, y }, zone, iso) => {
    const edge = iso(zone.x + zone.r, zone.z);
    const rx = Math.abs(edge.x - x);
    const ry = Math.max(2, Math.round(rx / 2));
    ctx.fillStyle = C.cloth;
    ctx.globalAlpha *= 0.35;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y, rx * 0.55, ry * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  },
  // The Vanguard's Rift: a dark crack in the ground
  rift: (ctx, { x, y }) => {
    ctx.fillStyle = C.stoneLine;
    ctx.fillRect(x - 5, y - 1, 11, 2);
    ctx.fillStyle = C.blood;
    ctx.fillRect(x - 2, y, 5, 1);
  },
};
