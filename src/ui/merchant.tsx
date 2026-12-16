import { For, type JSX, Show, createMemo, createSignal } from 'solid-js';
import type Game from '../game/game';
import {
  buildsInto,
  costToBuild,
  isPoolItem,
  makeItem,
  partsOf,
  priceOf,
  sellPrice,
  shopGroups,
} from '../game/recipes';
import { itemLines, itemName } from '../gen/loot';
import { labelColor } from '../render/renderer';
import { type Item, type ItemBase, SLOT_INDEXES, type ItemSlot as Slot } from '../sim/item';
import type Unit from '../sim/unit';
import { ItemSlot } from './items';
import { Button, Icon, Notice, Panel, Segmented } from './kit';

interface Props {
  game: Game;
  // Bumped by the game whenever items or gold change
  version: number;
  onClose: () => void;
}

// The pool as the shop lists it; it never changes during a run
const GROUPS = shopGroups();

// What a search matches in each item: its name and every line of its card
const SEARCH_TEXT = new Map<ItemBase, string>();
for (const group of GROUPS) {
  for (const base of group.items) {
    SEARCH_TEXT.set(base, `${base.name} ${itemLines(makeItem(base, 0)).join(' ')}`.toLowerCase());
  }
}

// A held copy the shop can sell back: where it is, and the item
interface Owned {
  from: { uid: number } | { slot: Slot };
  item: Item;
}

/**
 * The Guild House's item merchant, as DotA 2's shop: every item as an icon,
 * a search, and the chosen item's recipe tree beside them. Hover shows an
 * item's card, a click shows its tree, a right-click buys it, missing parts
 * and all. Right-clicking a held item sells it. The game is paused while it
 * is open.
 */
export default function Merchant(props: Props): JSX.Element {
  const [message, setMessage] = createSignal<string | null>(null);
  const [query, setQuery] = createSignal('');
  const [viewed, setViewed] = createSignal<ItemBase | null>(null);
  const mercs = (): Unit[] => props.game.mercsOf();
  const [chosen, setChosen] = createSignal<Unit | null>(mercs().at(0) ?? null);
  const v = (): boolean => props.version >= 0;
  const gold = (): number => (v() ? props.game.pack.gold : 0);
  const merc = (): Unit | null => (v() ? chosen() : null);
  const visit = (): number => (v() ? props.game.merchantVisit : 0);

  // The gold a right-click spends: the plain price, or what is still owed to build it
  function getCost(base: ItemBase): number {
    if (!v()) {
      return 0;
    }
    return base.recipe ? costToBuild(base, { pack: props.game.pack, merc: merc() }) : priceOf(base);
  }

  // The merchant's items the chosen merc wears, then the pack's
  const owned = (): Owned[] => {
    const out: Owned[] = [];
    if (!v()) {
      return out;
    }
    const m = merc();
    for (const slot of SLOT_INDEXES) {
      const item = m?.equipment.get(slot);
      if (item && isPoolItem(item.base)) {
        out.push({ from: { slot }, item });
      }
    }
    for (const item of props.game.pack.items) {
      if (isPoolItem(item.base)) {
        out.push({ from: { uid: item.uid }, item });
      }
    }
    return out;
  };

  // How many copies of each base the chosen merc and the pack hold
  const held = createMemo(() => {
    const counts = new Map<ItemBase, number>();
    for (const o of owned()) {
      counts.set(o.item.base, (counts.get(o.item.base) ?? 0) + 1);
    }
    return counts;
  });

  // Each group with only the items the search matches
  const shown = createMemo(() => {
    const words = query().trim().toLowerCase().split(/\s+/);
    const out: { title: string; items: ItemBase[] }[] = [];
    for (const group of GROUPS) {
      const items: ItemBase[] = [];
      for (const base of group.items) {
        const text = SEARCH_TEXT.get(base) ?? '';
        let hit = true;
        for (const word of words) {
          if (!text.includes(word)) {
            hit = false;
            break;
          }
        }
        if (hit) {
          items.push(base);
        }
      }
      if (items.length > 0) {
        out.push({ title: group.title, items });
      }
    }
    return out;
  });

  function buy(base: ItemBase): void {
    const why = props.game.purchaseItem(base.id, merc());
    setMessage(why ?? `Bought the ${base.name}.`);
  }

  function sell(o: Owned): void {
    const name = itemName(o.item);
    const why = props.game.sellItem(o.from, merc());
    setMessage(why ?? `Sold the ${name}.`);
  }

  // A shop item: hover for its card, click for its tree, right-click to buy
  function Tile(tile: { base: ItemBase; size?: 'sm' | 'md' }): JSX.Element {
    return (
      <ItemSlot
        version={props.version}
        item={makeItem(tile.base, 0)}
        size={tile.size ?? 'sm'}
        aria-label={tile.base.name}
        aria-pressed={viewed() === tile.base}
        dim={getCost(tile.base) > gold()}
        class={viewed() === tile.base ? 'ring-2 ring-accent!' : ''}
        onClick={() => {
          setViewed(tile.base);
        }}
        onContextMenu={(e) => {
          e.preventDefault();
          buy(tile.base);
        }}
        extra={
          <p class="flex items-center gap-1 text-neutral-400">
            <Icon name="gold" class="size-3.5 text-accent" />
            <span class="font-semibold text-accent">{getCost(tile.base)}</span>
            <span class="ml-auto text-[11px] text-neutral-500">Right-click to buy</span>
          </p>
        }
      />
    );
  }

  return (
    <Panel
      label="Merchant"
      title="The item merchant"
      icon="market"
      class="w-[1000px] max-w-[calc(100%-2rem)]"
      aside={
        <span
          class="flex h-8 items-center gap-1 text-sm font-semibold text-accent tabular-nums"
          aria-label="Gold"
        >
          <Icon name="gold" class="size-4" />
          {gold()}
        </span>
      }
      onClose={() => {
        props.onClose();
      }}
    >
      <div class="mb-3 flex items-center gap-3">
        <label class="flex h-9 flex-1 items-center gap-2 rounded-lg bg-black/40 px-3 ring-1 ring-white/10 focus-within:ring-accent/60">
          <Icon name="search" class="size-4 text-neutral-500" />
          <input
            type="search"
            aria-label="Search the shop"
            placeholder="Search"
            class="min-w-0 flex-1 bg-transparent text-sm text-neutral-100 outline-none placeholder:text-neutral-600"
            value={query()}
            ref={(el) => {
              // DotA's shop: typing goes straight into the search. A frame
              // later, so the click that opened the shop does not take focus back.
              requestAnimationFrame(() => {
                el.focus();
              });
            }}
            onInput={(e) => {
              setQuery(e.currentTarget.value);
            }}
          />
        </label>
        <Show when={mercs().length > 0}>
          <Segmented<Unit | null>
            label="Merc"
            size="sm"
            options={mercs().map((m) => ({ value: m, name: m.name }))}
            value={chosen()}
            onChange={(m) => {
              setChosen(m);
              setMessage(null);
            }}
          />
        </Show>
      </div>

      <div class="flex min-h-0 gap-4">
        <div class="h-[46vh] min-w-0 flex-1 overflow-y-auto pr-1">
          <For
            each={shown()}
            fallback={<p class="py-8 text-center text-xs text-neutral-500">No item matches.</p>}
          >
            {(group) => (
              <section class="mb-3" aria-label={group.title}>
                <h3 class="eyebrow mb-1.5">{group.title}</h3>
                <ul class="flex flex-wrap gap-1.5">
                  <For each={group.items}>
                    {(base) => (
                      <li>
                        <Tile base={base} />
                      </li>
                    )}
                  </For>
                </ul>
              </section>
            )}
          </For>
        </div>

        <ItemTree
          base={viewed()}
          held={held()}
          version={props.version}
          cost={(b) => getCost(b)}
          gold={gold()}
          onView={(b) => {
            setViewed(b);
          }}
          onBuy={(b) => {
            buy(b);
          }}
        />
      </div>

      <section class="mt-3 flex items-center gap-3" aria-label="Sell back">
        <h3 class="eyebrow shrink-0">Sell</h3>
        <ul class="flex min-h-11 flex-wrap gap-1.5" aria-label="Held items">
          <For
            each={owned()}
            fallback={<li class="self-center text-xs text-neutral-600">Nothing to sell.</li>}
          >
            {(o) => (
              <li>
                <ItemSlot
                  version={props.version}
                  item={o.item}
                  size="sm"
                  placement="top"
                  aria-label={`${'slot' in o.from ? 'Worn' : 'Packed'} ${itemName(o.item)}`}
                  onClick={() => {
                    setViewed(o.item.base);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    sell(o);
                  }}
                  extra={
                    <p class="flex items-center gap-1 text-neutral-400">
                      <Icon name="gold" class="size-3.5 text-accent" />
                      <span class="font-semibold text-accent">{sellPrice(o.item, visit())}</span>
                      <span class="ml-auto text-[11px] text-neutral-500">Right-click to sell</span>
                    </p>
                  }
                />
              </li>
            )}
          </For>
        </ul>
      </section>

      <Notice text={message()} tone="info" />
    </Panel>
  );
}

interface TreeProps {
  base: ItemBase | null;
  // Copies held by the chosen merc and the pack
  held: Map<ItemBase, number>;
  version: number;
  cost: (base: ItemBase) => number;
  gold: number;
  onView: (base: ItemBase) => void;
  onBuy: (base: ItemBase) => void;
}

/**
 * The chosen item's tree, as DotA 2 shows it: what it builds into above, the
 * item, then its parts and fee below, each part with its own parts. Parts
 * already held are marked.
 */
function ItemTree(props: TreeProps): JSX.Element {
  // Which parts a held copy covers, by path ("1" for the second part, "0.1"
  // for its parent's second), claimed top down as the purchase plans it
  const covered = createMemo(() => {
    const out = new Set<string>();
    const base = props.base;
    if (!base) {
      return out;
    }
    const left = new Map(props.held);
    const claim = (b: ItemBase, path: string): boolean => {
      const n = left.get(b) ?? 0;
      if (n > 0) {
        left.set(b, n - 1);
        out.add(path);
        return true;
      }
      return false;
    };
    const parts = partsOf(base);
    const open: number[] = [];
    for (const [i, part] of parts.entries()) {
      if (!claim(part, String(i))) {
        open.push(i);
      }
    }
    for (const i of open) {
      for (const [j, sub] of partsOf(parts[i]).entries()) {
        claim(sub, `${i}.${j}`);
      }
    }
    return out;
  });

  // One node of the tree: a part's icon, marked when a held copy covers it
  function Node(node: { base: ItemBase; size?: 'sm' | 'md'; path?: string }): JSX.Element {
    return (
      <span class="relative">
        <ItemSlot
          version={props.version}
          item={makeItem(node.base, 0)}
          size={node.size ?? 'sm'}
          placement="left"
          aria-label={node.base.name}
          onClick={() => {
            props.onView(node.base);
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            props.onBuy(node.base);
          }}
          extra={
            <p class="flex items-center gap-1 text-neutral-400">
              <Icon name="gold" class="size-3.5 text-accent" />
              <span class="font-semibold text-accent">{props.cost(node.base)}</span>
              <span class="ml-auto text-[11px] text-neutral-500">Right-click to buy</span>
            </p>
          }
        />
        <Show when={node.path !== undefined && covered().has(node.path)}>
          <span
            class="pointer-events-none absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-accent text-neutral-950"
            title="Held"
          >
            <Icon name="check" class="size-2.5" />
          </span>
        </Show>
      </span>
    );
  }

  // The recipe's fee, as DotA's recipe scroll
  function Fee(fee: { gold: number }): JSX.Element {
    return (
      <span
        class="grid size-11 place-items-center rounded-lg bg-black/30 text-[11px] font-semibold text-accent ring-1 ring-white/10"
        title={`Recipe fee: ${fee.gold} gold`}
        aria-label={`Recipe fee ${fee.gold} gold`}
      >
        <Icon name="gold" class="size-3.5" />
        {fee.gold}
      </span>
    );
  }

  return (
    <aside class="well flex w-72 shrink-0 flex-col p-3" aria-label="Item tree">
      <Show
        when={props.base}
        keyed
        fallback={
          <p class="m-auto px-4 text-center text-xs text-neutral-500">
            Click an item to see what it builds from and into.
          </p>
        }
      >
        {(base) => (
          <div class="flex min-h-0 flex-1 flex-col">
            <Show when={buildsInto(base).length > 0}>
              <h4 class="eyebrow mb-1.5">Builds into</h4>
              <div class="mb-3 flex flex-wrap gap-1.5" aria-label="Builds into">
                <For each={buildsInto(base)}>{(b) => <Node base={b} />}</For>
              </div>
            </Show>

            <div class="flex items-center gap-3">
              <Node base={base} size="md" />
              <div class="min-w-0">
                <p
                  class="truncate text-sm font-semibold"
                  style={{ color: labelColor(makeItem(base, 0)) }}
                >
                  {base.name}
                </p>
                <p class="flex items-center gap-1 text-xs text-accent tabular-nums">
                  <Icon name="gold" class="size-3.5" />
                  {props.cost(base)}
                  <Show when={props.cost(base) !== priceOf(base)}>
                    <span class="text-neutral-500">of {priceOf(base)}</span>
                  </Show>
                </p>
              </div>
            </div>

            <Show when={base.recipe}>
              {(recipe) => (
                <div class="mt-3" aria-label="Builds from">
                  <h4 class="eyebrow mb-1.5">Builds from</h4>
                  <div class="flex items-start gap-2">
                    <For each={partsOf(base)}>
                      {(part, i) => (
                        <div class="flex flex-col items-center gap-1.5">
                          <Node base={part} path={String(i())} />
                          <Show when={part.recipe}>
                            <div class="flex gap-1 rounded-lg bg-black/20 p-1">
                              <For each={partsOf(part)}>
                                {(sub, j) => <Node base={sub} path={`${i()}.${j()}`} />}
                              </For>
                            </div>
                          </Show>
                        </div>
                      )}
                    </For>
                    <Fee gold={recipe().fee} />
                  </div>
                </div>
              )}
            </Show>

            <ul class="mt-3 min-h-0 flex-1 space-y-0.5 overflow-y-auto text-xs text-neutral-300">
              <For each={itemLines(makeItem(base, 0))}>
                {(line) => (
                  <li classList={{ 'pl-3 text-neutral-400': line.startsWith('  ') }}>
                    {line.trim()}
                  </li>
                )}
              </For>
            </ul>

            <Button
              tone="primary"
              class="mt-3 w-full"
              aria-label={`Buy ${base.name}`}
              disabled={props.cost(base) > props.gold}
              onClick={() => {
                props.onBuy(base);
              }}
            >
              Buy
              <Icon name="gold" class="size-3.5" />
              {props.cost(base)}
            </Button>
          </div>
        )}
      </Show>
    </aside>
  );
}
