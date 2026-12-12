import { expect, test } from '@playwright/test';

test('at the Guild House between phases, the vault keeps an item and one road is open', async ({
  page,
}) => {
  // `station` starts at the Guild House before area 9's phase, with its keys
  await page.goto('/?party=vanguard,ranger&area=9&station');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-bearer', /\d/);

  // Three roads are laid out, one per phase (the shut ones are listed too).
  const exits = ((await canvas.getAttribute('data-exits')) ?? '').split(';').filter(Boolean);
  expect(exits).toHaveLength(3);

  // D and S together walk east and south, to the vault's post.
  await page.keyboard.down('d');
  await page.keyboard.down('s');
  const panel = page.getByRole('complementary', { name: 'Vault' });
  await expect(panel).toBeVisible({ timeout: 10000 });
  await page.keyboard.up('d');
  await page.keyboard.up('s');

  // No paymaster: the post holds only the vault.
  await expect(panel.getByRole('region', { name: 'Wages' })).toHaveCount(0);

  const store = panel.getByRole('list', { name: 'Pack to store' });
  await store.getByRole('button', { name: /^Store Healing Draught/ }).click();
  const vault = panel.getByRole('list', { name: 'Vault' });
  await expect(vault.getByRole('button', { name: /^Take Healing Draught/ })).toBeVisible();
  await panel.getByRole('button', { name: 'Close' }).click();
});
