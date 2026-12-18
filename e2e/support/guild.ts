import { type Locator, type Page, expect } from '@playwright/test';
import { rightClickAt } from './walk';

// The start of a run: the main menu, the run setup, then the pick screen
// with its six recruits, then the party in the Guild House.

export interface Recruit {
  kind: string;
  x: number;
  y: number;
}

/** The main menu, before a run. */
export const titlePanel = (page: Page): ReturnType<Page['getByRole']> =>
  page.getByRole('region', { name: 'Main menu' });

/** The run setup Start opens: the rating and the seed. */
export const runSetup = (page: Page): ReturnType<Page['getByRole']> =>
  page.getByRole('region', { name: 'New run' });

/** Opens the run setup from the main menu. */
export async function openSetup(page: Page): Promise<void> {
  await titlePanel(page).getByRole('button', { name: 'Start' }).click();
  await expect(runSetup(page)).toBeVisible();
}

/** The recruits on offer, as the canvas publishes them (jobs; the spot is unused). */
export async function recruits(page: Page): Promise<Recruit[]> {
  const value = (await page.locator('canvas').getAttribute('data-recruits')) ?? '';
  return value
    .split(';')
    .filter(Boolean)
    .map((r) => {
      const [kind, at] = r.split(':');
      const [x, y] = at.split(',').map(Number);
      return { kind, x, y };
    });
}

/** The pick screen, before the run. */
export const pickScreen = (page: Page): ReturnType<Page['getByRole']> =>
  page.getByRole('complementary', { name: 'Pick the party' });

/** A recruit's card on the pick screen, named for its job: "The Duelist". */
export const card = (page: Page, recruit: Recruit): ReturnType<Page['getByRole']> =>
  pickScreen(page).getByRole('button', { name: new RegExp(`^The ${recruit.kind}$`, 'i') });

/** Why the party cannot be confirmed yet, from the tooltip on the confirm button. */
export async function pickProblem(page: Page): Promise<Locator> {
  await pickScreen(page).getByRole('button', { name: 'Confirm the party' }).locator('..').hover();
  return page.getByRole('tooltip');
}

/** Opens a run at a seed and goes on to the pick screen. */
export async function enterGuild(page: Page, url = '/?seed=ASHEN'): Promise<void> {
  await page.goto(url);
  await openSetup(page);
  await runSetup(page).getByRole('button', { name: 'Begin' }).click();
  await expect(runSetup(page)).toBeHidden();
  await expect(pickScreen(page)).toBeVisible();
  await expect.poll(async () => (await recruits(page)).length).toBeGreaterThan(0);
}

/** Picks a recruit on the pick screen. */
export async function pick(page: Page, recruit: Recruit): Promise<void> {
  const c = card(page, recruit);
  await c.click();
  await expect(c).toHaveAttribute('aria-pressed', 'true');
}

/** Confirms the party and waits for the pick screen to close. */
export async function confirmParty(page: Page): Promise<void> {
  await pickScreen(page).getByRole('button', { name: 'Confirm the party' }).click();
  await expect(pickScreen(page)).toBeHidden();
}

/**
 * Takes a recruit in a party of four and confirms it: the recruit first, then
 * fighters, then any, so the road out is open.
 */
export async function hire(page: Page, recruit: Recruit): Promise<void> {
  const FIGHTERS = await kinds(page, 'FIGHTERS');
  const all = await recruits(page);
  const rest = all.filter((r) => r.kind !== recruit.kind);
  const order = [
    ...rest.filter((r) => FIGHTERS.includes(r.kind)),
    ...rest.filter((r) => !FIGHTERS.includes(r.kind)),
  ];
  const party = [recruit, ...order].slice(0, 4);
  if (!party.some((r) => FIGHTERS.includes(r.kind))) {
    party[3] = order.find((r) => FIGHTERS.includes(r.kind))!;
  }
  for (const r of party) {
    await pick(page, r);
  }
  await confirmParty(page);
}

// A list of job kinds from the recruits module the dev server runs, such as
// HIREABLE. The job modules import their icons through the icons plugin,
// which only the server has.
export async function kinds(page: Page, name: 'HIREABLE' | 'FIGHTERS'): Promise<string[]> {
  const path = '/src/content/recruits.ts';
  return page.evaluate(
    async ([from, key]) => {
      const mod: unknown = await import(from);
      const list: unknown =
        mod !== null && typeof mod === 'object'
          ? Object.getOwnPropertyDescriptor(mod, key)?.value
          : [];
      const out: string[] = [];
      for (const kind of Array.isArray(list) ? list : []) {
        out.push(String(kind));
      }
      return out;
    },
    [path, name] as const,
  );
}

async function bearerAt(canvas: Locator): Promise<{ x: number; z: number }> {
  const value = (await canvas.getAttribute('data-bearer')) ?? '';
  const [x, z] = value.split(',').map(Number);
  return { x, z };
}

// Steers the bearer toward a floor spot with right-clicks until `done`
// shows. Stops on arrival too. Right on screen is (+x, -z) and down is
// (+x, +z).
export async function walkTo(
  page: Page,
  to: { x: number; z: number },
  done: Locator,
): Promise<void> {
  const canvas = page.locator('canvas');
  for (let i = 0; i < 100 && !(await done.isVisible()); i++) {
    const at = await bearerAt(canvas);
    const right = to.x - at.x - (to.z - at.z);
    const down = to.x - at.x + (to.z - at.z);
    if (Math.abs(right) <= 0.3 && Math.abs(down) <= 0.3) {
      return;
    }
    // A short step from the middle of the screen, where the bearer is
    const fx = 0.5 + Math.sign(right) * Math.min(0.15, Math.abs(right) * 0.03);
    const fy = 0.5 + Math.sign(down) * Math.min(0.15, Math.abs(down) * 0.03);
    await rightClickAt(page, fx, fy);
    await page.waitForTimeout(250);
  }
}

/** A Guild House post the canvas publishes: the merchant, the market stall or the vault. */
export type Post = 'merchant' | 'town' | 'station';

/** A post's spot on the screen, in pixels of the page. */
export async function postSpot(page: Page, post: Post): Promise<{ x: number; y: number }> {
  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  const value = ((await canvas.getAttribute('data-posts')) ?? '')
    .split(';')
    .find((p) => p.startsWith(`${post}:`));
  expect(value, `${post} is published`).toBeDefined();
  const [sx, sy] = value!.split(':')[1].split(',').map(Number);
  return { x: box.x + sx * box.width, y: box.y + sy * box.height };
}

/** Hovers a post: the cursor shows it can be clicked. */
export async function hoverPost(page: Page, post: Post): Promise<void> {
  const at = await postSpot(page, post);
  await page.mouse.move(at.x, at.y);
  await expect(page.locator('canvas')).toHaveCSS('cursor', 'pointer');
}

/** Clicks a post, from wherever the bearer stands. */
export async function clickPost(page: Page, post: Post): Promise<void> {
  const at = await postSpot(page, post);
  await page.mouse.click(at.x, at.y, { button: 'right' });
}
