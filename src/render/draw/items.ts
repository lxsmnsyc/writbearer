import { itemName } from '../../gen/loot';
import type { GroundItem } from '../../game/inventory';
import { type Item, ItemType, specialOf } from '../../sim/item';
import type { Fogs } from '../fog';
import { C } from '../palette';
import type { Frame } from '../renderer';
import { SCALE, type Scene } from './scene';

/** The glint over an item on the floor: a unique or a set piece has one. Plain items have none. */
const glintOf = (item: Item): string | undefined => {
  const special = specialOf(item);
  if (special === null) {
    return undefined;
  }
  return special === 'unique' ? C.gold : C.teal;
};

/** The color of an item's label: gold for a unique, green for a set piece, plain otherwise. */
export function labelColor(item: Item): string {
  if (item.base.type === ItemType.Gold) {
    return C.gold;
  }
  // As Diablo 2's uniques: a darker gold, and its sets: green
  const special = specialOf(item);
  if (special === null) {
    return '#cfcac0';
  }
  return special === 'unique' ? '#b08a52' : '#6fc25a';
}

/** The height of an item's floor label, in screen pixels. */
export const LABEL_HEIGHT = 18;

/** Where an item's floor label was drawn this frame, in screen pixels. */
export interface ItemLabel {
  item: GroundItem;
  x: number;
  y: number;
  w: number;
}

// Items on the floor: a small shape for what it is, and a glint on uniques and set pieces.
export function drawItems(s: Scene, f: Frame, fog: Fogs): void {
  const { ctx } = s;
  for (const g of f.ground) {
    if (fog.visible(g.x, g.z) < 0.5) {
      continue;
    }
    const b = s.iso(g.x, g.z);
    const { type } = g.item.base;
    if (type === ItemType.Gold) {
      ctx.fillStyle = C.gold;
      ctx.fillRect(b.x - 1, b.y, 2, 1);
      ctx.fillRect(b.x + 1, b.y - 1, 1, 1);
      continue;
    }
    if (type === ItemType.Potion) {
      // A small flask: red for healing, teal for mana.
      ctx.fillStyle = C.ink;
      ctx.fillRect(b.x - 1, b.y - 4, 3, 4);
      ctx.fillStyle = g.item.base.potion?.health ? C.blood : C.teal;
      ctx.fillRect(b.x - 1, b.y - 2, 3, 2);
      ctx.fillStyle = C.bone;
      ctx.fillRect(b.x, b.y - 5, 1, 1);
      continue;
    }
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(b.x - 3, b.y, 7, 2);
    ctx.fillStyle = type === ItemType.Weapon || type === ItemType.Accessory ? C.bone : C.cloth;
    if (type === ItemType.Weapon) {
      ctx.fillRect(b.x - 3, b.y - 1, 6, 1);
      ctx.fillRect(b.x - 4, b.y - 2, 1, 3);
    } else if (type === ItemType.Accessory) {
      ctx.fillRect(b.x, b.y - 1, 1, 1);
    } else {
      ctx.fillRect(b.x - 2, b.y - 2, 5, 3);
    }
    const glint = glintOf(g.item);
    if (glint && Math.sin(f.time * 4 + g.item.uid) > 0) {
      ctx.fillStyle = glint;
      ctx.fillRect(b.x + 2, b.y - 3, 1, 1);
    }
  }
}

// Item names over the floor, as Diablo 2's labels, in the item's color.
// Each label drawn is pushed to `labels`, for clicks. Drawn on the screen,
// in the font and alignment the caller set.
export function drawItemLabels(s: Scene, f: Frame, fog: Fogs, labels: ItemLabel[]): void {
  const { out } = s;
  for (const g of f.ground) {
    if (fog.visible(g.x, g.z) < 0.5) {
      continue;
    }
    const b = s.iso(g.x, g.z);
    const x = b.x * SCALE - s.sub.x;
    let y = (b.y - 4) * SCALE - s.sub.y;
    const name = itemName(g.item);
    const w = out.measureText(name).width + 8;
    // Labels that would overlap stack upward, as Diablo 2's do.
    const overlaps = (ty: number): boolean =>
      labels.some((l) => Math.abs(l.x - x) < (l.w + w) / 2 && Math.abs(l.y - ty) < LABEL_HEIGHT);
    while (overlaps(y)) {
      y -= LABEL_HEIGHT;
    }
    labels.push({ item: g, x, y, w });
    out.fillStyle = 'rgba(0,0,0,0.65)';
    out.fillRect(x - w / 2, y - 14, w, LABEL_HEIGHT);
    out.fillStyle = labelColor(g.item);
    out.fillText(name, x, y);
  }
}
