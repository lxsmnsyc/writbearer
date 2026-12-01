import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A thin iron collar around the neck
function drawCollar({ parts, proj, C, flash }: RigParts): void {
  const iron = flash ? '#ffffff' : C.bone;
  const a = proj([24, -10, 16]);
  const b = proj([24, 10, 16]);
  parts.push({
    depth: a.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(a.x, a.y), pt(b.x, b.y), 2, 2), iron, C.ink);
    },
  });
}

// The crawler with a collar
const LOOK: MonsterLook = {
  base: 'crawler',
  size: 0.9,
  hitFraction: 0.5,
  draw: drawCollar,
};

export default LOOK;
