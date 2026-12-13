import { For, type JSX, createSignal } from 'solid-js';
import type Game from '../game/game';
import { WARES, sellValue } from '../game/town';
import { BASE_BY_ID } from '../content/items';
import { itemName } from '../gen/loot';
import type { Item } from '../sim/item';
import { iconOr } from './icons';
import { ItemSlot } from './items';
import { Button, Icon, Notice, Panel } from './kit';

interface Props {
  game: Game;
  // Bumped by the game whenever items or gold change
  version: number;
  onClose: () => void;
}

/**
 * The Guild stall's market: buy potions, sell items from the pack. The game
 * is paused while it is open.
 */
export default function Town(props: Props): JSX.Element {
  const [message, setMessage] = createSignal<string | null>(null);
  const v = (): boolean => props.version >= 0;
  const gold = (): number => (v() ? props.game.pack.gold : 0);
  const pack = (): Item[] => (v() ? [...props.game.pack.items] : []);
  const name = (item: Item): string => (v() ? itemName(item) : '');

  const say = (text: string | null): void => {
    setMessage(text);
  };

  return (
    <Panel
      label="Market"
      title="The Market"
      icon="market"
      class="w-[760px]"
      aside={
        <span class="flex h-8 items-center gap-1 text-sm font-semibold text-accent">
          <Icon name="gold" class="size-4" />
          {gold()}
        </span>
      }
      onClose={() => {
        props.onClose();
      }}
    >
      <h3 class="eyebrow mb-2">Wares</h3>
      <ul class="mb-5 grid grid-cols-3 gap-2" aria-label="Wares">
        <For each={WARES}>
          {(ware) => (
            <li class="well flex items-center gap-3 p-2">
              <span class="grid size-11 place-items-center rounded-lg bg-black/30 text-neutral-200">
                <Icon name={iconOr(ware.id, 'healingDraught')} class="size-7" />
              </span>
              <div class="min-w-0 flex-1">
                <p class="truncate text-sm text-neutral-100">{BASE_BY_ID.get(ware.id)?.name}</p>
                <Button
                  size="sm"
                  tone="primary"
                  class="mt-1"
                  aria-label={`Buy ${BASE_BY_ID.get(ware.id)?.name ?? ware.id}`}
                  onClick={() => {
                    say(props.game.buy(ware.id) ?? 'Bought.');
                  }}
                >
                  <Icon name="gold" class="size-3.5" />
                  {ware.price}
                </Button>
              </div>
            </li>
          )}
        </For>
      </ul>
      <h3 class="eyebrow mb-2">Sell from the pack</h3>
      <ul class="flex flex-wrap gap-1.5" aria-label="Sell">
        <For each={pack()} fallback={<li class="text-xs text-neutral-600">The pack is empty.</li>}>
          {(item) => (
            <li class="flex flex-col items-center gap-0.5">
              <ItemSlot
                version={props.version}
                item={item}
                aria-label={`Sell ${name(item)}`}
                onClick={() => {
                  say(props.game.sell(item.uid) ?? `Sold ${name(item)}.`);
                }}
                extra={<p class="text-neutral-400">Click to sell for {sellValue(item)} gold.</p>}
              />
              <span class="text-[10px] text-accent">{sellValue(item)}g</span>
            </li>
          )}
        </For>
      </ul>

      <Notice text={message()} tone="info" />
    </Panel>
  );
}
