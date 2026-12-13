import { type Page, expect, test } from '@playwright/test';
import { pickScreen, recruits, titlePanel } from './support/guild';

const offers = async (page: Page): Promise<string[]> => {
  await expect.poll(async () => (await recruits(page)).length).toBe(6);
  return (await recruits(page)).map((r) => `${r.name}/${r.kind}`);
};

// Opens the seed box under "Enter a seed" on the title panel.
async function openSeed(page: Page): Promise<ReturnType<Page['getByRole']>> {
  await titlePanel(page).getByRole('button', { name: 'Enter a seed' }).click();
  return page.getByRole('form', { name: 'Seed' });
}

test('a new run shows no seed until asked for one', async ({ page }) => {
  await page.goto('/');
  await expect(titlePanel(page).getByRole('button', { name: 'Pick the party' })).toBeVisible();
  await expect(page.getByRole('form', { name: 'Seed' })).toBeHidden();
  await expect(page.getByRole('textbox')).toHaveCount(0);
});

test('a seed typed in gives the same run as its link, and the link can be copied', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/?seed=WRIT');
  const shared = await offers(page);

  await page.goto('/?seed=ASHEN');
  let seed = await openSeed(page);
  const box = seed.getByRole('textbox', { name: 'Seed' });
  await expect(box).toHaveAttribute('placeholder', 'ASHEN');
  await expect(seed.getByRole('button', { name: 'Play' })).toBeDisabled();
  await box.fill(' writ ');
  await seed.getByRole('button', { name: 'Play' }).click();
  // Play sets out on the seed: the pick screen offers the shared run's recruits
  await expect(pickScreen(page)).toBeVisible();
  await expect.poll(async () => offers(page)).toEqual(shared);

  await page.goto('/?seed=WRIT');
  seed = await openSeed(page);
  await seed.getByRole('button', { name: 'Copy link' }).click();
  await expect(seed.getByRole('status')).toBeVisible();
  const link = await page.evaluate(async () => navigator.clipboard.readText());
  expect(new URL(link).search).toBe('?seed=WRIT');

  // The old endless link starts the story run on its seed
  await page.goto('/?seed=WRIT&endless');
  seed = await openSeed(page);
  await expect(seed.getByRole('textbox', { name: 'Seed' })).toHaveAttribute('placeholder', 'WRIT');
  await seed.getByRole('button', { name: 'Copy link' }).click();
  expect(new URL(await page.evaluate(async () => navigator.clipboard.readText())).search).toBe(
    '?seed=WRIT',
  );
});
