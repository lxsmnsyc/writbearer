import { describe, expect, it } from 'vitest';
import { spawnMerc } from '../../src/content/roster';
import { RunStreams, Stream } from '../../src/core/seed';
import { Pack, Vault, storeInVault, takeFromVault } from '../../src/game/inventory';
import { spawnParty } from '../../src/game/stage';
import { leave } from '../../src/game/game/areas';
import type GameState from '../../src/game/game/state';
import { Morale, moraleOf } from '../../src/sim/morale';
import { plainItem } from '../../src/gen/loot';
import { generateWaystation, navFor } from '../../src/gen/stage';
import { BASE_BY_ID } from '../../src/content/items';
import Sim from '../../src/sim/sim';
import { Side } from '../../src/sim/types';

const station = (): ReturnType<typeof generateWaystation> =>
  generateWaystation(new RunStreams('ASHEN').area(1, Stream.Layout, 1008), 8);

describe('morale', () => {
  it('never costs the party a merc: a broken one goes on with it into the next area', () => {
    const sim = new Sim(1);
    spawnParty(sim, station(), []);
    const maren = spawnMerc(sim, 'ranger', 10, 3, 11, undefined, { name: 'Maren' });
    maren.morale = 0;
    expect(moraleOf(maren)).toBe(Morale.Broken);
    // Only what leaving reads before the road: reading the stage stops the
    // walk on, since the next area needs the whole game.
    class Stop extends Error {}
    const said: string[] = [];
    const g = {
      sim,
      hooks: {},
      say: (text: string) => said.push(text),
      get stage(): never {
        throw new Stop();
      },
    } as unknown as GameState; // oxlint-disable-line typescript/no-unsafe-type-assertion
    expect(() => {
      leave(g, 0);
    }).toThrow(Stop);
    expect(sim.living(Side.Party)).toContain(maren);
    expect(said).toEqual([]);
  });
});

describe('the vault', () => {
  it('takes items from the pack and gives them back', () => {
    const pack = new Pack();
    const vault = new Vault();
    const sword = plainItem(BASE_BY_ID.get('armingSword')!);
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
    const mail = plainItem(BASE_BY_ID.get('hauberk')!);
    vault.items.push(mail);
    while (pack.add(plainItem(BASE_BY_ID.get('hauberk')!))) {
      // Fill the pack to its weight limit.
    }
    expect(takeFromVault(pack, vault, mail.uid)).toMatch(/heavy|full/);
    expect(vault.items).toEqual([mail]);
  });
});

describe('the Waystation', () => {
  it('is safe, has the post, and the road on is open', () => {
    const stage = station();
    expect(stage.packs).toHaveLength(0);
    expect(stage.boss).toBeUndefined();
    expect(stage.station).toBeDefined();
    expect(stage.props.some((p) => p.kind === 'post')).toBe(true);
    const nav = navFor(stage);
    for (const goal of [stage.station!, stage.exit]) {
      const end = nav.path(stage.entrance, goal).at(-1)!;
      expect(Math.hypot(end.x - goal.x, end.z - goal.z)).toBeLessThan(1);
    }
  });
});
