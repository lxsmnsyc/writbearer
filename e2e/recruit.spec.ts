import { expect, test } from '@playwright/test';
import { enterGuild, hire, kinds, recruits, talkTo, titlePanel } from './support/guild';

// The Guild House offers six recruits, drawn by slot.
const OFFERS = 6;

test('a run begins in the Guild House: six recruits of six jobs, hired for free', async ({
  page,
}) => {
  await page.goto('/?seed=ASHEN');
  await expect(titlePanel(page)).toBeVisible();
  await enterGuild(page);
  const HIREABLE = await kinds(page, 'HIREABLE');
  const FIGHTERS = await kinds(page, 'FIGHTERS');
  const waiting = await recruits(page);
  expect(waiting).toHaveLength(OFFERS);
  expect(new Set(waiting.map((r) => r.name)).size).toBe(OFFERS);
  expect(new Set(waiting.map((r) => r.kind)).size).toBe(OFFERS);
  for (const r of waiting) {
    expect(HIREABLE).toContain(r.kind);
  }

  const party = page.getByRole('navigation', { name: 'Party' });
  const fighter = waiting.find((r) => FIGHTERS.includes(r.kind))!;
  await hire(page, fighter);
  await expect(party.getByRole('button')).toHaveCount(1);
  await expect(party.getByRole('button').first()).toContainText(fighter.name);

  // Hiring costs no gold.
  const next = (await recruits(page))[0];
  const dialog = await talkTo(page, next);
  await expect(dialog.getByRole('button', { name: `Hire ${next.name}` })).toBeVisible();
  await expect(dialog).not.toContainText('gold');
});

test('the same seed offers the same recruits', async ({ page }) => {
  const names = async (): Promise<string[]> => {
    await page.goto('/?seed=WRIT');
    await expect.poll(async () => (await recruits(page)).length).toBe(OFFERS);
    return (await recruits(page)).map((r) => `${r.name}/${r.kind}`);
  };
  expect(await names()).toEqual(await names());
});

test('four of the six may be hired; the other two stay at the Guild House', async ({ page }) => {
  test.setTimeout(180_000);
  await enterGuild(page);
  const party = page.getByRole('navigation', { name: 'Party' });
  // A fighter first, since the road needs one; then any three.
  const FIGHTERS = await kinds(page, 'FIGHTERS');
  const waiting = await recruits(page);
  const fighter = waiting.find((r) => FIGHTERS.includes(r.kind))!;
  const order = [fighter, ...waiting.filter((r) => r !== fighter)];
  for (let n = 1; n <= 4; n++) {
    const next = (await recruits(page)).find((r) => r.name === order[n - 1].name)!;
    await hire(page, next);
    await expect(party.getByRole('button')).toHaveCount(n);
  }
  const left = await recruits(page);
  expect(left).toHaveLength(2);
  expect(left.map((r) => r.name).sort()).toEqual([order[4].name, order[5].name].sort());
  const dialog = await talkTo(page, left[0]);
  await dialog.getByRole('button', { name: /^Hire / }).click();
  await expect(dialog.getByText('The party is full: 4 mercs at most.')).toBeVisible();
  await expect(party.getByRole('button')).toHaveCount(4);
  expect(await recruits(page)).toHaveLength(2);
});

test('the road out stays shut until a fighter is hired', async ({ page }) => {
  await enterGuild(page);
  const cleric = (await recruits(page)).find((r) => r.kind === 'cleric')!;
  await hire(page, cleric);
  const canvas = page.locator('canvas');
  // North first, clear of the recruits and the market stall, then east to the road.
  const at = async (i: number): Promise<number> =>
    Number((await canvas.getAttribute('data-bearer'))?.split(',')[i]);
  await page.keyboard.down('w');
  await page.keyboard.down('d');
  await expect.poll(async () => at(1), { timeout: 15000 }).toBeLessThan(11);
  await page.keyboard.up('w');
  await page.keyboard.up('d');
  await page.keyboard.down('d');
  await page.keyboard.down('s');
  await expect
    .poll(async () => Number((await canvas.getAttribute('data-bearer'))?.split(',')[0]), {
      timeout: 15000,
    })
    .toBeGreaterThan(20);
  await page.keyboard.up('d');
  await page.keyboard.up('s');
  const box = (await canvas.boundingBox())!;
  const [sx, sy] = ((await canvas.getAttribute('data-exits')) ?? '').split(',').map(Number);
  await page.mouse.click(box.x + sx * box.width, box.y + sy * box.height);
  await page.waitForTimeout(3000);
  // Still in the Guild House, its other recruits waiting
  expect((await recruits(page)).length).toBe(OFFERS - 1);
});
