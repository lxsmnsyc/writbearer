import { fillPoly, pt } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A gold box strapped to the back, with a pale lid
function drawReliquary({ parts, proj, sk, C, flash }: RigParts): void {
  const gold = flash ? '#ffffff' : C.flame;
  const lid = flash ? '#ffffff' : C.bone;
  const x = sk.head[0] - 9;
  const y = sk.head[1];
  const z = sk.head[2];
  const a = proj([x, y - 10, z - 12]);
  const b = proj([x, y + 10, z - 12]);
  const c2 = proj([x, y + 10, z - 34]);
  const d = proj([x, y - 10, z - 34]);
  const e = proj([x, y, z - 2]);
  parts.push({
    depth: a.depth - 0.0006,
    draw: (c) => {
      fillPoly(c, [pt(a.x, a.y), pt(b.x, b.y), pt(c2.x, c2.y), pt(d.x, d.y)], gold, C.ink);
      fillPoly(c, [pt(a.x, a.y), pt(b.x, b.y), pt(e.x, e.y)], lid, C.ink);
    },
  });
}

// The Cantor drawn large, a reliquary box on its back
const LOOK: MonsterLook = {
  base: 'cantor',
  size: 1.05,
  hitFraction: 0.6,
  draw: drawReliquary,
};

export default LOOK;
