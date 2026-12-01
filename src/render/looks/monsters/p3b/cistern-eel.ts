import { fillPoly, pt } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// A long pale body laid over the legs, so none show
function drawEel({ parts, proj, C, flash }: RigParts): void {
  const skin = flash ? '#ffffff' : C.bone;
  const outline = [
    proj([-52, 0, 8]),
    proj([-34, -9, 10]),
    proj([24, -11, 10]),
    proj([46, 0, 9]),
    proj([24, 11, 10]),
    proj([-34, 9, 10]),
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
  draw: drawEel,
};

export default LOOK;
