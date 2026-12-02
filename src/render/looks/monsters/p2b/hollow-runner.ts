import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A short spear in the right hand. The figure is drawn in cloth paper, so it
// reads as unarmored.
function drawSpear({ parts, proj, sk, C, flash }: RigParts): void {
  const steel = flash ? '#ffffff' : C.bone;
  const r = sk.handR;
  const butt = proj([r[0], r[1], r[2] - 14]);
  const head = proj([r[0] + 6, r[1], r[2] + 26]);
  const tip = proj([r[0] + 8, r[1], r[2] + 36]);
  const wing = proj([r[0] + 8, r[1] + 4, r[2] + 28]);
  parts.push({
    depth: head.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(butt.x, butt.y), pt(head.x, head.y), 1, 1), C.wood, C.ink);
      fillPoly(c, [pt(head.x, head.y), pt(wing.x, wing.y), pt(tip.x, tip.y)], steel, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'hollowSoldier',
  size: 0.85,
  hitFraction: 0.55,
  paper: 'cloth',
  draw: drawSpear,
};

export default LOOK;
