import { For, type JSX, Show, createMemo, createSignal, onCleanup, onMount } from 'solid-js';
import type { Offer } from '../content/recruits';
import { JOBS } from '../content/jobs';
import { TRAIT_BY_ID } from '../content/traits';
import { PARTY_SIZE } from '../game/game';
import { MAX_RANK } from '../sim/builds';
import { Button, Icon, Tip, Tooltip } from './kit';
import { SkillIcon } from './spell-panel';
import SpellTip from './spell-tip';

/** A recruit's name on the pick screen: its job, such as "The Duelist". */
export function getRecruitTitle(offer: Offer): string {
  return `The ${JOBS[offer.kind].template.job.name}`;
}

interface CardProps {
  offer: Offer;
  picked: boolean;
  // Whether the party is full, so this recruit can only be put back
  full: boolean;
  onToggle: () => void;
}

// One recruit of the six: its job's art and name, which pick or unpick it,
// and its spells and innate as icons. The job's blurb and the recruit's
// traits are in the art's tooltip, each spell's text and numbers in its icon's.
function RecruitCard(props: CardProps): JSX.Element {
  const job = (): (typeof JOBS)[Offer['kind']] => JOBS[props.offer.kind];
  return (
    <div
      class="relative flex min-w-0 flex-1 flex-col items-center rounded-2xl p-3 transition"
      classList={{
        'bg-accent-soft ring-2 ring-accent': props.picked,
        'bg-white/3 ring-1 ring-white/8 hover:bg-white/6': !props.picked,
        'opacity-50': props.full && !props.picked,
      }}
    >
      <Tooltip
        content={() => (
          <>
            <p class="text-sm font-semibold text-neutral-50">{getRecruitTitle(props.offer)}</p>
            <p class="mt-1">{job().blurb}</p>
            <For each={props.offer.traits}>
              {(id) => (
                <p class="mt-1.5">
                  <span class="font-semibold text-accent">{TRAIT_BY_ID.get(id)?.name}.</span>{' '}
                  {TRAIT_BY_ID.get(id)?.description}
                </p>
              )}
            </For>
          </>
        )}
      >
        {(anchor) => (
          <button
            type="button"
            {...anchor}
            aria-pressed={props.picked}
            aria-label={getRecruitTitle(props.offer)}
            class="flex w-full flex-col items-center rounded-xl transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none active:scale-[0.97]"
            onClick={() => {
              props.onToggle();
            }}
          >
            <span class="grid aspect-square w-full max-w-36 place-items-center rounded-xl bg-black/25 text-accent">
              <Icon name={props.offer.kind} class="size-3/5" />
            </span>
            <span class="mt-2 font-display text-lg leading-tight font-semibold whitespace-nowrap text-neutral-50">
              {getRecruitTitle(props.offer)}
            </span>
          </button>
        )}
      </Tooltip>
      <Show when={props.picked}>
        <span class="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-accent text-neutral-950">
          <Icon name="check" class="size-3.5" />
        </span>
      </Show>
      {/* The innate is no spell to rank, so it sits apart: a badge on the art */}
      <span class="absolute top-2 left-2">
        <Tooltip
          content={() => (
            <SpellTip
              name={job().innate.name}
              text={job().innate.describe()}
              rows={job().innate.rows}
              ranks={1}
            />
          )}
        >
          {(anchor) => (
            <span
              {...anchor}
              tabIndex={0}
              role="img"
              aria-label={job().innate.name}
              class="grid size-7 place-items-center rounded-full bg-neutral-900/90 text-neutral-300 ring-1 ring-white/15 transition outline-none hover:text-accent hover:ring-accent/60 focus-visible:ring-2 focus-visible:ring-accent"
            >
              <SkillIcon kind={props.offer.kind} skill={job().innate.effect.id} class="size-4" />
            </span>
          )}
        </Tooltip>
      </span>
      <ul class="mt-3 flex gap-1.5" aria-label="Spells">
        <For each={job().spells}>
          {(spell) => (
            <li>
              <Tooltip
                content={() => (
                  <SpellTip
                    name={spell.name}
                    text={spell.describe(1)}
                    rows={spell.rows}
                    cooldown={spell.cooldown}
                    cost={spell.cost}
                    ranks={MAX_RANK}
                  />
                )}
              >
                {(anchor) => (
                  <span
                    {...anchor}
                    tabIndex={0}
                    role="img"
                    aria-label={spell.name}
                    class="grid size-8 place-items-center rounded-lg bg-black/25 text-neutral-200 transition outline-none hover:bg-black/40 hover:text-accent focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    <SkillIcon kind={props.offer.kind} skill={spell.id} class="size-5" />
                  </span>
                )}
              </Tooltip>
            </li>
          )}
        </For>
      </ul>
    </div>
  );
}

interface PickProps {
  offers: readonly Offer[];
  // Why these picks cannot be confirmed yet, or null
  problem: (chosen: readonly number[]) => string | null;
  onConfirm: (chosen: readonly number[]) => void;
  // Back to the run setup, before the party is confirmed
  onBack: () => void;
}

/**
 * The pick screen before a run: the 6 recruits, of which the player takes 4,
 * one of them a fighter. The 2 left are gone.
 */
export default function PickScreen(props: PickProps): JSX.Element {
  const [chosen, setChosen] = createSignal<readonly number[]>([]);
  const problem = createMemo(() => props.problem(chosen()));

  onMount(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        props.onBack();
      }
    };
    addEventListener('keydown', onKeyDown);
    onCleanup(() => {
      removeEventListener('keydown', onKeyDown);
    });
  });

  // Picks a recruit, or puts one back; a full party takes no more.
  function toggle(i: number): void {
    const now = chosen();
    if (now.includes(i)) {
      const rest: number[] = [];
      for (const n of now) {
        if (n !== i) {
          rest.push(n);
        }
      }
      setChosen(rest);
    } else if (now.length < PARTY_SIZE) {
      setChosen([...now, i]);
    }
  }

  return (
    <aside
      class="panel absolute top-1/2 left-1/2 w-[1240px] max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 p-6"
      aria-label="Pick the party"
    >
      <h2 class="mb-5 text-center font-display text-2xl font-bold text-neutral-50">
        Pick the party
      </h2>
      <div class="flex gap-3" role="group" aria-label="Recruits">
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
      <div class="relative mt-6 flex items-center justify-center gap-4">
        <Button
          tone="ghost"
          class="absolute left-0"
          onClick={() => {
            props.onBack();
          }}
        >
          <Icon name="back" class="size-4" />
          Back <span class="kbd">Esc</span>
        </Button>
        <span class="text-sm font-semibold text-accent tabular-nums" role="status">
          {chosen().length} of {PARTY_SIZE}
        </span>
        <Tip text={problem() ?? undefined}>
          {(anchor) => (
            <span {...anchor}>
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
            </span>
          )}
        </Tip>
      </div>
    </aside>
  );
}
