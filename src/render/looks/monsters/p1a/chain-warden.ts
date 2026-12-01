import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A hook on a long chain: links hanging from the left hand and curling out
// along the ground, ending in a hook
function drawWarden({ parts, proj, sk, C, flash }: RigParts): void {
  const ink = C.ink;
  const iron = flash ? '#ffffff' : C.bone;
  const hand = sk.handL;
  const points = [0, 1, 2, 3, 4, 5].map((i) =>
    proj([hand[0] + i * 7, hand[1] - Math.sin(i) * 4, Math.max(2, hand[2] - i * 11)]),
  );
  parts.push({
    depth: points[0].depth + 0.0006,
    draw: (c) => {
      for (let i = 1; i < points.length; i++) {
        fillPoly(
          c,
          quad(pt(points[i - 1].x, points[i - 1].y), pt(points[i].x, points[i].y), 0.8, 0.8),
          iron,
          ink,
        );
      }
      // The hook: a short barb at the end
      const end = points[points.length - 1];
      fillPoly(
        c,
        [pt(end.x, end.y), pt(end.x + 4, end.y - 5), pt(end.x + 1, end.y + 1)],
        iron,
        ink,
      );
    },
  });
}

const LOOK: MonsterLook = {
  base: 'hollowSoldier',
  size: 1.05,
  hitFraction: 0.6,
  draw: drawWarden,
};

export default LOOK;
