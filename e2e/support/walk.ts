import type { Page } from '@playwright/test';

/** A way across the screen: right, up and right, or down and right. */
export type Way = 'right' | 'upRight' | 'downRight';

// Where a right-click sends the party for each way, as a share of the canvas.
// The camera keeps the bearer near the middle.
const SPOT: Record<Way, [number, number]> = {
  right: [0.85, 0.5],
  upRight: [0.8, 0.2],
  downRight: [0.8, 0.8],
};

/** Right-clicks a share of the canvas: a Move there. */
export async function rightClickAt(page: Page, fx: number, fy: number): Promise<void> {
  const box = await page.locator('canvas').boundingBox();
  if (!box) {
    throw new Error('No canvas');
  }
  await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy, { button: 'right' });
}

/**
 * Moves the party one way with right-clicks, again each moment, until `done`
 * says so or the time runs out.
 */
export async function walk(
  page: Page,
  way: Way,
  done: () => Promise<boolean>,
  timeout = 15000,
): Promise<void> {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await done()) {
      return;
    }
    await rightClickAt(page, SPOT[way][0], SPOT[way][1]);
    await page.waitForTimeout(250);
  }
}
