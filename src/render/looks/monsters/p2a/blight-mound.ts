import { fillPoly, pt } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A swollen heap laid over the legs, so none show
function drawMound({ parts, proj, C, flash }: RigParts): void {
  const skin = flash ? '#ffffff' : C.cloth;
  const outline = [
    proj([-30, 0, 4]),
    proj([-24, -22, 18]),
    proj([0, -30, 30]),
    proj([24, -22, 18]),
    proj([30, 0, 4]),
    proj([24, 22, 18]),
    proj([0, 30, 30]),
    proj([-24, 22, 18]),
  ];
  parts.push({
    depth: outline[2].depth + 1,
    draw: (c) => {
      fillPoly(
        c,
        outline.map((p) => pt(p.x, p.y)),
        skin,
        C.ink,
      );
    },
  });
}

const LOOK: MonsterLook = {
  base: 'crawler',
  size: 1.1,
  hitFraction: 0.55,
  draw: drawMound,
};

export default LOOK;
