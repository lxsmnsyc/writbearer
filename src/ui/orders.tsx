import { Index, type JSX } from 'solid-js';
import type { OrderEntry, OrderId } from '../game/game/orders';
import type { IconName } from './icons';
import { Icon, Tooltip } from './kit';

interface Props {
  orders: OrderEntry[];
  onOrder: (id: OrderId) => void;
}

// What each order does, and its icon.
const WHAT: Record<OrderId, { text: string; icon: IconName }> = {
  attack: {
    text: 'Then left-click an enemy: every merc goes for it. Left-click the ground: the party walks there and fights what it meets.',
    icon: 'focus',
  },
  hold: { text: 'Every unit stays where it stands and fights what is in reach.', icon: 'hold' },
  stop: { text: 'Drops the order. The mercs fight by their own orders again.', icon: 'close' },
};

/** The party's orders, with their keys. Right-click is Move. */
export default function OrderBar(props: Props): JSX.Element {
  return (
    <nav
      class="absolute bottom-6 left-6 flex gap-1.5 rounded-2xl bg-surface/80 p-1.5 ring-1 ring-line backdrop-blur-md"
      aria-label="Orders"
    >
      <Index each={props.orders}>
        {(entry) => {
          // Read fresh each refresh; the buttons themselves stay put.
          const o = (): OrderEntry => entry();
          return (
            <Tooltip
              content={() => (
                <>
                  <p class="text-sm font-semibold text-neutral-50">
                    {o().name} <span class="kbd ml-1">{o().key.toUpperCase()}</span>
                  </p>
                  <p class="mt-1">{WHAT[o().id].text}</p>
                </>
              )}
            >
              {(anchor) => (
                <button
                  type="button"
                  {...anchor}
                  aria-label={`${o().name} (${o().key.toUpperCase()})`}
                  aria-pressed={o().active}
                  class="relative grid size-12 place-items-center rounded-xl ring-1 transition active:scale-95"
                  classList={{
                    'bg-accent text-neutral-950 ring-accent': o().active,
                    'bg-white/5 text-neutral-200 ring-white/10 hover:bg-white/10': !o().active,
                  }}
                  onMouseDown={(e) => {
                    // Keep the click from reaching the canvas under the bar.
                    e.stopPropagation();
                  }}
                  onClick={() => {
                    props.onOrder(o().id);
                  }}
                >
                  <Icon name={WHAT[o().id].icon} class="size-6" />
                  <span
                    class="absolute top-0.5 left-1 text-[9px] font-bold"
                    classList={{
                      'text-neutral-900': o().active,
                      'text-neutral-400': !o().active,
                    }}
                  >
                    {o().key.toUpperCase()}
                  </span>
                </button>
              )}
            </Tooltip>
          );
        }}
      </Index>
    </nav>
  );
}
