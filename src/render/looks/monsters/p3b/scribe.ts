import { fillPoly, hex, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A long quill in the right hand and an ink pot in the left
function drawScribe({ parts, proj, sk, C, flash }: RigParts): void {
  const feather = flash ? '#ffffff' : C.bone;
  const r = sk.handR;
  const butt = proj([r[0], r[1], r[2] - 6]);
  const tip = proj([r[0] + 4, r[1] + 3, r[2] + 28]);
  const l = sk.handL;
  const pot = proj([l[0], l[1], l[2]]);
  parts.push({
    depth: tip.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(butt.x, butt.y), pt(tip.x, tip.y), 1.8, 0.4), feather, C.ink);
      fillPoly(c, hex(pt(pot.x, pot.y), 3.5), C.ink, C.bone);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'penitent',
  size: 0.9,
  hitFraction: 0.55,
  draw: drawScribe,
};

export default LOOK;
