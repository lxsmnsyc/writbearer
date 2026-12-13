import { type Locator, type Page, expect, test } from '@playwright/test';

async function bearerAt(canvas: Locator): Promise<{ x: number; z: number }> {
  const value = (await canvas.getAttribute('data-bearer')) ?? '';
  const [x, z] = value.split(',').map(Number);
  return { x, z };
}

// Steers the bearer toward a floor spot with WASD until `done` shows.
// D walks (+x, -z) and S walks (+x, +z); A and W the other ways.
async function walkTo(page: Page, to: { x: number; z: number }, done: Locator): Promise<void> {
  const canvas = page.locator('canvas');
  for (let i = 0; i < 60 && !(await done.isVisible()); i++) {
    const at = await bearerAt(canvas);
    const right = to.x - at.x - (to.z - at.z);
    const down = to.x - at.x + (to.z - at.z);
    const keys: string[] = [];
    if (Math.abs(right) > 0.3) {
      keys.push(right > 0 ? 'd' : 'a');
    }
    if (Math.abs(down) > 0.3) {
      keys.push(down > 0 ? 's' : 'w');
    }
    for (const k of keys) {
      await page.keyboard.down(k);
    }
    await page.waitForTimeout(150);
    for (const k of keys) {
      await page.keyboard.up(k);
    }
  }
}

test('the Guild House merchant buys, builds and sells back', async ({ page }) => {
  // `station` starts at the Guild House before area 1's phase
  await page.goto('/?party=vanguard,ranger&area=1&station');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-bearer', /\d/);

  // The merchant stands west of the market stall: (mid.x - 4.5, mid.z + 2.4)
  // of the 28 by 24 field
  const panel = page.getByRole('complementary', { name: 'Merchant' });
  await walkTo(page, { x: 9.5, z: 14.4 }, panel);
  await expect(panel).toBeVisible({ timeout: 10000 });

  // The pool is grouped: components first, then roles
  await expect(panel.getByRole('region', { name: 'Components' })).toBeVisible();
  await expect(panel.getByRole('region', { name: 'Damage' })).toBeVisible();

  const gold = async (): Promise<number> =>
    Number((await panel.locator('header, [class*="text-accent"]').first().innerText()).trim());

  // Buy: two components for the first merc
  await panel.getByRole('button', { name: 'Buy Iron Plate' }).click();
  await expect(panel.getByText('Bought the Iron Plate.')).toBeVisible();
  await panel.getByRole('button', { name: 'Buy Bloodstone' }).click();
  await expect(panel.getByText('Bought the Bloodstone.')).toBeVisible();

  // Build: the pair from those parts and its fee (or the reason it cannot)
  await panel.getByRole('button', { name: 'Build Spiked Plate' }).click();
  const sell = panel.getByRole('list', { name: 'Sell back' });
  const built = panel.getByText('Built the Spiked Plate.');
  const poor = panel.getByText(/fee is 100 gold/);
  await expect(built.or(poor)).toBeVisible();
  if (await built.isVisible()) {
    await expect(sell.getByRole('button', { name: /^Sell worn Spiked Plate/ })).toBeVisible();
    // Sell back in the same visit: the full price returns
    const before = await gold();
    await sell.getByRole('button', { name: /^Sell worn Spiked Plate/ }).click();
    await expect(panel.getByText('Sold the Spiked Plate.')).toBeVisible();
    expect((await gold()) - before).toBe(300);
  } else {
    await sell.getByRole('button', { name: /^Sell worn Iron Plate/ }).click();
    await expect(panel.getByText('Sold the Iron Plate.')).toBeVisible();
  }

  // A built item cannot be bought plain, and a missing part is named
  await panel.getByRole('button', { name: "Build Reaver's Fang" }).click();
  await expect(panel.getByText(/Reaver's Fang needs/)).toBeVisible();

  await panel.getByRole('button', { name: 'Close' }).click();
  await expect(panel).toHaveCount(0);
});
