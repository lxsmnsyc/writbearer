import { describe, expect, it } from 'vitest';
import { CARD_BY_MONSTER } from '../../src/content/cards';
import { BASE_BY_ID, ITEM_POOL, POTIONS } from '../../src/content/items';
import {
  Compendium,
  type CompendiumData,
  type Entry,
  MONSTER_ORDER,
  type Section,
  compendiumView,
} from '../../src/game/compendium';
import { plainItem } from '../../src/gen/loot';

const book = (): Compendium => new Compendium(false);
const section = (c: Compendium, title: string): Section =>
  compendiumView(c.data).find((s) => s.title === title)!;
const monster = (c: Compendium, i: number): Entry => section(c, 'Monsters').entries[i];

describe('the compendium', () => {
  it('hides a monster until met, and its details until beaten', () => {
    const c = book();
    expect(monster(c, 0)).toMatchObject({ name: '?', known: false, lines: ['Not yet met.'] });
    expect(c.see('mite')).toBe(true);
    expect(c.see('mite')).toBe(false);
    expect(monster(c, 0).name).toBe('Mite');
    expect(monster(c, 0).lines.join(' ')).toContain('Race ?');
    expect(c.beat('mite')).toBe(true);
    expect(c.beat('mite')).toBe(false);
    const known = monster(c, 0);
    expect(known.known).toBe(true);
    expect(known.lines[0]).toBe('Insect · Venom · beaten 2×');
    expect(section(c, 'Monsters').found).toBe(`1 of ${MONSTER_ORDER.length}`);
  });

  it('keeps the Creditor nameless until it is beaten or has risen', () => {
    const c = book();
    const creditor = (): Entry => section(c, 'Monsters').entries[MONSTER_ORDER.indexOf('creditor')];
    expect(creditor().name).toBe('?');
    expect(creditor().lines[0]).toMatch(/bottom of the Hollow/);
    c.end('risen');
    expect(creditor().name).toBe('The Creditor');
    expect(section(c, 'Runs').entries[2].lines).toEqual(['1×']);
  });

  it('never counts a merc raised against the party as a monster', () => {
    const c = book();
    expect(c.beat('vanguard')).toBe(false);
    expect(c.data.beaten).toEqual({});
  });

  it('shows a card’s name once seen, and its effect once acquired', () => {
    const c = book();
    const card = plainItem(CARD_BY_MONSTER.husk);
    const entry = (): Entry =>
      section(c, 'Cards').entries.find((e) => e.name === 'Husk Card') ?? {
        name: '?',
        known: false,
        lines: [],
      };
    expect(entry().name).toBe('?');
    c.seeDrop(card);
    expect(entry().lines).toEqual(['Effect: ?']);
    c.acquire(card);
    expect(entry().known).toBe(true);
    expect(entry().lines[0]).toBe('+10% max health.');
  });

  it('lists the pool and the potions as gear, hidden until acquired', () => {
    const c = book();
    const gear = (): Section => section(c, 'Gear');
    expect(gear().entries).toHaveLength(ITEM_POOL.length + POTIONS.length);
    expect(gear().entries.every((e) => !e.known)).toBe(true);
    c.acquire(plainItem(BASE_BY_ID.get('ironPlate')!));
    c.acquire(plainItem(BASE_BY_ID.get('healingDraught')!));
    expect(
      gear()
        .entries.filter((e) => e.known)
        .map((e) => e.name),
    ).toEqual(['Iron Plate', 'Healing Draught']);
    expect(c.data.bases).toEqual(['ironPlate', 'healingDraught']);
    expect(compendiumView(c.data).map((s) => s.title)).not.toContain('Uniques');
    expect(compendiumView(c.data).map((s) => s.title)).not.toContain('Sets');
  });

  it('merges a record of the old shape, with uniques, set pieces and old gear', () => {
    const old = {
      ...book().data,
      bases: ['hauberk', 'ironPlate'],
      uniques: ['lastContract'],
      pieces: ['wardenHelm'],
    } satisfies CompendiumData & { uniques: string[]; pieces: string[] };
    const c = book();
    c.merge(old);
    const gear = section(c, 'Gear');
    expect(gear.entries.filter((e) => e.known).map((e) => e.name)).toEqual(['Iron Plate']);
    expect(() => compendiumView(c.data)).not.toThrow();
  });

  it('records each merc met once, and gear and cards set in it', () => {
    const c = book();
    const vanguard = { job: 'Vanguard', traits: ['loyal'], level: 5 };
    expect(c.meet(vanguard)).toBe(true);
    expect(c.meet({ ...vanguard })).toBe(false);
    const sword = plainItem(BASE_BY_ID.get('whetstone')!);
    sword.cards = [CARD_BY_MONSTER.crawler];
    c.acquire(sword);
    expect(c.data.cards).toEqual(['crawlerCard']);
    expect(section(c, 'Mercs').entries[0].lines).toEqual(['Vanguard, level 5', 'Loyal']);
  });

  it('merges what earlier runs found with what this one found', () => {
    const earlier = book();
    earlier.beat('husk');
    earlier.end('fallen');
    const now = book();
    now.beat('husk');
    now.see('crawler');
    now.merge(earlier.data);
    expect(now.data.beaten.husk).toBe(2);
    expect(now.data.seen.sort((a, b) => a.localeCompare(b))).toEqual(['crawler', 'husk']);
    expect(now.data.endings.fallen).toBe(1);
  });
});
