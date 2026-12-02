import { expect, test } from '@playwright/test';
import { enterGuild, hire, kinds, recruits, titlePanel } from './support/guild';

test('a run is saved as it enters the first area, and can be continued after a reload', async ({
  page,
}) => {
  await page.goto('/?seed=WRIT');
  await expect(titlePanel(page).getByRole('button', { name: /Continue the last run/ })).toHaveCount(
    0,
  );
  // The seed's first room lies east of the Guild House, where this walk goes.
  await enterGuild(page, '/?seed=WRIT');
  // Only a fighter lets the Guild send the party out.
  const FIGHTERS = await kinds(page, 'FIGHTERS');
  const fighter = (await recruits(page)).find((r) => FIGHTERS.includes(r.kind))!;
  const name = fighter.name;
  await hire(page, fighter);

  // The road out of the Guild House: north first, clear of the recruits, then
  // east, then click its plate.
  const canvas = page.locator('canvas');
  await page.keyboard.down('w');
  await page.keyboard.down('d');
  await expect
    .poll(async () => Number((await canvas.getAttribute('data-bearer'))?.split(',')[1]), {
      timeout: 15000,
    })
    .toBeLessThan(11);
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
  // One click sends the bearer to the plate. A second would send it back to
  // the plate after it set out on the area beyond.
  const exits = ((await canvas.getAttribute('data-exits')) ?? '').split(';');
  const [sx, sy] = exits[0].split(',').map(Number);
  await page.mouse.click(box.x + sx * box.width, box.y + sy * box.height);
  // The run start offers each merc a legendary, if its job has any. The game
  // waits for each offer. Take the first card of each that appears.
  const offer = page.getByRole('complementary', { name: 'Legendary upgrade' });
  await offer
    .first()
    .waitFor({ timeout: 3000 })
    .catch(() => {});
  while (await offer.isVisible()) {
    await offer.getByRole('button').first().click();
  }
  // The recruits not hired leave once the party leaves the Guild House.
  await expect
    .poll(async () => (await canvas.getAttribute('data-recruits')) ?? '', { timeout: 30000 })
    .toBe('');

  // The save is written in the background; wait until the slot holds it.
  await expect
    .poll(async () =>
      page.evaluate(
        async () =>
          new Promise<string | null>((resolve) => {
            const open = indexedDB.open('writbearer', 2);
            open.onsuccess = () => {
              const get = open.result
                .transaction('run', 'readonly')
                .objectStore('run')
                .get('suspended');
              get.onsuccess = () => {
                const save: unknown = get.result;
                resolve(
                  typeof save === 'object' && save !== null && 'seed' in save
                    ? String(save.seed)
                    : null,
                );
              };
              get.onerror = () => {
                resolve(null);
              };
            };
            open.onerror = () => {
              resolve(null);
            };
          }),
      ),
    )
    .toBe('WRIT');

  await page.goto('/');
  const resume = titlePanel(page).getByRole('button', { name: /Continue the last run/ });
  await expect(resume).toContainText('Seed WRIT');
  await expect(resume).toContainText('The outskirts and the approach, area 1');
  await resume.click();
  await expect(titlePanel(page)).toBeHidden();
  const party = page.getByRole('navigation', { name: 'Party' });
  await expect(party.getByRole('button')).toHaveCount(1);
  await expect(party.getByRole('button').first()).toContainText(name);
  // The recruits not hired stayed at the Guild House: there is no bench.
  expect((await canvas.getAttribute('data-recruits')) ?? '').toBe('');
});
