import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A shovel in the right hand: a long handle and a flat blade at its foot
function drawShovel({ parts, proj, sk, C, flash }: RigParts): void {
  const steel = flash ? '#ffffff' : C.bone;
  const r = sk.handR;
  const top = proj([r[0], r[1], r[2] + 24]);
  const neck = proj([r[0] + 4, r[1], r[2] - 22]);
  const edgeL = proj([r[0] + 4, r[1] - 6, r[2] - 36]);
  const edgeR = proj([r[0] + 4, r[1] + 6, r[2] - 36]);
  parts.push({
    depth: neck.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(top.x, top.y), pt(neck.x, neck.y), 1.2, 1.2), C.wood, C.ink);
      fillPoly(c, [pt(neck.x, neck.y), pt(edgeR.x, edgeR.y), pt(edgeL.x, edgeL.y)], steel, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'penitent',
  size: 0.95,
  hitFraction: 0.6,
  draw: drawShovel,
};

export default LOOK;
