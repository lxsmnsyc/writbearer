import { fillPoly, pt } from '../../../draw';
import type { MonsterLook, RigParts } from '../types';

// Two broad dark wings held out wide, beating slowly
function drawVulture({ parts, proj, C, flash }: RigParts, _u: unknown, time: number): void {
  const wing = flash ? '#ffffff' : C.ink;
  const beat = Math.sin(time * 6) * 8;
  for (const side of [-1, 1]) {
    const root = proj([0, side * 5, 28]);
    const fore = proj([10, side * 40, 40 + beat]);
    const tip = proj([-18, side * 50, 34 + beat]);
    const hind = proj([-24, side * 14, 26]);
    parts.push({
      depth: tip.depth + 0.0006,
      draw: (c) => {
        fillPoly(
          c,
          [pt(root.x, root.y), pt(fore.x, fore.y), pt(tip.x, tip.y), pt(hind.x, hind.y)],
          wing,
          C.bone,
        );
      },
    });
  }
}

const LOOK: MonsterLook = {
  base: 'crawler',
  size: 1.0,
  hitFraction: 0.5,
  draw: drawVulture,
};

export default LOOK;
