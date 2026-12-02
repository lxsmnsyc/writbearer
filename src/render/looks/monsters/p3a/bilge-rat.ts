import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A long thin tail trailing behind the body
function drawRat({ parts, proj, C, flash }: RigParts): void {
  const tail = flash ? '#ffffff' : C.bone;
  const root = proj([-10, 0, 8]);
  const mid = proj([-26, 4, 5]);
  const tip = proj([-42, -3, 12]);
  parts.push({
    depth: root.depth - 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(root.x, root.y), pt(mid.x, mid.y), 1.6, 1.0), tail, C.ink);
      fillPoly(c, quad(pt(mid.x, mid.y), pt(tip.x, tip.y), 1.0, 0.5), tail, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'mite',
  size: 0.85,
  hitFraction: 0.45,
  draw: drawRat,
};

export default LOOK;
