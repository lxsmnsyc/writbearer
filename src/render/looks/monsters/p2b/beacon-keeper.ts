import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A tall pole in the left hand with a flame at its top
function drawKeeper({ parts, proj, sk, C, flash }: RigParts): void {
  const fire = flash ? '#ffffff' : C.flame;
  const l = sk.handL;
  const butt = proj([l[0], l[1], l[2] - 20]);
  const top = proj([l[0], l[1], l[2] + 62]);
  const tipL = proj([l[0], l[1] - 6, l[2] + 66]);
  const tipR = proj([l[0], l[1] + 6, l[2] + 66]);
  const tip = proj([l[0], l[1], l[2] + 82]);
  parts.push({
    depth: top.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(butt.x, butt.y), pt(top.x, top.y), 1.2, 1.2), C.wood, C.ink);
      fillPoly(c, [pt(tipL.x, tipL.y), pt(tipR.x, tipR.y), pt(tip.x, tip.y)], fire, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'hollowSoldier',
  size: 1.05,
  hitFraction: 0.6,
  draw: drawKeeper,
};

export default LOOK;
