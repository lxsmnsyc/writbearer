import { fillPoly, pt } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// Dark gaps in the ribs: two bars across the chest, so the figure reads as bare bones
function drawBones({ parts, proj, sk, C, flash }: RigParts): void {
  const gap = flash ? '#ffffff' : C.ink;
  const base = sk.head;
  for (const z of [-22, -32]) {
    const a = proj([base[0] + 6, base[1] - 7, base[2] + z]);
    const b = proj([base[0] + 6, base[1] + 7, base[2] + z]);
    parts.push({
      depth: a.depth + 0.0007,
      draw: (c) => {
        fillPoly(
          c,
          [pt(a.x, a.y - 1), pt(b.x, b.y - 1), pt(b.x, b.y + 1), pt(a.x, a.y + 1)],
          gap,
          null,
        );
      },
    });
  }
}

const LOOK: MonsterLook = {
  base: 'husk',
  size: 0.95,
  hitFraction: 0.6,
  paper: 'bone',
  draw: drawBones,
};

export default LOOK;
