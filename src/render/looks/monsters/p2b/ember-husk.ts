import { fillPoly, pt } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// Charred black, with three embers glowing on the chest and shoulder
function drawEmbers({ parts, proj, sk, C, flash }: RigParts): void {
  const glow = flash ? '#ffffff' : C.flame;
  const spots: [number, number, number][] = [
    [6, -4, -18],
    [6, 5, -26],
    [2, -9, -8],
  ];
  for (const [f, s, h] of spots) {
    const p = proj([sk.head[0] + f, sk.head[1] + s, sk.head[2] + h]);
    parts.push({
      depth: p.depth + 0.0007,
      draw: (c) => {
        fillPoly(
          c,
          [pt(p.x - 1, p.y - 1), pt(p.x + 1, p.y - 1), pt(p.x + 1, p.y + 1), pt(p.x - 1, p.y + 1)],
          glow,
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
  paper: 'ink',
  draw: drawEmbers,
};

export default LOOK;
