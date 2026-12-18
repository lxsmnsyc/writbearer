import { expect, test } from '@playwright/test';
import { walk } from './support/walk';

test('at the tomb the seal breaks, the player loses control, and the run ends', async ({
  page,
}) => {
  // The fight plays out in real time, which runs slow while other tests share the machine.
  test.setTimeout(150000);
  await page.goto('/?party=vanguard,ranger&tomb');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-finale', 'none');

  // Down and right on screen walks east, to the sarcophagus.
  await walk(
    page,
    'downRight',
    async () => (await canvas.getAttribute('data-finale')) === 'fighting',
  );
  await expect(canvas).toHaveAttribute('data-finale', 'fighting', { timeout: 15000 });

  // Orders no longer reach anyone.
  const hold = page.getByRole('navigation', { name: 'Orders' }).getByRole('button', {
    name: 'Hold (H)',
  });
  await page.keyboard.press('h');
  await expect(hold).toHaveAttribute('aria-pressed', 'false');

  // Mercs can still be looked at.
  await page.keyboard.press('1');
  await expect(page.getByRole('complementary', { name: 'Orders for Vanguard' })).toBeVisible();
  await page.keyboard.press('Escape');

  // Two level 1 mercs stand no chance: the Creditor rises.
  await expect(canvas).toHaveAttribute('data-finale', 'risen', { timeout: 120000 });
});
