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

  // Orders do nothing while paused.
  const before = await bearerAt(canvas);
  await page.keyboard.press('h');
  await expect(
    page.getByRole('navigation', { name: 'Orders' }).getByRole('button', { name: 'Hold (H)' }),
  ).toHaveAttribute('aria-pressed', 'false');
  await page.waitForTimeout(800);
  expect(await bearerAt(canvas)).toBe(before);

  await page.keyboard.press('Escape');
  await expect(panel).toBeHidden();
});

test('the order bar shows the party order: Attack waits for a click, Hold, then Stop', async ({
  page,
}) => {
  const bar = page.getByRole('navigation', { name: 'Orders' });
  await expect(bar.getByRole('button')).toHaveCount(3);
  const attack = bar.getByRole('button', { name: 'Attack (A)' });
  const hold = bar.getByRole('button', { name: 'Hold (H)' });
  await page.keyboard.press('a');
  await expect(attack).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(attack).toHaveAttribute('aria-pressed', 'false');
  await hold.click();
  await expect(hold).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('s');
  await expect(hold).toHaveAttribute('aria-pressed', 'false');
});

test('target priorities can be removed, added and reordered', async ({ page }) => {
  await page.keyboard.press('1');
  const list = page.getByRole('list', { name: 'Target priorities' });
  const names = async (): Promise<(string | null)[]> => {
    const out: (string | null)[] = [];
    for (const b of await list.getByRole('button').all()) {
      out.push(await b.getAttribute('aria-label'));
    }
    return out;
  };
  await expect.poll(names).toEqual(['Enemies going for the bearer', 'Nearest enemy']);

  // A click removes a priority, and the pool adds one at the end
  await list.getByRole('button', { name: 'Enemies going for the bearer' }).click();
  await expect.poll(names).toEqual(['Nearest enemy']);
  await page.getByRole('button', { name: 'Add Elites and bosses' }).click();
  await expect.poll(names).toEqual(['Nearest enemy', 'Elites and bosses']);

  // Dragging a priority onto a slot moves it there
  await list.getByRole('listitem').nth(1).dragTo(list.getByRole('listitem').nth(0));
  await expect.poll(names).toEqual(['Elites and bosses', 'Nearest enemy']);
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

test('a click steps a spell through Auto, Elites and Off, and the order stays', async ({
  page,
}) => {
  await page.keyboard.press('1');
  const panel = page.getByRole('complementary', { name: 'Orders for Vanguard' });
  // Recruits arrive knowing their 4 spells.
  const spells = panel.getByRole('region', { name: 'Spells' });
  await spells.getByRole('button', { name: 'Challenge, Auto' }).click();
  await spells.getByRole('button', { name: 'Challenge, Elites' }).click();
  await expect(spells.getByRole('button', { name: 'Challenge, Off' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('1');
  await expect(spells.getByRole('button', { name: 'Challenge, Off' })).toBeVisible();
});

test('a level 1 merc has no shard: no spell can be raised', async ({ page }) => {
  await page.keyboard.press('1');
  const panel = page.getByRole('complementary', { name: 'Orders for Vanguard' });
  const spells = panel.getByRole('region', { name: 'Spells' });
  await expect(spells.getByRole('button', { name: 'Challenge, Auto' })).toBeVisible();
  await expect(spells.getByRole('button', { name: /^Raise / })).toHaveCount(0);
});

test('a shard raises a spell a rank, up to the cap of the merc level', async ({ page }) => {
  // `?level=5` starts the party at level 5: 4 shards, and spells stop at rank 3
  await page.goto('/?party=vanguard,ranger&level=5');
  await expect(page.locator('canvas')).toHaveAttribute('data-bearer', /\d/);
  await page.keyboard.press('1');
  const panel = page.getByRole('complementary', { name: 'Orders for Vanguard' });
  const spells = panel.getByRole('region', { name: 'Spells' });
  await spells.getByRole('button', { name: 'Raise Crush' }).click();
  await spells.getByRole('button', { name: 'Raise Crush' }).click();
  await expect(spells.getByLabel('Rank 3 of 3')).toHaveCount(1);
  await spells.getByRole('button', { name: 'Raise Crush' }).click();
  await expect(spells.getByRole('alert')).toContainText('Needs level 6');
});
