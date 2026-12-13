import { expect, test } from '@playwright/test';
import { clickPost, hoverPost } from './support/guild';

test('the Guild House merchant buys, builds and sells back', async ({ page }) => {
  // `station` starts at the Guild House before area 1's phase
  await page.goto('/?party=vanguard,ranger&area=1&station');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-bearer', /\d/);

  // The merchant stands west of the market stall
  const panel = page.getByRole('complementary', { name: 'Merchant' });
  // Clicking it opens the panel, from wherever the bearer stands
  await expect(panel).toHaveCount(0);
  await hoverPost(page, 'merchant');
  await clickPost(page, 'merchant');
  await expect(panel).toBeVisible();

  // The pool is grouped: components first, then roles
  await expect(panel.getByRole('region', { name: 'Components' })).toBeVisible();
  await expect(panel.getByRole('region', { name: 'Damage' })).toBeVisible();

  const gold = async (): Promise<number> =>
    Number((await panel.locator('[aria-label="Gold"]').innerText()).trim());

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
