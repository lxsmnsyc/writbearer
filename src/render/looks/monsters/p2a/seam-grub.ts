import { fillPoly, pt } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// Pale rings across the body: three thin bands
function drawGrub({ parts, proj, C, flash }: RigParts): void {
  const ring = flash ? '#ffffff' : C.bone;
  for (const x of [-10, 0, 10]) {
    const a = proj([x, -9, 14]);
    const b = proj([x, 9, 14]);
    parts.push({
      depth: a.depth + 0.0007,
      draw: (c) => {
        fillPoly(
          c,
          [pt(a.x, a.y - 1.5), pt(b.x, b.y - 1.5), pt(b.x, b.y + 1.5), pt(a.x, a.y + 1.5)],
          ring,
          C.ink,
        );
      },
    });
  }
}

const LOOK: MonsterLook = {
  base: 'mite',
  size: 0.9,
  hitFraction: 0.45,
  draw: drawGrub,
};

export default LOOK;
