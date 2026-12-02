import { fillPoly, pt } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A long, flat body laid over the legs, so none show
function drawLeech({ parts, proj, C, flash }: RigParts): void {
  const skin = flash ? '#ffffff' : C.skin;
  const outline = [
    proj([-46, 0, 8]),
    proj([-30, -14, 10]),
    proj([20, -14, 10]),
    proj([40, 0, 8]),
    proj([20, 14, 10]),
    proj([-30, 14, 10]),
  ];
  parts.push({
    depth: outline[1].depth + 1,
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
  size: 0.9,
  hitFraction: 0.5,
  draw: drawLeech,
};

export default LOOK;
