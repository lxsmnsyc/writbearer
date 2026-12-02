import { expect, test } from '@playwright/test';

test('M opens the layer map, from the start to the boss, and closes it', async ({ page }) => {
  await page.goto('/?party=vanguard,ranger');
  await expect(page.locator('canvas')).toHaveAttribute('data-bearer', /\d/);
  await page.keyboard.press('m');
  const map = page.getByRole('complementary', { name: 'Map' });
  await expect(map).toBeVisible();
  await expect(map).toContainText('The outskirts and the approach');
  await expect(map.getByLabel('Area 1: Hunt')).toHaveCount(1);
  await expect(map.getByLabel(/^Area 5: /)).not.toHaveCount(0);
  await expect(map.getByLabel(/^Area 4: /).filter({ hasText: 'Camp' })).not.toHaveCount(0);
  await page.keyboard.press('m');
  await expect(map).toBeHidden();
});
