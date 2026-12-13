import { fillPoly } from '../draw';
import { C } from '../palette';
import type { Frame } from '../renderer';
import type { Scene } from './scene';

// How far a post's marked tile reaches from its spot, in tiles
const MARK = 1.3;

// The Guild House post under the mouse gets a gold tile on the floor, like
// an exit's plate, to show a click opens it.
export default function drawPostHover(s: Scene, f: Frame): void {
  const at = f.hoverPost;
  if (!at) {
    return;
  }
  const { ctx, iso } = s;
  const square = [
    iso(at.x - MARK, at.z - MARK),
    iso(at.x + MARK, at.z - MARK),
    iso(at.x + MARK, at.z + MARK),
    iso(at.x - MARK, at.z + MARK),
  ];
  ctx.globalAlpha = 0.35;
  fillPoly(ctx, square, C.gold, null);
  ctx.globalAlpha = 1;
  fillPoly(ctx, square, 'rgba(0,0,0,0)', C.gold);
}
