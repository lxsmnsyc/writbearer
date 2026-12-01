import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A tall banner on a pole in the left hand, with a hanging red cloth
function drawCaptain({ parts, proj, sk, C, flash }: RigParts): void {
  const cloth = flash ? '#ffffff' : C.blood;
  const l = sk.handL;
  const butt = proj([l[0], l[1], l[2] - 20]);
  const top = proj([l[0], l[1], l[2] + 70]);
  const flagA = proj([l[0], l[1], l[2] + 68]);
  const flagB = proj([l[0], l[1] + 22, l[2] + 62]);
  const flagC = proj([l[0], l[1] + 22, l[2] + 40]);
  const flagD = proj([l[0], l[1], l[2] + 44]);
  parts.push({
    depth: top.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(butt.x, butt.y), pt(top.x, top.y), 1.2, 1.2), C.wood, C.ink);
      fillPoly(
        c,
        [pt(flagA.x, flagA.y), pt(flagB.x, flagB.y), pt(flagC.x, flagC.y), pt(flagD.x, flagD.y)],
        cloth,
        C.ink,
      );
    },
  });
}

const LOOK: MonsterLook = {
  base: 'hollowSoldier',
  size: 1.05,
  hitFraction: 0.6,
  draw: drawCaptain,
};

export default LOOK;
