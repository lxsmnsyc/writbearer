import { fillPoly, pt } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// Two broad pale wings, raised over the back
function drawMoth({ parts, proj, C, flash }: RigParts, _u: unknown, time: number): void {
  const wing = flash ? '#ffffff' : C.bone;
  const beat = Math.sin(time * 18) * 6;
  for (const side of [-1, 1]) {
    const root = proj([-4, side * 4, 30]);
    const fore = proj([8, side * 30, 46 + beat]);
    const tip = proj([-14, side * 34, 40 + beat]);
    const hind = proj([-22, side * 12, 32]);
    parts.push({
      depth: tip.depth + 0.0006,
      draw: (c) => {
        fillPoly(
          c,
          [pt(root.x, root.y), pt(fore.x, fore.y), pt(tip.x, tip.y), pt(hind.x, hind.y)],
          wing,
          C.ink,
        );
      },
    });
  }
}

const LOOK: MonsterLook = {
  base: 'crawler',
  size: 0.8,
  hitFraction: 0.5,
  draw: drawMoth,
};

export default LOOK;
