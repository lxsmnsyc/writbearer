import { For, type JSX, Show } from 'solid-js';
import type { BaseStat } from '../sim/stats';
import type Unit from '../sim/unit';
import type { IconName } from './icons';
import { Icon, Tooltip } from './kit';

const STATS: { stat: BaseStat; name: string; note: string }[] = [
  { stat: 'str', name: 'Strength', note: 'Melee attack.' },
  { stat: 'agi', name: 'Agility', note: 'Evasion.' },
  { stat: 'vit', name: 'Vitality', note: 'Health. Resists stun.' },
  { stat: 'int', name: 'Intellect', note: 'Mana. Magic.' },
  { stat: 'dex', name: 'Dexterity', note: 'Accuracy. Ranged attack. Crits.' },
  { stat: 'wil', name: 'Will', note: 'Mana regeneration. Resists dread.' },
];

interface Props {
  unit: Unit;
  version: number;
  onSpend: () => void;
}

/**
 * A merc's six stats as tiles, each with a + while stat points are left,
 * and what they make of it below. What each stat does is in its tooltip.
 */
export default function StatSheet(props: Props): JSX.Element {
  const u = (): Unit | null => (props.version >= 0 ? props.unit : null);
  const points = (): number => u()?.statPoints ?? 0;
  const derived = (): { name: string; icon: IconName; value: string }[] => {
    const d = u()?.derived;
    if (!d) {
      return [];
    }
    return [
      { name: 'Attack', icon: 'combat', value: `${d.atkMin}–${d.atkMax}` },
      { name: 'Armor', icon: 'guard', value: `${d.armor}` },
      { name: 'Accuracy', icon: 'focus', value: `${d.accuracy}` },
      { name: 'Evasion', icon: 'agi', value: `${d.evasion}` },
      { name: 'Health', icon: 'life', value: `${d.maxHp}` },
      { name: 'Mana', icon: 'manaTincture', value: `${d.maxMana}` },
    ];
  };

  return (
    <section aria-label="Stats">
      <Show when={points() > 0}>
        <p class="mb-2 flex items-center gap-1.5 text-xs font-semibold text-accent">
          <Icon name="points" class="size-4" />
          {points()} to spend
        </p>
      </Show>
      <ul class="grid grid-cols-3 gap-2">
        <For each={STATS}>
          {(s) => (
            <li class="relative">
              <Tooltip
                content={() => (
                  <p>
                    <span class="font-semibold text-neutral-50">{s.name}.</span> {s.note}
                  </p>
                )}
              >
                {(anchor) => (
                  <div
                    {...anchor}
                    tabIndex={0}
                    aria-label={`${s.name} ${u()?.base[s.stat]}`}
                    class="well flex items-center gap-2 px-3 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Icon name={s.stat} class="size-6 text-neutral-400" />
                    <span class="font-display text-2xl font-bold text-neutral-50 tabular-nums">
                      {u()?.base[s.stat]}
                    </span>
                  </div>
                )}
              </Tooltip>
              <Show when={points() > 0}>
                <button
                  type="button"
                  aria-label={`Raise ${s.name}`}
                  class="animate-ready absolute -top-1.5 -right-1.5 grid size-6 place-items-center rounded-full bg-accent text-neutral-950 ring-2 ring-surface transition hover:brightness-110 active:scale-90"
                  onClick={() => {
                    props.unit.raiseStat(s.stat);
                    props.onSpend();
                  }}
                >
                  <Icon name="points" class="size-3.5" />
                </button>
              </Show>
            </li>
          )}
        </For>
      </ul>
      <ul class="mt-3 grid grid-cols-3 gap-x-3 gap-y-1.5">
        <For each={derived()}>
          {(d) => (
            <li>
              <Tooltip content={() => <p>{d.name}</p>}>
                {(anchor) => (
                  <span
                    {...anchor}
                    tabIndex={0}
                    aria-label={`${d.name} ${d.value}`}
                    class="flex items-center gap-1.5 rounded text-sm text-neutral-200 tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <Icon name={d.icon} class="size-4 text-neutral-500" />
                    {d.value}
                  </span>
                )}
              </Tooltip>
            </li>
          )}
        </For>
      </ul>
    </section>
  );
}
