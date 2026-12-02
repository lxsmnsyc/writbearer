import { fillPoly, pt, quad } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A tall plume on the helm
function drawGuardsman({ parts, proj, sk, C, flash }: RigParts): void {
  const plume = flash ? '#ffffff' : C.blood;
  const root = proj([sk.head[0], sk.head[1], sk.head[2] + 8]);
  const tip = proj([sk.head[0] - 4, sk.head[1] + 4, sk.head[2] + 30]);
  parts.push({
    depth: root.depth + 0.0006,
    draw: (c) => {
      fillPoly(c, quad(pt(root.x, root.y), pt(tip.x, tip.y), 2.4, 0.8), plume, C.ink);
    },
  });
}

const LOOK: MonsterLook = {
  base: 'hollowSoldier',
  size: 0.9,
  hitFraction: 0.55,
  draw: drawGuardsman,
};

export default LOOK;
