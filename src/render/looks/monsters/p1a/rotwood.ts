import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// Roots for legs: three bent roots splayed from the hips to the ground, and
// two bare branches over the shoulders
function drawRotwood({ parts, proj, sk, C, color }: RigParts): void {
  const ink = C.ink;
  const hip = sk.pelvis;
  const spread = [-18, 0, 18];
  for (const s of spread) {
    const a = proj([hip[0], hip[1] + s * 0.3, hip[2]]);
    const b = proj([hip[0] + (s === 0 ? -12 : 6), hip[1] + s, hip[2] * 0.4]);
    const c = proj([hip[0] + (s === 0 ? -20 : 14), hip[1] + s * 1.6, 1]);
    parts.push({
      depth: b.depth + 0.0006,
      draw: (ctx) => {
        fillPoly(ctx, quad(pt(a.x, a.y), pt(b.x, b.y), 2.2, 1.6), color, ink);
        fillPoly(ctx, quad(pt(b.x, b.y), pt(c.x, c.y), 1.6, 0.6), color, ink);
      },
    });
  }
  for (const side of [-1, 1]) {
    const from = proj([sk.chest[0], sk.chest[1] + side * 6, sk.chest[2] + 4]);
    const tip = proj([sk.chest[0] + 2, sk.chest[1] + side * 22, sk.chest[2] + 34]);
    parts.push({
      depth: tip.depth + 0.0006,
      draw: (ctx) => {
        fillPoly(ctx, quad(pt(from.x, from.y), pt(tip.x, tip.y), 1.6, 0.3), color, ink);
      },
    });
  }
}

const LOOK: MonsterLook = {
  base: 'husk',
  size: 1.1,
  hitFraction: 0.6,
  paper: 'wood',
  draw: drawRotwood,
};

export default LOOK;
