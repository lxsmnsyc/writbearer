import { expect, test } from '@playwright/test';
import { titlePanel } from './support/guild';

test('Settings replaces the title, lists the credits and closes with Escape', async ({ page }) => {
  await page.goto('/?seed=ASHEN');
  const picker = titlePanel(page);
  await picker.getByRole('button', { name: 'Settings' }).click();
  const settings = page.getByRole('complementary', { name: 'Settings' });
  await expect(settings).toBeVisible();
  await expect(picker).toBeHidden();
  await expect(settings.getByRole('tab', { name: 'Credits' })).toBeVisible();
  await expect(settings.getByRole('link', { name: 'game-icons.net' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(settings).toBeHidden();
  await expect(picker).toBeVisible();
});
