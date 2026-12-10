import { expect, test } from '@playwright/test';

test('at a Waystation, the post asks no wages, and the vault keeps an item', async ({ page }) => {
  await page.goto('/?party=vanguard,ranger&area=9&station');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-bearer', /\d/);

  // D and S together walk east along the road, past the post.
  await page.keyboard.down('d');
  await page.keyboard.down('s');
  const panel = page.getByRole('complementary', { name: 'Waystation' });
  await expect(panel).toBeVisible({ timeout: 10000 });
  await page.keyboard.up('d');
  await page.keyboard.up('s');

  // A Waystation offers no upgrades.
  await expect(page.getByRole('complementary', { name: /upgrade$/ })).toHaveCount(0);

  // No paymaster: the post holds only the vault.
  await expect(panel.getByRole('region', { name: 'Wages' })).toHaveCount(0);
  await expect(panel).not.toContainText('wage');

  const store = panel.getByRole('list', { name: 'Pack to store' });
  await store.getByRole('button', { name: /^Store Healing Draught/ }).click();
  const vault = panel.getByRole('list', { name: 'Vault' });
  await expect(vault.getByRole('button', { name: /^Take Healing Draught/ })).toBeVisible();

  // Walking over the north road's exit does not take it.
  // D walks north-east on the floor, then D and S together walk east.
  await panel.getByRole('button', { name: 'Close' }).click();

  const party = page.getByRole('navigation', { name: 'Party' });
  await expect(party).not.toContainText('Low morale');
  await page.keyboard.down('d');
  await expect
    .poll(async () => Number((await canvas.getAttribute('data-bearer'))?.split(',')[1]), {
      timeout: 10000,
    })
    .toBeLessThan(7.2);
  await page.keyboard.down('s');
  await expect
    .poll(async () => Number((await canvas.getAttribute('data-bearer'))?.split(',')[0]), {
      timeout: 40000,
    })
    .toBeGreaterThan(26.5);
  await page.keyboard.up('d');
  await page.keyboard.up('s');
  await expect(party).not.toContainText('Low morale');

  // Clicking its plate takes it: both mercs go on, their morale untouched.
  const exits = ((await canvas.getAttribute('data-exits')) ?? '').split(';');
  const [sx, sy] = exits[0].split(',').map(Number);
  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error('No canvas');
  }
  await page.mouse.click(box.x + sx * box.width, box.y + sy * box.height);
  await expect(canvas).not.toHaveAttribute('data-exits', exits.join(';'), { timeout: 40000 });
  await expect(party).not.toContainText('Low morale');
  await expect(party.getByRole('button')).toHaveCount(2);
});
