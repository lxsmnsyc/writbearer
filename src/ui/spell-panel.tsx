import { For, type JSX, Show, createSignal } from 'solid-js';
import { Dynamic } from 'solid-js/web';
import { JOBS, type SpellIcon, isJobKind } from '../content/jobs';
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
import { isIconName } from './icons';
import { Icon, Notice, Segmented, Tip, Tooltip } from './kit';
import SpellTip from './spell-tip';

// A job's own icon for one of its spells, if it has one
function ownIcon(kind: string, spell: string): SpellIcon | undefined {
  return isJobKind(kind) ? JOBS[kind].icons[spell] : undefined;
}

/**
 * A skill's icon: the merc job's own, else the shared one by skill id, else
 * a plain one.
 */
export function SkillIcon(props: { kind: string; skill: string; class?: string }): JSX.Element {
  return (
    <Show
      when={ownIcon(props.kind, props.skill)}
      fallback={
        <Icon name={isIconName(props.skill) ? props.skill : 'points'} class={props.class} />
      }
    >
      {(own) => <Dynamic component={own()} class={props.class ?? 'size-5'} aria-hidden />}
    </Show>
  );
}

const SKILL_MODES: { value: SkillMode; name: string }[] = [
  { value: SkillMode.Auto, name: 'Auto' },
  { value: SkillMode.Elites, name: 'Elites' },
  { value: SkillMode.Off, name: 'Off' },
];

interface Props {
  unit: Unit;
  // Bumped after each shard spent, so ranks are read again
  version: number;
  onSpend: () => void;
  // The order the merc follows for a spell, and a way to change it
  mode: (id: string) => SkillMode;
  onMode: (id: string, mode: SkillMode) => void;
}

/**
 * A merc's 4 spells, in the order it casts them: rank and cap, a + to spend
 * a shard, the lines and covenants each holds with their counts, and the
 * order for each.
 */
export default function SpellPanel(props: Props): JSX.Element {
  const [message, setMessage] = createSignal<string | null>(null);
  const v = (): boolean => props.version >= 0;
  const shards = (): number => (v() ? props.unit.shards : 0);
  const cap = (): number => (v() ? rankCap(props.unit.level) : 0);
  const rank = (id: string): number => (v() ? effectiveRank(props.unit, id) : 0);

  return (
    <section aria-label="Spells">
      <div class="mb-3 flex items-center gap-3">
        <span
          class="flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ring-1"
          classList={{
            'bg-accent-soft text-accent ring-accent/40': shards() > 0,
            'text-neutral-500 ring-white/10': shards() === 0,
          }}
        >
          <Icon name="points" class="size-3.5" />
          {shards()} {shards() === 1 ? 'shard' : 'shards'}
        </span>
        <span class="text-[11px] text-neutral-500">
          Ranks up to {cap()} at level {v() ? props.unit.level : 0}, {MAX_RANK} at most.
        </span>
      </div>

      <ol class="space-y-2">
        <For each={props.unit.spells}>
          {(base, i) => {
            const spell = (): typeof base => (v() ? spellOf(props.unit, base) : base);
            const held = (): Held[] => (v() ? heldOn(props.unit, base.id) : []);
            const why = (): string | null => (v() ? cannotRaise(props.unit, base.id) : null);
            return (
              <li class="well flex items-center gap-3 p-2">
                <span class="w-3 text-center text-[11px] text-neutral-500">{i() + 1}</span>
                <Tooltip
                  content={() => (
                    <SpellTip
                      name={base.name}
                      text={spell().describe(rank(base.id))}
                      rows={spell().rows}
                      cooldown={spell().cooldown}
                      cost={spell().cost}
                      ranks={MAX_RANK}
                      rank={rank(base.id)}
                    />
                  )}
                >
                  {(anchor) => (
                    <span
                      {...anchor}
                      tabIndex={0}
                      role="img"
                      aria-label={base.name}
                      class="grid size-10 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <SkillIcon kind={props.unit.kind} skill={base.id} class="size-6" />
                    </span>
                  )}
                </Tooltip>
                <div class="min-w-0 flex-1">
                  <div class="mb-1 flex items-baseline justify-between gap-2">
                    <span class="truncate text-sm text-neutral-100">{base.name}</span>
                    <span class="text-[11px] text-neutral-500">
                      Rank {rank(base.id)}
                      {bonusRank(props.unit, base.id) > 0
                        ? ` (+${bonusRank(props.unit, base.id)})`
                        : ''}
                      /{cap()} · {spell().cost} mana
                    </span>
                  </div>
                  <Show
                    when={held().length > 0}
                    fallback={<p class="mb-1 text-[11px] text-neutral-600">No upgrades yet.</p>}
                  >
                    <ul class="mb-1 flex flex-wrap gap-x-2 text-[11px]">
                      <For each={held()}>
                        {(line) => (
                          <Tip text={describeHeld(line.upgrade, rank(base.id), line.count)}>
                            {(anchor) => (
                              <li
                                {...anchor}
                                class="truncate"
                                classList={{
                                  'font-semibold text-amber-300':
                                    tierOf(line.upgrade) === 'covenant',
                                  'text-accent': tierOf(line.upgrade) === 'elite',
                                  'text-neutral-300': tierOf(line.upgrade) === 'common',
                                }}
                              >
                                {line.upgrade.name}
                                {line.count > 1 ? ` ×${Number(line.count.toFixed(2))}` : ''}
                              </li>
                            )}
                          </Tip>
                        )}
                      </For>
                    </ul>
                  </Show>
                  <Segmented
                    label={`Use ${base.name}`}
                    size="sm"
                    options={SKILL_MODES}
                    value={props.mode(base.id)}
                    onChange={(mode) => {
                      props.onMode(base.id, mode);
                    }}
                  />
                </div>
                <Tip text={why() ?? 'Spend a shard on the next rank.'}>
                  {(anchor) => (
                    <button
                      type="button"
                      {...anchor}
                      aria-label={`Raise ${base.name}`}
                      class="grid size-8 shrink-0 place-items-center rounded-lg text-lg ring-1 transition"
                      classList={{
                        'bg-accent-soft text-accent ring-accent/60 hover:bg-accent/30':
                          why() === null,
                        'text-neutral-600 ring-white/10': why() !== null,
                      }}
                      onClick={() => {
                        const failed = raise(props.unit, base.id);
                        setMessage(failed);
                        if (failed === null) {
                          props.onSpend();
                        }
                      }}
                    >
                      +
                    </button>
                  )}
                </Tip>
              </li>
            );
          }}
        </For>
      </ol>
      <Notice text={message()} />
    </section>
  );
}
