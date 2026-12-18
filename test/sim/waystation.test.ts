import { describe, expect, it } from 'vitest';
import RNG from '../../src/core/rng';
import { Pack, Vault, storeInVault, takeFromVault } from '../../src/game/inventory';
import { plainItem } from '../../src/gen/loot';
import { generateGuild, navFor } from '../../src/gen/stage';
import { BASE_BY_ID } from '../../src/content/items';

const station = (): ReturnType<typeof generateGuild> =>
  generateGuild(new RNG(8), ['fork', 'fork', 'fork']);

describe('the vault', () => {
  it('takes items from the pack and gives them back', () => {
    const pack = new Pack();
    const vault = new Vault();
    const sword = plainItem(BASE_BY_ID.get('whetstone')!);
    pack.add(sword);
    expect(storeInVault(pack, vault, sword.uid)).toBeNull();
    expect(pack.items).toHaveLength(0);
    expect(vault.items).toEqual([sword]);
    expect(takeFromVault(pack, vault, sword.uid)).toBeNull();
    expect(pack.items).toEqual([sword]);
    expect(vault.items).toHaveLength(0);
  });

  it('keeps an item that does not fit in the pack', () => {
    const pack = new Pack();
    const vault = new Vault();
    const mail = plainItem(BASE_BY_ID.get('ironPlate')!);
    vault.items.push(mail);
    while (pack.add(plainItem(BASE_BY_ID.get('ironPlate')!))) {
      // Fill the pack to its weight limit.
    }
    expect(takeFromVault(pack, vault, mail.uid)).toMatch(/heavy|full/);
    expect(vault.items).toEqual([mail]);
  });
});

describe('the Guild House vault', () => {
  it('is safe, has the post, and the open road is reachable', () => {
    const stage = station();
    expect(stage.packs).toHaveLength(0);
    expect(stage.boss).toBeUndefined();
    expect(stage.station).toBeDefined();
    expect(stage.props.some((p) => p.kind === 'post')).toBe(true);
    const nav = navFor(stage);
    for (const goal of [stage.station!, stage.exit, stage.town!]) {
      const end = nav.path(stage.entrance, goal).at(-1)!;
      expect(Math.hypot(end.x - goal.x, end.z - goal.z)).toBeLessThan(1);
    }
  });
});
