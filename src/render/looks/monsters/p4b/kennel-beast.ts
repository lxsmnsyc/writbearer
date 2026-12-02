import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A broad iron collar around the neck
function drawCollar({ parts, proj, C, flash }: RigParts): void {
  const iron = flash ? '#ffffff' : C.bone;
  const a = proj([24, -10, 16]);
  const b = proj([24, 10, 16]);
  parts.push({
    depth: a.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(a.x, a.y), pt(b.x, b.y), 3, 3), iron, C.ink);
    },
  });
}

// The crawler drawn large, with a collar
const LOOK: MonsterLook = {
  base: 'crawler',
  size: 1.2,
  hitFraction: 0.5,
  draw: drawCollar,
};

export default LOOK;
