import { type Locator, expect, test } from '@playwright/test';

async function bearerAt(canvas: Locator): Promise<string> {
  return (await canvas.getAttribute('data-bearer')) ?? '';
}

test.beforeEach(async ({ page }) => {
  await page.goto('/?party=vanguard,ranger');
  await expect(page.locator('canvas')).toHaveAttribute('data-bearer', /\d/);
});

test('1 opens the first merc orders and pauses the game', async ({ page }) => {
  const canvas = page.locator('canvas');
  await page.keyboard.press('1');
  const panel = page.getByRole('complementary', { name: 'Orders for Vanguard' });
  await expect(panel).toBeVisible();

  // Walking does nothing while paused.
  const before = await bearerAt(canvas);
  await page.keyboard.down('d');
  await page.waitForTimeout(800);
  await page.keyboard.up('d');
  expect(await bearerAt(canvas)).toBe(before);

  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
});

test('orders stay with the merc after the panel closes', async ({ page }) => {
  await page.keyboard.press('2');
  const panel = page.getByRole('complementary', { name: 'Orders for Ranger' });
  await panel.getByRole('radio', { name: 'Hold' }).click();
  await expect(panel.getByRole('radio', { name: 'Hold' })).toHaveAttribute('aria-checked', 'true');
  await expect(panel.getByText('Stands its ground')).toBeVisible();
  await page.keyboard.press('Escape');

  await page
    .getByRole('navigation', { name: 'Party' })
    .getByRole('button', { name: /Ranger/ })
    .click();
  await expect(panel.getByRole('radio', { name: 'Hold' })).toHaveAttribute('aria-checked', 'true');
});

test('target priorities can be removed, added and reordered', async ({ page }) => {
  await page.keyboard.press('1');
  const list = page.getByRole('list', { name: 'Target priorities' });
  await expect(list.getByRole('listitem')).toHaveText([
    /Enemies going for the bearer/,
    /Nearest enemy/,
  ]);

  await list.getByRole('listitem').nth(0).getByRole('button', { name: 'Remove' }).click();
  await expect(list.getByRole('listitem')).toHaveText([/Nearest enemy/]);

  await page.getByRole('button', { name: '+ Elites and bosses' }).click();
  await expect(list.getByRole('listitem')).toHaveText([/Nearest enemy/, /Elites and bosses/]);

  await list.getByRole('listitem').nth(1).getByRole('button', { name: 'Move up' }).click();
  await expect(list.getByRole('listitem')).toHaveText([/Elites and bosses/, /Nearest enemy/]);
});

test('clicking a merc on the canvas does not open its orders', async ({ page }) => {
  // Orders open from the party's plates and number keys only, so a click
  // meant for the ground or an item never lands on a merc instead.
  const canvas = page.locator('canvas');
  const mercs = (await canvas.getAttribute('data-mercs')) ?? '';
  const spot = mercs
    .split(';')
    .find((m) => m.startsWith('Vanguard:'))!
    .split(':')[1]
    .split(',')
    .map(Number);
  const box = await canvas.boundingBox();
  if (!box) {
    throw new Error('No canvas');
  }
  // A little above the feet, on the body.
  await page.mouse.click(box.x + box.width * spot[0], box.y + box.height * spot[1] - 20);
  await page.waitForTimeout(300);
  await expect(page.getByRole('complementary', { name: /Orders for/ })).toHaveCount(0);
});

test('each skill can be set to Auto, Elites or Off, and the setting stays', async ({ page }) => {
  await page.keyboard.press('1');
  const panel = page.getByRole('complementary', { name: 'Orders for Vanguard' });
  // Recruits arrive knowing their 4 spells.
  await panel.getByRole('tab', { name: 'Orders' }).click();
  const challenge = panel.getByRole('radiogroup', { name: 'Use Challenge' });
  await expect(challenge.getByRole('radio', { name: 'Auto' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await challenge.getByRole('radio', { name: 'Off' }).click();
  await page.keyboard.press('Escape');
  await page.keyboard.press('1');
  await expect(challenge.getByRole('radio', { name: 'Off' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
});

test('a level 1 merc cannot raise a spell: the cap of its level is rank 1', async ({ page }) => {
  await page.keyboard.press('1');
  const panel = page.getByRole('complementary', { name: 'Orders for Vanguard' });
  await panel.getByRole('tab', { name: /Skills/ }).click();
  const spells = panel.getByRole('region', { name: 'Spells' });
  // A level 1 recruit has no shard yet, and its spells stop at rank 1.
  await spells.getByRole('button', { name: 'Raise Crush' }).click();
  await expect(spells.getByRole('alert')).toContainText('Needs level 2');
});

test('a shard raises a spell a rank, up to the cap of the merc level', async ({ page }) => {
  // `?level=5` starts the party at level 5: 4 shards, and spells stop at rank 3
  await page.goto('/?party=vanguard,ranger&level=5');
  await expect(page.locator('canvas')).toHaveAttribute('data-bearer', /\d/);
  await page.keyboard.press('1');
  const panel = page.getByRole('complementary', { name: 'Orders for Vanguard' });
  await panel.getByRole('tab', { name: /Skills/ }).click();
  const spells = panel.getByRole('region', { name: 'Spells' });
  await spells.getByRole('button', { name: 'Raise Crush' }).click();
  await spells.getByRole('button', { name: 'Raise Crush' }).click();
  await expect(spells.getByText('Rank 3/3')).toBeVisible();
  await spells.getByRole('button', { name: 'Raise Crush' }).click();
  await expect(spells.getByRole('alert')).toContainText('Needs level 6');
});
