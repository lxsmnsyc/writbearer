import { type Page, expect, test } from '@playwright/test';
import { openSetup, pickScreen, recruits, runSetup, titlePanel } from './support/guild';

const offers = async (page: Page): Promise<string[]> => {
  await expect.poll(async () => (await recruits(page)).length).toBe(6);
  return (await recruits(page)).map((r) => r.kind);
};

test('the main menu draws no world and holds Start, Compendium and Settings', async ({ page }) => {
  await page.goto('/');
  const menu = titlePanel(page);
  for (const name of ['Start', 'Compendium', 'Settings']) {
    await expect(menu.getByRole('button', { name })).toBeVisible();
  }
  await expect(page.locator('canvas')).toBeHidden();
  await expect(page.getByRole('textbox')).toHaveCount(0);
});

test('the setup takes a seed and a rating, and Escape goes back', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/?seed=WRIT');
  const shared = await offers(page);

  await page.goto('/');
  await openSetup(page);
  const setup = runSetup(page);
  const box = setup.getByRole('textbox', { name: 'Seed' });
  // The seed stays folded away until asked for
  await expect(box).toHaveCount(0);
  // Only ratings 0 and 1 are open on a fresh profile
  await expect(setup.getByRole('radio', { name: 'Rating 1' })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await expect(setup.getByRole('radio', { name: 'Rating 2, locked' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(titlePanel(page)).toBeVisible();

  await openSetup(page);
  await setup.getByRole('button', { name: 'Play a set seed' }).click();
  await expect(box).toBeFocused();
  await box.fill(' writ ');
  await setup.getByRole('button', { name: 'Copy link' }).click();
  const link = await page.evaluate(async () => navigator.clipboard.readText());
  expect(new URL(link).search).toBe('?seed=WRIT');
  await setup.getByRole('button', { name: 'Begin' }).click();
  // Begin rolls the run on the seed: the pick screen offers the shared run's recruits
  await expect(pickScreen(page)).toBeVisible();
  await expect(page.locator('canvas')).toBeHidden();
  await expect.poll(async () => offers(page)).toEqual(shared);

  // Back from the pick returns to the setup
  await page.keyboard.press('Escape');
  await expect(runSetup(page)).toBeVisible();
});

test('a shared link fills the setup with its seed', async ({ page }) => {
  await page.goto('/?seed=WRIT&endless');
  await openSetup(page);
  await expect(runSetup(page).getByRole('textbox', { name: 'Seed' })).toHaveValue('WRIT');
});
