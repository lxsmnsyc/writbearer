import { AREA_EFFECT_NAME, type AreaEffectId } from '../../content/area-effects';
import { effectsOf } from '../../content/area-effects/run';
import { Rank, Side } from '../../sim/types';
import type Unit from '../../sim/unit';
import type { Fogs } from '../fog';
import { C } from '../palette';
import type { Frame } from '../renderer';
import { look } from '../rig';
import { barHeight, seen } from './figures';
import { SCALE, type Scene } from './scene';

// The bearer's shout, over its head for a moment. Leaves the 13px label
// font set after it.
export function drawCallout(s: Scene, f: Frame): void {
  const { out } = s;
  if (f.callout && f.sim.bearer) {
    const r = f.views.rig(f.sim.bearer, f.alpha);
    const b = s.body(r.x, r.z);
    out.font = '600 17px Inter, system-ui, sans-serif';
    out.fillStyle = C.gold;
    out.fillText(f.callout, b.x * SCALE - s.sub.x, (b.y - 46 * look.zoom) * SCALE - s.sub.y);
    out.font = '600 13px Inter, system-ui, sans-serif';
  }
}

// Who waits in the area, named over its head: a Guild House recruit, or
// whoever stands at an Event.
export function drawFigureLabels(s: Scene, f: Frame, fog: Fogs): void {
  const { out } = s;
  for (const w of f.figures) {
    if (!w.label || fog.visible(w.x, w.z) <= 0.5) {
      continue;
    }
    const b = s.iso(w.x, w.z);
    const text = w.label;
    const x = b.x * SCALE - s.sub.x;
    const y = (b.y - 52 * look.zoom) * SCALE - s.sub.y;
    const width = out.measureText(text).width + 8;
    out.fillStyle = 'rgba(0,0,0,0.65)';
    out.fillRect(x - width / 2, y - 14, width, 18);
    out.fillStyle = C.gold;
    out.fillText(text, x, y);
  }
}

/**
 * The floor label of an elite: an elite large monster is named "Elite" and
 * its kind; a mini-boss shows its title and the skill it has of its own.
 * The area effects it holds follow.
 */
export function eliteLabel(u: Unit, held: readonly AreaEffectId[]): string {
  // Step 1: the name, or the title and skill of a mini-boss
  const parts = [u.named ? u.name : `Elite ${u.name}`];
  if (u.named && u.skills.length > 0) {
    parts.push(u.skills[u.skills.length - 1].name);
  }
  // Step 2: the area effects it holds
  for (const id of held) {
    parts.push(AREA_EFFECT_NAME[id]);
  }
  return parts.join(' · ');
}

// An elite's name over it once seen, with the floor label of an elite large
// monster, the skill of a mini-boss and the area effects it holds, so the
// threat can be read before the fight. Sets its own, smaller font.
export function drawEliteLabels(s: Scene, f: Frame, fog: Fogs): void {
  const { out } = s;
  out.font = '600 11px Inter, system-ui, sans-serif';
  const effects = effectsOf(f.sim);
  for (const u of f.sim.living(Side.Monster)) {
    if (u.rank !== Rank.Elite) {
      continue;
    }
    const r = f.views.rig(u, f.alpha);
    if (seen(fog, u, r.x, r.z) < 0.5) {
      continue;
    }
    const b = s.body(r.x, r.z);
    const text = eliteLabel(u, effects.of(u));
    const x = b.x * SCALE - s.sub.x;
    const y = (b.y - (barHeight(u) + 6) * look.zoom) * SCALE - s.sub.y;
    const width = out.measureText(text).width + 8;
    out.fillStyle = 'rgba(0,0,0,0.65)';
    out.fillRect(x - width / 2, y - 12, width, 16);
    out.fillStyle = '#e8a0a0';
    out.fillText(text, x, y);
  }
}
