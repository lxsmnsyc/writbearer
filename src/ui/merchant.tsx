import { For, type JSX, Show, createSignal } from 'solid-js';
import type Game from '../game/game';
import {
  costToBuild,
  isPoolItem,
  makeItem,
  nextWeapon,
  partsOf,
  priceOf,
  sellPrice,
  shopGroups,
} from '../game/recipes';
import { itemLines, itemName } from '../gen/loot';
import { type Item, type ItemBase, SLOT_INDEXES, type ItemSlot as Slot } from '../sim/item';
import type Unit from '../sim/unit';
import { type WeaponLevel, type WeaponTier, weaponOf } from '../sim/weapon';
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

/**
 * The Guild House's item merchant, as DotA 2's shop: buy components, build
 * pairs and finished items from exact parts plus a fee, sell items back, and
 * raise each merc's weapon a tier. Bought items go on the chosen merc's free
 * slots, else into the pack. The game is paused while it is open.
 */
export default function Merchant(props: Props): JSX.Element {
  const [message, setMessage] = createSignal<string | null>(null);
  const mercs = (): Unit[] => props.game.mercsOf();
  const [chosen, setChosen] = createSignal<Unit | null>(mercs().at(0) ?? null);
  const v = (): boolean => props.version >= 0;
  const gold = (): number => (v() ? props.game.pack.gold : 0);
  const merc = (): Unit | null => (v() ? chosen() : null);
  const visit = (): number => (v() ? props.game.merchantVisit : 0);
  // What the button asks: the plain price, or the gold still owed to build it
  const cost = (base: ItemBase): number => {
    if (!v()) {
      return 0;
    }
    return base.recipe ? costToBuild(base, { pack: props.game.pack, merc: merc() }) : priceOf(base);
  };
  const worn = (): { slot: Slot; item: Item }[] => {
    const m = merc();
    const out: { slot: Slot; item: Item }[] = [];
    for (const slot of SLOT_INDEXES) {
      const item = m?.equipment.get(slot);
      if (item && isPoolItem(item.base)) {
        out.push({ slot, item });
      }
    }
    return out;
  };
  const packItems = (): Item[] =>
    v() ? props.game.pack.items.filter((i) => isPoolItem(i.base)) : [];
  const weapon = (): {
    now: WeaponTier;
    level: WeaponLevel;
    next: ReturnType<typeof nextWeapon>;
  } | null => {
    const m = merc();
    if (!v() || !m || m.weaponLevel === null) {
      return null;
    }
    return { now: weaponOf(m.kind, m.weaponLevel), level: m.weaponLevel, next: nextWeapon(m) };
  };

  const say = (why: string | null, done: string): void => {
    setMessage(why ?? done);
  };

  return (
    <Panel
      label="Merchant"
      title="The item merchant"
      icon="market"
      class="w-[900px]"
      aside={
        <span
          class="flex h-8 items-center gap-1 text-sm font-semibold text-accent"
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
      <Show when={mercs().length > 0}>
        <div class="mb-4 flex items-center gap-3">
          <span class="eyebrow">For</span>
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
        </div>
      </Show>

      <Show when={weapon()}>
        {(w) => (
          <section class="well mb-4 flex items-center gap-3 p-2" aria-label="Weapon">
            <div class="min-w-0 flex-1">
              <p class="text-sm text-neutral-100">
                {w().now.name}, tier {w().level} of 3
              </p>
              <p class="text-xs text-neutral-500">
                {w().next ? `Next: ${w().next!.name}. Not refunded.` : 'At its last tier.'}
              </p>
            </div>
            <Show when={w().next}>
              {(next) => (
                <Button
                  size="sm"
                  tone="primary"
                  aria-label={`Raise weapon to ${next().name}`}
                  onClick={() => {
                    const m = merc();
                    if (m) {
                      say(props.game.raiseWeapon(m), `${m.name} now wields the ${next().name}.`);
                    }
                  }}
                >
                  <Icon name="gold" class="size-3.5" />
                  {next().cost}
                </Button>
              )}
            </Show>
          </section>
        )}
      </Show>

      <div class="max-h-[46vh] overflow-y-auto pr-1">
        <For each={GROUPS}>
          {(group) => (
            <section class="mb-4" aria-label={group.title}>
              <h3 class="eyebrow mb-2">{group.title}</h3>
              <ul class="grid grid-cols-2 gap-2">
                <For each={group.items}>
                  {(base) => (
                    <li class="well flex items-center gap-3 p-2">
                      <ItemSlot
                        version={props.version}
                        item={makeItem(base, 0)}
                        aria-label={base.name}
                      />
                      <div class="min-w-0 flex-1">
                        <p class="truncate text-sm text-neutral-100">{base.name}</p>
                        <p class="truncate text-[11px] text-neutral-500">
                          {base.recipe
                            ? `${partsOf(base)
                                .map((p) => p.name)
                                .join(' + ')} + ${base.recipe.fee}`
                            : itemLines(makeItem(base, 0)).slice(0, 2).join(', ')}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        tone="primary"
                        aria-label={`${base.recipe ? 'Build' : 'Buy'} ${base.name}`}
                        onClick={() => {
                          const m = merc();
                          say(
                            base.recipe
                              ? props.game.buildItem(base.id, m)
                              : props.game.buyItem(base.id, m),
                            `${base.recipe ? 'Built' : 'Bought'} the ${base.name}.`,
                          );
                        }}
                      >
                        <Icon name="gold" class="size-3.5" />
                        {cost(base)}
                      </Button>
                    </li>
                  )}
                </For>
              </ul>
            </section>
          )}
        </For>
      </div>

      <h3 class="eyebrow mt-2 mb-2">Sell back</h3>
      <ul class="flex flex-wrap gap-1.5" aria-label="Sell back">
        <For each={worn()}>
          {({ slot, item }) => (
            <li class="flex flex-col items-center gap-0.5">
              <ItemSlot
                version={props.version}
                item={item}
                aria-label={`Sell worn ${itemName(item)}`}
                onClick={() => {
                  say(props.game.sellItem({ slot }, merc()), `Sold the ${itemName(item)}.`);
                }}
                extra={
                  <p class="text-neutral-400">
                    Click to sell for {sellPrice(item, visit())} gold. Cards in it are lost.
                  </p>
                }
              />
              <span class="text-[10px] text-accent">{sellPrice(item, visit())}g</span>
            </li>
          )}
        </For>
        <For each={packItems()}>
          {(item) => (
            <li class="flex flex-col items-center gap-0.5">
              <ItemSlot
                version={props.version}
                item={item}
                aria-label={`Sell ${itemName(item)}`}
                onClick={() => {
                  say(
                    props.game.sellItem({ uid: item.uid }, merc()),
                    `Sold the ${itemName(item)}.`,
                  );
                }}
                extra={
                  <p class="text-neutral-400">
                    Click to sell for {sellPrice(item, visit())} gold. Cards in it are lost.
                  </p>
                }
              />
              <span class="text-[10px] text-accent">{sellPrice(item, visit())}g</span>
            </li>
          )}
        </For>
        <Show when={worn().length + packItems().length === 0}>
          <li class="text-xs text-neutral-600">Nothing the merchant buys.</li>
        </Show>
      </ul>

      <Notice text={message()} tone="info" />
    </Panel>
  );
}
