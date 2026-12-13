import { expect, test } from '@playwright/test';
import { clickPost, hoverPost, walkTo } from './support/guild';

test('at the Guild House between phases, the vault keeps an item and one road is open', async ({
  page,
}) => {
  // The walk is slow on a busy machine
  test.setTimeout(120000);
  // `station` starts at the Guild House before area 9's phase, with its keys
  await page.goto('/?party=vanguard,ranger&area=9&station');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-bearer', /\d/);

  // Three roads are laid out, one per phase (the shut ones are listed too).
  const exits = ((await canvas.getAttribute('data-exits')) ?? '').split(';').filter(Boolean);
  expect(exits).toHaveLength(3);

  const panel = page.getByRole('complementary', { name: 'Vault' });
  const merchant = page.getByRole('complementary', { name: 'Merchant' });
  const market = page.getByRole('complementary', { name: 'Market' });

  // Walking up to a post opens nothing: the bearer goes round the merchant
  // (9.5, 14.4), the market stall (14, 14.4) and the vault's post (17.4, 15.6).
  await walkTo(page, { x: 7, z: 8 }, panel);
  await walkTo(page, { x: 19, z: 8 }, panel);
  await walkTo(page, { x: 17.4, z: 15.6 }, panel);
  await page.waitForTimeout(500);
  await expect(panel).toHaveCount(0);
  await expect(merchant).toHaveCount(0);
  await expect(market).toHaveCount(0);

  // A click on the post opens it
  await hoverPost(page, 'station');
  await clickPost(page, 'station');
  await expect(panel).toBeVisible();

  // No paymaster: the post holds only the vault.
  await expect(panel.getByRole('region', { name: 'Wages' })).toHaveCount(0);

  const store = panel.getByRole('list', { name: 'Pack to store' });
  await store.getByRole('button', { name: /^Store Healing Draught/ }).click();
  const vault = panel.getByRole('list', { name: 'Vault' });
  await expect(vault.getByRole('button', { name: /^Take Healing Draught/ })).toBeVisible();
  await panel.getByRole('button', { name: 'Close' }).click();
});
