import { expect, test } from '@playwright/test';
import { clickPost, hoverPost } from './support/guild';

test('the Guild House merchant: search, item tree, right-click to buy and sell', async ({
  page,
}) => {
  // `station` starts at the Guild House before area 1's phase
  await page.goto('/?party=vanguard,ranger&area=1&station');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-bearer', /\d/);

  // Clicking the merchant opens the panel, from wherever the bearer stands
  const panel = page.getByRole('complementary', { name: 'Merchant' });
  await expect(panel).toHaveCount(0);
  await hoverPost(page, 'merchant');
  await clickPost(page, 'merchant');
  await expect(panel).toBeVisible();

  // The pool is grouped as icons: components first, then roles
  const components = panel.getByRole('region', { name: 'Components' });
  await expect(components).toBeVisible();
  await expect(panel.getByRole('region', { name: 'Damage' })).toBeVisible();

  // The search takes the typing at once, and hides what does not match
  await page.keyboard.type('plate');
  await expect(components.getByRole('button', { name: 'Iron Plate' })).toBeVisible();
  await expect(components.getByRole('button', { name: 'Whetstone' })).toHaveCount(0);

  const gold = async (): Promise<number> =>
    Number((await panel.locator('[aria-label="Gold"]').innerText()).trim());

  // Right-click buys a component
  const start = await gold();
  await components.getByRole('button', { name: 'Iron Plate' }).click({ button: 'right' });
  await expect(panel.getByText('Bought the Iron Plate.')).toBeVisible();
  expect(start - (await gold())).toBe(100);

  await panel.getByRole('searchbox').fill('');

  // A click shows the item's tree: what it builds from, the held part marked
  const tank = panel.getByRole('region', { name: 'Tank' });
  await tank.getByRole('button', { name: 'Spiked Plate' }).first().click();
  // An item of two roles shows in both, but only the copy clicked is marked
  const support = panel.getByRole('region', { name: 'Support' });
  await support.getByRole('button', { name: 'Vital Charm' }).click();
  await expect(tank.getByRole('button', { name: 'Vital Charm' })).toBeVisible();
  await expect(panel.getByRole('button', { pressed: true })).toHaveCount(1);
  await tank.getByRole('button', { name: 'Spiked Plate' }).first().click();
  const tree = panel.getByRole('complementary', { name: 'Item tree' });
  await expect(
    tree.getByLabel('Builds from').getByRole('button', { name: 'Iron Plate' }),
  ).toBeVisible();
  await expect(tree.getByLabel('Builds into')).toBeVisible();
  await expect(tree.getByTitle('Held')).toHaveCount(1);

  // Right-click buys a built item whole: the missing part, then the build
  const before = await gold();
  await tank.getByRole('button', { name: 'Spiked Plate' }).first().click({ button: 'right' });
  const built = panel.getByText('Bought the Spiked Plate.');
  const poor = panel.getByText(/Spiked Plate costs 200 gold more/);
  await expect(built.or(poor)).toBeVisible();
  const held = panel.getByRole('list', { name: 'Held items' });
  if (await built.isVisible()) {
    expect(before - (await gold())).toBe(200);
    // Right-click sells back, in full in the same visit
    const sold = await gold();
    await held.getByRole('button', { name: 'Worn Spiked Plate' }).click({ button: 'right' });
    await expect(panel.getByText('Sold the Spiked Plate.')).toBeVisible();
    expect((await gold()) - sold).toBe(300);
  } else {
    await held.getByRole('button', { name: 'Worn Iron Plate' }).click({ button: 'right' });
    await expect(panel.getByText('Sold the Iron Plate.')).toBeVisible();
  }

  // The weapon tier is not in the shop: it is raised from the merc's panel
  await expect(panel.getByRole('region', { name: 'Weapon' })).toHaveCount(0);

  await panel.getByRole('button', { name: 'Close' }).click();
  await expect(panel).toHaveCount(0);
});
