import { For, type JSX, Show, createSignal } from 'solid-js';
import {
  type Held,
  MAX_RANK,
  cannotRaise,
  heldOn,
  raise,
  rankCap,
  spellOf,
  tierOf,
} from '../sim/builds';
import { describeHeld } from '../sim/rarity';
import { SkillMode } from '../sim/skill';
import { bonusRank, effectiveRank } from '../sim/unit/casting';
import type Unit from '../sim/unit';
import type { IconName } from './icons';
import { Icon, Notice, Tooltip } from './kit';
import SkillIcon from './skill-icon';
import SpellTip from './spell-tip';

/** When a merc casts a spell: its order, as the bar shows it. */
export const MODES: { value: SkillMode; name: string; note: string; icon: IconName }[] = [
  { value: SkillMode.Auto, name: 'Auto', note: 'Casts it whenever it fits.', icon: 'modeAuto' },
  {
    value: SkillMode.Elites,
    name: 'Elites',
    note: 'Saves it for elites and bosses.',
    icon: 'modeElites',
  },
  { value: SkillMode.Off, name: 'Off', note: 'Never casts it.', icon: 'modeOff' },
];

/** The order after `mode`, as a click on a spell steps through them. */
export function getNextMode(mode: SkillMode): SkillMode {
  for (const [i, m] of MODES.entries()) {
    if (m.value === mode) {
      return MODES[(i + 1) % MODES.length].value;
    }
  }
  return SkillMode.Auto;
}

function findMode(mode: SkillMode): (typeof MODES)[number] {
  for (const m of MODES) {
    if (m.value === mode) {
      return m;
    }
  }
  return MODES[0];
}

// The corner badge of a spell's order, and the line its tooltip ends on
function ModeBadge(props: { mode: SkillMode }): JSX.Element {
  return (
    <span
      class="pointer-events-none absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full ring-2 ring-surface"
      classList={{
        'bg-neutral-700 text-neutral-100': props.mode === SkillMode.Auto,
        'bg-accent text-neutral-950': props.mode === SkillMode.Elites,
        'bg-red-500/80 text-neutral-50': props.mode === SkillMode.Off,
      }}
    >
      <Icon name={findMode(props.mode).icon} class="size-3" />
    </span>
  );
}

function ModeLine(props: { mode: SkillMode }): JSX.Element {
  return (
    <p class="mt-2 flex items-center gap-1.5 border-t border-white/10 pt-2 text-neutral-400">
      <Icon name={findMode(props.mode).icon} class="size-3.5" />
      <span class="font-semibold text-neutral-200">{findMode(props.mode).name}.</span>
      {findMode(props.mode).note}
      <span class="ml-auto text-[11px] text-neutral-500">Click to change</span>
    </p>
  );
}

interface ItemRow {
  id: string;
  name: string;
  describe: string;
  cooldown: number;
  left: number;
  mode: SkillMode;
}

interface Props {
  unit: Unit;
  // Bumped after each shard spent, so ranks are read again
  version: number;
  onSpend: () => void;
  mode: (id: string) => SkillMode;
  onMode: (id: string, mode: SkillMode) => void;
  // The active abilities of its items, which take orders as spells do
  items: ItemRow[];
}

/**
 * A merc's spells as a hotbar, in the order it casts them. Each shows its
 * rank as pips and its order as a corner badge: a click steps the order, the
 * + above spends a shard on the next rank. Item abilities follow.
 */
export default function SpellBar(props: Props): JSX.Element {
  const [message, setMessage] = createSignal<string | null>(null);
  const v = (): boolean => props.version >= 0;
  const shards = (): number => (v() ? props.unit.shards : 0);
  const cap = (): number => (v() ? rankCap(props.unit.level) : 0);
  const rank = (id: string): number => (v() ? effectiveRank(props.unit, id) : 0);

  return (
    <section class="mb-4" aria-label="Spells">
      <div class="flex items-end justify-between gap-1">
        <For each={props.unit.spells}>
          {(base) => {
            const spell = (): typeof base => (v() ? spellOf(props.unit, base) : base);
            const held = (): Held[] => (v() ? heldOn(props.unit, base.id) : []);
            const why = (): string | null => (v() ? cannotRaise(props.unit, base.id) : null);
            const pips = (): number[] => {
              const out: number[] = [];
              for (let r = 1; r <= MAX_RANK; r++) {
                out.push(r);
              }
              return out;
            };
            return (
              <div class="flex flex-col items-center gap-1">
                <div class="relative">
                  <Tooltip
                    placement="bottom"
                    content={() => (
                      <>
                        <SpellTip
                          name={base.name}
                          text={spell().describe(rank(base.id))}
                          rows={spell().rows}
                          cooldown={spell().cooldown}
                          cost={spell().cost}
                          ranks={MAX_RANK}
                          rank={rank(base.id)}
                        />
                        <Show when={held().length > 0}>
                          <ul class="mt-2 space-y-1 border-t border-white/10 pt-2">
                            <For each={held()}>
                              {(line) => (
                                <li>
                                  <span
                                    class="font-semibold"
                                    classList={{
                                      'text-amber-300': tierOf(line.upgrade) === 'covenant',
                                      'text-accent': tierOf(line.upgrade) === 'elite',
                                      'text-neutral-200': tierOf(line.upgrade) === 'common',
                                    }}
                                  >
                                    {line.upgrade.name}
                                    {line.count > 1 ? ` ×${Number(line.count.toFixed(2))}` : ''}.
                                  </span>{' '}
                                  {describeHeld(line.upgrade, rank(base.id), line.count)}
                                </li>
                              )}
                            </For>
                          </ul>
                        </Show>
                        <ModeLine mode={props.mode(base.id)} />
                      </>
                    )}
                  >
                    {(anchor) => (
                      <button
                        type="button"
                        {...anchor}
                        aria-label={`${base.name}, ${findMode(props.mode(base.id)).name}`}
                        class="grid size-14 place-items-center rounded-xl bg-accent-soft text-accent ring-1 ring-accent/30 transition outline-none hover:brightness-125 focus-visible:ring-2 focus-visible:ring-accent active:scale-95"
                        classList={{
                          'opacity-40 grayscale': props.mode(base.id) === SkillMode.Off,
                        }}
                        onClick={() => {
                          props.onMode(base.id, getNextMode(props.mode(base.id)));
                        }}
                      >
                        <SkillIcon kind={props.unit.kind} skill={base.id} class="size-8" />
                      </button>
                    )}
                  </Tooltip>
                  <ModeBadge mode={props.mode(base.id)} />
                  <Show when={shards() > 0}>
                    <Tooltip
                      content={() => <p>{why() ?? `Spend a shard: rank ${rank(base.id) + 1}.`}</p>}
                    >
                      {(anchor) => (
                        <button
                          type="button"
                          {...anchor}
                          aria-label={`Raise ${base.name}`}
                          class="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full ring-2 ring-surface transition active:scale-90"
                          classList={{
                            'animate-ready bg-accent text-neutral-950': why() === null,
                            'bg-neutral-700 text-neutral-400': why() !== null,
                          }}
                          onClick={() => {
                            const failed = raise(props.unit, base.id);
                            setMessage(failed);
                            if (failed === null) {
                              props.onSpend();
                            }
                          }}
                        >
                          <Icon name="points" class="size-3" />
                        </button>
                      )}
                    </Tooltip>
                  </Show>
                </div>
                <span class="flex gap-0.5" aria-label={`Rank ${rank(base.id)} of ${cap()}`}>
                  <For each={pips()}>
                    {(r) => (
                      <span
                        class="h-1 w-1.5 rounded-full"
                        classList={{
                          'bg-amber-300':
                            r <= rank(base.id) &&
                            r > rank(base.id) - bonusRank(props.unit, base.id),
                          'bg-accent': r <= rank(base.id) - bonusRank(props.unit, base.id),
                          'bg-white/20': r > rank(base.id) && r <= cap(),
                          'bg-white/5': r > rank(base.id) && r > cap(),
                        }}
                      />
                    )}
                  </For>
                </span>
              </div>
            );
          }}
        </For>

        <Show when={props.items.length > 0}>
          <span class="mx-1 h-10 w-px self-center bg-white/10" />
          <For each={props.items}>
            {(row) => (
              <div class="relative mb-2">
                <Tooltip
                  placement="bottom"
                  content={() => (
                    <>
                      <p class="text-sm font-semibold text-neutral-50">{row.name}</p>
                      <p class="mt-1">{row.describe}</p>
                      <p class="mt-1 text-neutral-500">{row.cooldown} s cooldown</p>
                      <ModeLine mode={row.mode} />
                    </>
                  )}
                >
                  {(anchor) => (
                    <button
                      type="button"
                      {...anchor}
                      aria-label={`${row.name}, ${findMode(row.mode).name}`}
                      class="relative grid size-11 place-items-center rounded-lg bg-white/5 text-neutral-200 ring-1 ring-white/10 transition outline-none hover:brightness-125 focus-visible:ring-2 focus-visible:ring-accent active:scale-95"
                      classList={{ 'opacity-40 grayscale': row.mode === SkillMode.Off }}
                      onClick={() => {
                        props.onMode(row.id, getNextMode(row.mode));
                      }}
                    >
                      <Icon name="amulet" class="size-6" />
                      <Show when={row.left > 0}>
                        <span class="absolute inset-0 grid place-items-center rounded-lg bg-black/60 text-xs font-semibold text-neutral-100 tabular-nums">
                          {Math.ceil(row.left)}
                        </span>
                      </Show>
                    </button>
                  )}
                </Tooltip>
                <ModeBadge mode={row.mode} />
              </div>
            )}
          </For>
        </Show>
      </div>
      <Notice text={message()} />
    </section>
  );
}
