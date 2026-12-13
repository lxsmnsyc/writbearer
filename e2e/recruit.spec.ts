import { type Page, expect, test } from '@playwright/test';
import {
  card,
  confirmParty,
  enterGuild,
  kinds,
  pick,
  pickProblem,
  pickScreen,
  recruits,
  titlePanel,
} from './support/guild';

// The pick screen offers six recruits, drawn by slot; the player takes four.
const OFFERS = 6;
const PARTY = 4;

const confirm = (page: Page): ReturnType<Page['getByRole']> =>
  pickScreen(page).getByRole('button', { name: 'Confirm the party' });

test('a run begins at the pick screen: six recruits of six jobs', async ({ page }) => {
  await page.goto('/?seed=ASHEN');
  await expect(titlePanel(page)).toBeVisible();
  await enterGuild(page);
  const HIREABLE = await kinds(page, 'HIREABLE');
  const waiting = await recruits(page);
  expect(waiting).toHaveLength(OFFERS);
  expect(new Set(waiting.map((r) => r.name)).size).toBe(OFFERS);
  expect(new Set(waiting.map((r) => r.kind)).size).toBe(OFFERS);
  for (const r of waiting) {
    expect(HIREABLE).toContain(r.kind);
    await expect(card(page, r)).toBeVisible();
  }
});

test('the same seed offers the same recruits', async ({ page }) => {
  const names = async (): Promise<string[]> => {
    await page.goto('/?seed=WRIT');
    await expect.poll(async () => (await recruits(page)).length).toBe(OFFERS);
    return (await recruits(page)).map((r) => `${r.name}/${r.kind}`);
  };
  expect(await names()).toEqual(await names());
});

test('confirm waits for four picks and a fighter, and says why', async ({ page }) => {
  await enterGuild(page);
  const FIGHTERS = await kinds(page, 'FIGHTERS');
  const waiting = await recruits(page);
  const fighters = waiting.filter((r) => FIGHTERS.includes(r.kind));
  const others = waiting.filter((r) => !FIGHTERS.includes(r.kind));
  await expect(confirm(page)).toBeDisabled();
  await expect(await pickProblem(page)).toContainText('4 more');
  // Unpicking puts a recruit back
  await pick(page, waiting[0]);
  await card(page, waiting[0]).click();
  await expect(card(page, waiting[0])).toHaveAttribute('aria-pressed', 'false');
  await expect(pickScreen(page)).toContainText('0 of 4');
  // Without a fighter, four picks still do not confirm
  const noSword = others.slice(0, PARTY);
  if (noSword.length === PARTY) {
    for (const r of noSword) {
      await pick(page, r);
    }
    await expect(confirm(page)).toBeDisabled();
    await expect(await pickProblem(page)).toContainText('fighter');
    for (const r of noSword) {
      await card(page, r).click();
    }
  }
  // A fighter and three others confirm
  const party = [fighters[0], ...waiting.filter((r) => r !== fighters[0])].slice(0, PARTY);
  for (const r of party) {
    await pick(page, r);
  }
  await expect(confirm(page)).toBeEnabled();
  // A party that can set out has no problem to show
  await confirm(page).hover();
  await expect(page.getByRole('tooltip')).toBeHidden();
  // A fifth cannot be added
  const left = waiting.find((r) => !party.includes(r))!;
  await card(page, left).click();
  await expect(card(page, left)).toHaveAttribute('aria-pressed', 'false');
});

test('after confirm the party stands in the Guild House, with no recruit and an open road', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await enterGuild(page);
  const FIGHTERS = await kinds(page, 'FIGHTERS');
  const waiting = await recruits(page);
  const fighter = waiting.find((r) => FIGHTERS.includes(r.kind))!;
  const party = [fighter, ...waiting.filter((r) => r !== fighter)].slice(0, PARTY);
  for (const r of party) {
    await pick(page, r);
  }
  await confirmParty(page);
  const nav = page.getByRole('navigation', { name: 'Party' });
  await expect(nav.getByRole('button')).toHaveCount(PARTY);
  await expect(nav.getByRole('button').first()).toContainText(party[0].name);
  const canvas = page.locator('canvas');
  expect(await canvas.getAttribute('data-recruits')).toBe('');

  // The road east is open: walk to it and click its plate.
  const at = async (i: number): Promise<number> =>
    Number((await canvas.getAttribute('data-bearer'))?.split(',')[i]);
  await page.keyboard.down('w');
  await page.keyboard.down('d');
  await expect.poll(async () => at(1), { timeout: 15000 }).toBeLessThan(11);
  await page.keyboard.up('w');
  await page.keyboard.up('d');
  await page.keyboard.down('d');
  await page.keyboard.down('s');
  await expect.poll(async () => at(0), { timeout: 15000 }).toBeGreaterThan(20);
  await page.keyboard.up('d');
  await page.keyboard.up('s');
  const before = await canvas.getAttribute('data-exits');
  const box = (await canvas.boundingBox())!;
  const [sx, sy] = (before ?? '').split(';')[0].split(',').map(Number);
  await page.mouse.click(box.x + sx * box.width, box.y + sy * box.height);
  // The party leaves: the next area has other exits.
  await expect
    .poll(async () => canvas.getAttribute('data-exits'), { timeout: 30000 })
    .not.toBe(before);
});
