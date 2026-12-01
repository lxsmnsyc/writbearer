import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A short chain hanging from the right hand: three links
function drawAcolyte({ parts, proj, sk, C, flash }: RigParts): void {
  const iron = flash ? '#ffffff' : C.bone;
  const r = sk.handR;
  for (let i = 0; i < 3; i++) {
    const a = proj([r[0] + 2, r[1], r[2] - 4 - i * 7]);
    const b = proj([r[0] + 2, r[1], r[2] - 9 - i * 7]);
    parts.push({
      depth: a.depth + 0.0006,
      draw: (c) => {
        fillPoly(c, quad(pt(a.x, a.y), pt(b.x, b.y), 2.2, 2.2), iron, C.ink);
      },
    });
  }
}

const LOOK: MonsterLook = {
  base: 'penitent',
  size: 0.95,
  hitFraction: 0.55,
  draw: drawAcolyte,
};

export default LOOK;
