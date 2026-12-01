import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A ledger held in the left hand and a cudgel in the right
function drawBailiff({ parts, proj, sk, C, flash }: RigParts): void {
  const paper = flash ? '#ffffff' : C.bone;
  const wood = flash ? '#ffffff' : C.wood;
  const l = sk.handL;
  const book = [
    proj([l[0] + 4, l[1] - 7, l[2] - 8]),
    proj([l[0] + 4, l[1] + 7, l[2] - 8]),
    proj([l[0] + 4, l[1] + 7, l[2] + 10]),
    proj([l[0] + 4, l[1] - 7, l[2] + 10]),
  ];
  parts.push({
    depth: book[0].depth + 0.0006,
    draw: (c) => {
      fillPoly(
        c,
        book.map((p) => pt(p.x, p.y)),
        paper,
        C.ink,
      );
    },
  });
  const r = sk.handR;
  const butt = proj([r[0], r[1], r[2] - 6]);
  const head = proj([r[0] + 3, r[1], r[2] + 22]);
  parts.push({
    depth: head.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(butt.x, butt.y), pt(head.x, head.y), 1.2, 2.6), wood, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'penitent',
  size: 1.05,
  hitFraction: 0.55,
  draw: drawBailiff,
};

export default LOOK;
