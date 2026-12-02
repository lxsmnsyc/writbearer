import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A pike twice the figure's height in the right hand, with a steel point
function drawPikeman({ parts, proj, sk, C, flash }: RigParts): void {
  const steel = flash ? '#ffffff' : C.bone;
  const r = sk.handR;
  const butt = proj([r[0], r[1], r[2] - 40]);
  const neck = proj([r[0] + 4, r[1], r[2] + 100]);
  const point = proj([r[0] + 4, r[1], r[2] + 116]);
  const left = proj([r[0] + 4, r[1] - 4, r[2] + 100]);
  const right = proj([r[0] + 4, r[1] + 4, r[2] + 100]);
  parts.push({
    depth: point.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(butt.x, butt.y), pt(neck.x, neck.y), 1.1, 1.1), C.wood, C.ink);
      fillPoly(c, [pt(point.x, point.y), pt(right.x, right.y), pt(left.x, left.y)], steel, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'hollowSoldier',
  size: 0.95,
  hitFraction: 0.55,
  draw: drawPikeman,
};

export default LOOK;
