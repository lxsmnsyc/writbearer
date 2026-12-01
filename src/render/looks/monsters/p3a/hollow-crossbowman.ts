import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A crossbow held across the body: a stock and a short bow
function drawCrossbowman({ parts, proj, sk, C, flash }: RigParts): void {
  const wood = flash ? '#ffffff' : C.wood;
  const bow = flash ? '#ffffff' : C.bone;
  const r = sk.handR;
  const butt = proj([r[0] - 10, r[1], r[2]]);
  const front = proj([r[0] + 14, r[1], r[2] + 2]);
  const left = proj([r[0] + 9, r[1] - 14, r[2] + 4]);
  const right = proj([r[0] + 9, r[1] + 14, r[2] + 4]);
  parts.push({
    depth: front.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(butt.x, butt.y), pt(front.x, front.y), 1.6, 1.6), wood, C.ink);
      fillPoly(c, quad(pt(left.x, left.y), pt(right.x, right.y), 1.2, 1.2), bow, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'hollowSoldier',
  size: 0.9,
  hitFraction: 0.55,
  draw: drawCrossbowman,
};

export default LOOK;
