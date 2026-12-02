import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A tall hat over the head and a brand iron in the right hand, glowing at its tip
function drawInquisitor({ parts, proj, sk, C, flash }: RigParts): void {
  const hat = flash ? '#ffffff' : C.ink;
  const glow = flash ? '#ffffff' : C.flame;
  // The hat: a tall block with a bone edge
  const bl = proj([sk.head[0], sk.head[1] - 9, sk.head[2] + 6]);
  const br = proj([sk.head[0], sk.head[1] + 9, sk.head[2] + 6]);
  const tl = proj([sk.head[0], sk.head[1] - 5, sk.head[2] + 34]);
  const tr = proj([sk.head[0], sk.head[1] + 5, sk.head[2] + 34]);
  parts.push({
    depth: tl.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, [pt(bl.x, bl.y), pt(br.x, br.y), pt(tr.x, tr.y), pt(tl.x, tl.y)], hat, C.bone);
    },
  });
  // The iron: a rod ending in a glowing mark
  const r = sk.handR;
  const butt = proj([r[0], r[1], r[2] - 10]);
  const head = proj([r[0] + 3, r[1], r[2] + 26]);
  parts.push({
    depth: head.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(butt.x, butt.y), pt(head.x, head.y), 1.2, 1.2), C.wood, C.ink);
      fillPoly(c, quad(pt(head.x, head.y + 2), pt(head.x, head.y - 3), 4, 4), glow, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'cantor',
  size: 1.05,
  hitFraction: 0.6,
  draw: drawInquisitor,
};

export default LOOK;
