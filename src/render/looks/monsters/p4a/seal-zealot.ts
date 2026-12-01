import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A seal on a cord: a thin cord from the neck to a gold disk on the chest
function drawZealot({ parts, proj, sk, C, flash }: RigParts): void {
  const gold = flash ? '#ffffff' : C.gold;
  const neck = proj([sk.head[0] + 3, sk.head[1], sk.head[2] - 8]);
  const seal = proj([sk.head[0] + 6, sk.head[1], sk.head[2] - 30]);
  parts.push({
    depth: seal.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(neck.x, neck.y), pt(seal.x, seal.y), 0.8, 0.8), C.ink, null);
      fillPoly(
        c,
        [
          pt(seal.x - 3, seal.y - 3),
          pt(seal.x + 3, seal.y - 3),
          pt(seal.x + 3, seal.y + 3),
          pt(seal.x - 3, seal.y + 3),
        ],
        gold,
        C.ink,
      );
    },
  });
}

const LOOK: MonsterLook = {
  base: 'penitent',
  size: 0.9,
  hitFraction: 0.5,
  draw: drawZealot,
};

export default LOOK;
