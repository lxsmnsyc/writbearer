import { fillPoly, hex, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A brass diving helm over the head, with a dark glass port and a hose
function drawHelm({ parts, proj, sk, C, flash }: RigParts): void {
  const brass = flash ? '#ffffff' : C.gold;
  const glass = flash ? '#ffffff' : C.ink;
  const c = proj([sk.head[0], sk.head[1], sk.head[2] + 1]);
  const port = proj([sk.head[0] + 6, sk.head[1], sk.head[2] + 1]);
  const hoseEnd = proj([sk.head[0], sk.head[1] + 10, sk.head[2] + 20]);
  parts.push({
    depth: c.depth + 0.0006,
    draw: (ctx) => {
      fillPoly(ctx, hex(pt(c.x, c.y), 7.5), brass, C.ink);
      fillPoly(ctx, hex(pt(port.x, port.y), 3), glass, null);
      fillPoly(ctx, quad(pt(c.x, c.y - 6), pt(hoseEnd.x, hoseEnd.y), 0.8, 0.8), brass, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'husk',
  size: 1.05,
  hitFraction: 0.6,
  draw: drawHelm,
};

export default LOOK;
