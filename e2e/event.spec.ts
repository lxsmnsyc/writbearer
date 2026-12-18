import { expect, test } from '@playwright/test';
import { walk } from './support/walk';

test('at an Event, a choice is made and says what came of it', async ({ page }) => {
  await page.goto('/?party=vanguard,ranger&area=4&event=toll');
  await expect(page.locator('canvas')).toHaveAttribute('data-bearer', /\d/);

  // Down and right on screen walks east, to where the guard bars the road.
  const event = page.getByRole('complementary', { name: 'The toll' });
  await walk(page, 'downRight', async () => event.isVisible(), 10000);
  await expect(event).toBeVisible();

  await expect(event).toContainText('Old King’s guard');
  await event.getByRole('button', { name: /Pay the toll/ }).click();
  await expect(event.getByRole('status')).toContainText('step aside');

  await event.getByRole('button', { name: 'Go on' }).click();
  await expect(event).toBeHidden();
});
