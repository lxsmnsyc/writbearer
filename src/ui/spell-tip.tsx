import { For, type JSX, Show } from 'solid-js';
import { type StatRow, listValues } from '../sim/skill';

interface Props {
  name: string;
  // One sentence with no number that grows by rank
  text: string;
  rows?: readonly StatRow[];
  // Left out for a passive
  cooldown?: number;
  cost?: number;
  // How many ranks it has: 1 for an innate
  ranks: number;
  // The merc's rank in it, highlighted in each row; left out before play
  rank?: number;
}

// A number as the tooltip prints it, with at most two decimals
function formatValue(value: number): string {
  return String(Number(value.toFixed(2)));
}

// The corner note: an innate, a spell's rank count, or the merc's rank in it
function describeRanks(ranks: number, rank: number | undefined): string {
  if (ranks === 1) {
    return 'Innate';
  }
  return rank === undefined ? `${ranks} ranks` : `Rank ${rank} of ${ranks}`;
}

/**
 * A spell's tooltip, in the manner of DotA 2: its name and rank count, one
 * line of what it does, then a row per number with every rank's value, then
 * cooldown and mana. In play the merc's own rank is highlighted.
 */
export default function SpellTip(props: Props): JSX.Element {
  const rows = (): StatRow[] => {
    const all = [...(props.rows ?? [])];
    const { cooldown, cost } = props;
    if (cooldown !== undefined) {
      all.push({ label: 'Cooldown', value: () => cooldown, unit: ' s' });
    }
    if (cost !== undefined) {
      all.push({ label: 'Mana', value: () => cost });
    }
    return all;
  };
  const current = (): number => Math.min(props.rank ?? 0, props.ranks);
  return (
    <>
      <p class="flex items-baseline justify-between gap-3">
        <span class="text-sm font-semibold text-neutral-50">{props.name}</span>
        <span class="text-[11px] text-neutral-500">{describeRanks(props.ranks, props.rank)}</span>
      </p>
      <p class="mt-1">{props.text}</p>
      <Show when={rows().length > 0}>
        <dl class="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[11px] leading-snug">
          <For each={rows()}>
            {(row) => {
              const values = listValues(row, props.ranks);
              return (
                <>
                  <dt class="whitespace-nowrap text-neutral-500">{row.label}</dt>
                  <dd class="tabular-nums">
                    <For each={values}>
                      {(value, i) => (
                        <>
                          <Show when={i() > 0}>
                            <span class="text-neutral-600">/</span>
                            <wbr />
                          </Show>
                          <span
                            classList={{
                              'font-semibold text-accent':
                                values.length > 1 && i() + 1 === current(),
                              'text-neutral-200': values.length === 1 || current() === 0,
                              'text-neutral-400':
                                values.length > 1 && current() > 0 && i() + 1 !== current(),
                            }}
                          >
                            {formatValue(value)}
                          </span>
                        </>
                      )}
                    </For>
                    <span class="text-neutral-200">{row.unit ?? ''}</span>
                    <Show when={row.note}>
                      <span class="block text-neutral-500">{row.note}</span>
                    </Show>
                  </dd>
                </>
              );
            }}
          </For>
        </dl>
      </Show>
    </>
  );
}
