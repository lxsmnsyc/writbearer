import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A wide ruff around the neck
function drawCourtier({ parts, proj, sk, C, flash }: RigParts): void {
  const lace = flash ? '#ffffff' : C.bone;
  const left = proj([sk.head[0], sk.head[1] - 9, sk.head[2] - 8]);
  const right = proj([sk.head[0], sk.head[1] + 9, sk.head[2] - 8]);
  parts.push({
    depth: left.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(left.x, left.y), pt(right.x, right.y), 2.6, 2.6), lace, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'hollowed',
  size: 0.85,
  hitFraction: 0.5,
  draw: drawCourtier,
};

export default LOOK;
