import { For, type JSX, createSignal } from 'solid-js';
import type Game from '../game/game';
import { itemName } from '../gen/loot';
import type { Item } from '../sim/item';
import { ItemSlot } from './items';
import { Icon, Notice, Panel } from './kit';

interface Props {
  game: Game;
  // Bumped by the game whenever items or gold change, so the panel reads them again
  version: number;
  onClose: () => void;
}

/**
 * The Guild's post at the Guild House: the vault. The
 * game is paused while it is open.
 */
export default function Station(props: Props): JSX.Element {
  const [message, setMessage] = createSignal<string | null>(null);
  const gold = (): number => (props.version >= 0 ? props.game.pack.gold : 0);
  const pack = (): Item[] => (props.version >= 0 ? [...props.game.pack.items] : []);
  const vault = (): Item[] => (props.version >= 0 ? [...props.game.vault.items] : []);
  const name = (item: Item): string => (props.version >= 0 ? itemName(item) : '');
  const free = (): number[] =>
    Array.from({ length: Math.max(0, props.game.vault.slots - vault().length) }, (_, i) => i);

  return (
    <Panel
      label="Vault"
      title="The Guild House vault"
      icon="waystation"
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
      <section class="grid grid-cols-2 gap-5" aria-label="Vault">
        <div>
          <h3 class="eyebrow mb-2">Pack</h3>
          <ul class="flex flex-wrap gap-1.5" aria-label="Pack to store">
            <For each={pack()} fallback={<li class="text-xs text-neutral-600">Empty.</li>}>
              {(item) => (
                <li>
                  <ItemSlot
                    version={props.version}
                    item={item}
                    aria-label={`Store ${name(item)}`}
                    onClick={() => {
                      setMessage(props.game.store(item.uid));
                    }}
                    extra={<p class="text-neutral-500">Click to store it in the vault.</p>}
                  />
                </li>
              )}
            </For>
          </ul>
        </div>
        <div>
          <h3 class="eyebrow mb-2">
            Vault · {vault().length} / {props.game.vault.slots}
          </h3>
          <ul class="flex flex-wrap gap-1.5" aria-label="Vault">
            <For each={vault()}>
              {(item) => (
                <li>
                  <ItemSlot
                    version={props.version}
                    item={item}
                    aria-label={`Take ${name(item)}`}
                    onClick={() => {
                      setMessage(props.game.takeOut(item.uid));
                    }}
                    extra={<p class="text-neutral-500">Click to take it into the pack.</p>}
                  />
                </li>
              )}
            </For>
            <For each={free()}>
              {() => (
                <li aria-hidden="true" class="size-14 rounded-lg bg-black/25 ring-1 ring-white/3" />
              )}
            </For>
          </ul>
          <p class="mt-2 text-[11px] text-neutral-600">
            What you store here is safe, but it opens only at the Guild House.
          </p>
        </div>
      </section>
      <Notice text={message()} />
    </Panel>
  );
}
