import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/?party=vanguard,ranger');
  await expect(page.locator('canvas')).toHaveAttribute('data-bearer', /\d/);
});

test('I opens the inventory: 4 empty item slots and the weapon tier of each merc', async ({
  page,
}) => {
  await page.keyboard.press('i');
  const panel = page.getByRole('complementary', { name: 'Inventory' });
  await expect(panel).toBeVisible();
  const slots = panel.getByRole('list', { name: 'Item slots' });
  await expect(slots.getByRole('listitem')).toHaveCount(4);

  await panel.getByRole('tab', { name: 'Ranger' }).click();
  await expect(panel.getByLabel('Weapon')).toContainText('Hunting Bow, tier 1 of 3');
  await panel.getByRole('tab', { name: 'Vanguard' }).click();
  await expect(panel.getByLabel('Weapon')).toContainText('tier 1 of 3');

  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
});

test('potions go from the pack onto a belt, and Q drinks one', async ({ page }) => {
  await page.keyboard.press('i');
  const panel = page.getByRole('complementary', { name: 'Inventory' });
  const pack = panel.getByRole('list', { name: 'Pack' });
  const belt = panel.getByRole('list', { name: 'Belt' });
  await panel.getByRole('tab', { name: 'Vanguard' }).click();
  await expect(belt).toContainText('Healing Draught ×2');
  await pack.getByRole('button', { name: 'Healing Draught ×4', exact: true }).click();
  await expect(belt).toContainText('Healing Draught ×5');
  await expect(pack.getByRole('button', { name: 'Healing Draught', exact: true })).toBeVisible();

  await page.keyboard.press('Escape');
  await page.keyboard.press('q');
  await page.keyboard.press('i');
  await expect(pack.getByRole('button', { name: /^Healing Draught/ })).toHaveCount(0);
});
