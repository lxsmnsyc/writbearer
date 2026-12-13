import { For, type JSX, Show, createMemo, createSignal } from 'solid-js';
import type { Offer } from '../content/recruits';
import { JOBS } from '../content/jobs';
import { TRAIT_BY_ID } from '../content/traits';
import { PARTY_SIZE } from '../game/game';
import { Button, Icon } from './kit';

// Its 4 spells, in the order it casts them
function spellNames(kind: Offer['kind']): string {
  const names: string[] = [];
  for (const spell of JOBS[kind].spells) {
    names.push(spell.name);
  }
  return names.join(', ');
}

interface CardProps {
  offer: Offer;
  picked: boolean;
  // Whether the party is full, so this recruit can only be put back
  full: boolean;
  onToggle: () => void;
}

// One recruit of the six: its job, name and traits. Pressing it picks or unpicks it.
function RecruitCard(props: CardProps): JSX.Element {
  const job = (): string => JOBS[props.offer.kind].template.job.name;
  return (
    <button
      type="button"
      aria-pressed={props.picked}
      aria-label={`${props.offer.name}, ${job()}`}
      class={`flex w-64 flex-col rounded-xl p-4 text-left transition active:scale-[0.98] ${
        props.picked
          ? 'bg-accent-soft ring-2 ring-accent'
          : 'bg-white/3 ring-1 ring-white/8 hover:bg-white/6'
      } ${props.full && !props.picked ? 'opacity-50' : ''}`}
      onClick={() => {
        props.onToggle();
      }}
    >
      <span class="flex items-center gap-3">
        <span class="grid size-14 place-items-center rounded-xl bg-black/20 text-accent">
          <Icon name={props.offer.kind} class="size-9" />
        </span>
        <span class="min-w-0 flex-1">
          <span class="block font-display text-lg leading-tight font-semibold text-neutral-50">
            {props.offer.name}
          </span>
          <span class="block text-xs text-neutral-400">
            {job()} · level {props.offer.level}
          </span>
        </span>
        <Show when={props.picked}>
          <span class="text-xs font-semibold text-accent uppercase">Picked</span>
        </Show>
      </span>
      <span class="mt-3 block text-sm text-neutral-300">{JOBS[props.offer.kind].blurb}</span>
      <span class="mt-2 block text-xs text-neutral-500">
        Spells: {spellNames(props.offer.kind)}
      </span>
      <Show when={props.offer.traits.length > 0}>
        <span class="mt-3 block space-y-1.5 text-xs">
          <For each={props.offer.traits}>
            {(id) => (
              <span class="block rounded-lg bg-black/20 px-2.5 py-1.5">
                <span class="font-semibold text-accent">{TRAIT_BY_ID.get(id)?.name}</span>
                <span class="block text-neutral-400">{TRAIT_BY_ID.get(id)?.description}</span>
              </span>
            )}
          </For>
        </span>
      </Show>
    </button>
  );
}

interface PickProps {
  offers: readonly Offer[];
  // Why these picks cannot be confirmed yet, or null
  problem: (chosen: readonly number[]) => string | null;
  onConfirm: (chosen: readonly number[]) => void;
}

/**
 * The pick screen before a run: the 6 recruits, of which the player takes 4,
 * one of them a fighter. The 2 left are gone.
 */
export default function PickScreen(props: PickProps): JSX.Element {
  const [chosen, setChosen] = createSignal<readonly number[]>([]);
  const problem = createMemo(() => props.problem(chosen()));
  const toggle = (i: number): void => {
    const now = chosen();
    if (now.includes(i)) {
      setChosen(now.filter((n) => n !== i));
    } else if (now.length < PARTY_SIZE) {
      setChosen([...now, i]);
    }
  };
  return (
    <aside
      class="panel absolute top-1/2 left-1/2 max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 p-6"
      aria-label="Pick the party"
    >
      <div class="mb-4 text-center">
        <h2 class="font-display text-2xl font-bold text-neutral-50">Pick the party</h2>
        <p class="text-xs text-neutral-400">
          Six recruits wait. Take {PARTY_SIZE}, and one of them a fighter: the two left are gone.
        </p>
      </div>
      <div class="flex flex-wrap justify-center gap-3" role="group" aria-label="Recruits">
        <For each={props.offers}>
          {(offer, i) => (
            <RecruitCard
              offer={offer}
              picked={chosen().includes(i())}
              full={chosen().length >= PARTY_SIZE}
              onToggle={() => {
                toggle(i());
              }}
            />
          )}
        </For>
      </div>
      <div class="mt-5 flex items-center justify-between gap-4">
        <p class="text-sm text-neutral-300" role="status">
          <span class="font-semibold text-accent">
            {chosen().length} of {PARTY_SIZE}
          </span>
          <Show when={problem()}>
            <span class="text-neutral-400"> · {problem()}</span>
          </Show>
        </p>
        <Button
          tone="primary"
          size="lg"
          disabled={problem() !== null}
          onClick={() => {
            props.onConfirm(chosen());
          }}
        >
          Confirm the party
        </Button>
      </div>
    </aside>
  );
}
