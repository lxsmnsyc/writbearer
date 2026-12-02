import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A hood over the head and a torch in the right hand
function drawMonk({ parts, proj, sk, C, flash }: RigParts): void {
  const cloth = flash ? '#ffffff' : C.cloth;
  const fire = flash ? '#ffffff' : C.flame;
  // The hood: a point over the head
  const top = proj([sk.head[0], sk.head[1], sk.head[2] + 12]);
  const left = proj([sk.head[0], sk.head[1] - 7, sk.head[2] - 4]);
  const right = proj([sk.head[0], sk.head[1] + 7, sk.head[2] - 4]);
  parts.push({
    depth: top.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, [pt(top.x, top.y), pt(right.x, right.y), pt(left.x, left.y)], cloth, C.ink);
    },
  });
  // The torch: a short stick with a flame
  const r = sk.handR;
  const butt = proj([r[0], r[1], r[2] - 8]);
  const head = proj([r[0] + 2, r[1], r[2] + 22]);
  const flameTop = proj([r[0] + 2, r[1], r[2] + 36]);
  const flameL = proj([r[0] + 2, r[1] - 5, r[2] + 22]);
  const flameR = proj([r[0] + 2, r[1] + 5, r[2] + 22]);
  parts.push({
    depth: head.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(butt.x, butt.y), pt(head.x, head.y), 1.2, 1.2), C.wood, C.ink);
      fillPoly(
        c,
        [pt(flameL.x, flameL.y), pt(flameR.x, flameR.y), pt(flameTop.x, flameTop.y)],
        fire,
        C.ink,
      );
    },
  });
}

const LOOK: MonsterLook = {
  base: 'cantor',
  size: 1.1,
  hitFraction: 0.6,
  draw: drawMonk,
};

export default LOOK;
