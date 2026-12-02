import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A bundle of blades on the back, fanned out above the shoulder
function drawBlades({ parts, proj, sk, C, flash }: RigParts): void {
  const steel = flash ? '#ffffff' : C.bone;
  const root = proj([sk.head[0] - 6, sk.head[1], sk.head[2] - 14]);
  for (const lean of [-8, 0, 8]) {
    const tip = proj([sk.head[0] - 6, sk.head[1] + lean, sk.head[2] + 14]);
    parts.push({
      depth: tip.depth - 0.0006,
      draw: (c) => {
        fillPoly(c, quad(pt(root.x, root.y), pt(tip.x, tip.y), 1.6, 0.4), steel, C.ink);
      },
    });
  }
}

// The Hollow soldier drawn small, a bundle of blades on its back
const LOOK: MonsterLook = {
  base: 'hollowSoldier',
  size: 0.8,
  hitFraction: 0.55,
  draw: drawBlades,
};

export default LOOK;
