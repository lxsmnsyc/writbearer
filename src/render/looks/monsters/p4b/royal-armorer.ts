import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// An anvil on the back, with a hammer standing beside it
function drawForge({ parts, proj, sk, C, flash }: RigParts): void {
  const iron = flash ? '#ffffff' : C.bone;
  const x = sk.head[0] - 9;
  const y = sk.head[1];
  const z = sk.head[2];
  const a = proj([x, y - 9, z - 14]);
  const b = proj([x, y + 9, z - 14]);
  const c2 = proj([x, y + 5, z - 26]);
  const d = proj([x, y - 5, z - 26]);
  const haft = proj([x, y + 12, z - 28]);
  const tip = proj([x, y + 12, z + 10]);
  parts.push({
    depth: a.depth - 0.0006,
    draw: (c) => {
      fillPoly(c, [pt(a.x, a.y), pt(b.x, b.y), pt(c2.x, c2.y), pt(d.x, d.y)], iron, C.ink);
      fillPoly(c, quad(pt(haft.x, haft.y), pt(tip.x, tip.y), 1.2, 1.2), C.wood, C.ink);
      fillPoly(c, quad(pt(tip.x - 4, tip.y), pt(tip.x + 4, tip.y), 3, 3), iron, C.ink);
    },
  });
}

// The Hollow soldier drawn large, a hammer and an anvil on its back
const LOOK: MonsterLook = {
  base: 'hollowSoldier',
  size: 1.05,
  hitFraction: 0.6,
  draw: drawForge,
};

export default LOOK;
