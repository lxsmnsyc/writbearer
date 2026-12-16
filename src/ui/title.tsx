import { For, type JSX, Show, createSignal, onCleanup, onMount } from 'solid-js';
import { randomSeed } from '../core/seed';
import { ALL_RATINGS, RATING_TEXT, type Rating } from '../game/rating';
import { Icon } from './kit';

// The title screens before a run: the main menu, and the run setup that
// Start opens. The world is not drawn behind them; they stand on their own
// backdrop, which the pick screen shares.

// Embers rising from the bottom of the backdrop: left share, delay, length
// and drift of each, fixed so every visit looks the same.
const EMBERS: readonly { left: number; delay: number; time: number; drift: number }[] = [
  { left: 4, delay: 0, time: 9, drift: 30 },
  { left: 11, delay: 3.1, time: 11, drift: -20 },
  { left: 17, delay: 6.4, time: 8, drift: 45 },
  { left: 23, delay: 1.7, time: 12, drift: -35 },
  { left: 29, delay: 4.9, time: 10, drift: 25 },
  { left: 36, delay: 8.2, time: 9, drift: -40 },
  { left: 42, delay: 2.4, time: 13, drift: 15 },
  { left: 48, delay: 5.6, time: 8, drift: -25 },
  { left: 55, delay: 0.8, time: 11, drift: 40 },
  { left: 61, delay: 7.3, time: 10, drift: -15 },
  { left: 66, delay: 3.8, time: 9, drift: 35 },
  { left: 72, delay: 6.9, time: 12, drift: -30 },
  { left: 78, delay: 1.2, time: 8, drift: 20 },
  { left: 84, delay: 4.4, time: 11, drift: -45 },
  { left: 90, delay: 7.8, time: 10, drift: 30 },
  { left: 95, delay: 2.9, time: 13, drift: -20 },
];

/** The title's backdrop: a dark hall lit from below, with rising embers. */
export function TitleBackdrop(): JSX.Element {
  return (
    <div
      class="title-backdrop pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      <div class="title-glow absolute inset-x-0 bottom-0 h-2/3" />
      <span class="absolute top-1/2 right-[6vw] -translate-y-1/2 text-accent/[0.05]">
        <Icon name="bearer" class="size-[min(70vh,48vw)]" />
      </span>
      <For each={EMBERS}>
        {(e) => (
          <span
            class="ember absolute bottom-0 size-1 rounded-full bg-accent"
            style={{
              left: `${e.left}%`,
              'animation-delay': `${e.delay}s`,
              'animation-duration': `${e.time}s`,
              '--drift': `${e.drift}px`,
            }}
          />
        )}
      </For>
      <div class="title-vignette absolute inset-0" />
    </div>
  );
}

// A small diamond, the marker of the chosen menu entry
function Diamond(props: { class?: string }): JSX.Element {
  return (
    <svg viewBox="0 0 10 10" class={props.class ?? 'size-2.5'} aria-hidden="true">
      <path d="M5 0 10 5 5 10 0 5Z" fill="currentColor" />
    </svg>
  );
}

// The ornament under the game's name
function Rule(): JSX.Element {
  return (
    <div class="flex w-80 max-w-full items-center gap-3 text-accent/60" aria-hidden="true">
      <span class="h-px flex-1 bg-gradient-to-r from-transparent to-accent/50" />
      <Diamond class="size-2" />
      <span class="h-px flex-1 bg-gradient-to-l from-transparent to-accent/50" />
    </div>
  );
}

interface Entry {
  name: string;
  // A line under the name, such as where a saved run stands
  note?: string;
  run: () => void;
}

interface MenuProps {
  // A suspended run and where it stands
  saved: { seed: string; place: string } | null;
  onResume: () => void;
  onStart: () => void;
  onCompendium: () => void;
  onSettings: () => void;
}

/**
 * The main menu: Continue (when a run is saved), Start, the Compendium and
 * Settings. Arrow keys or W and S move, Enter picks.
 */
export function MainMenu(props: MenuProps): JSX.Element {
  const entries = (): Entry[] => {
    const list: Entry[] = [];
    const saved = props.saved;
    if (saved) {
      list.push({
        name: 'Continue',
        note: `Seed ${saved.seed} · ${saved.place}`,
        run: props.onResume,
      });
    }
    list.push(
      { name: 'Start', run: props.onStart },
      { name: 'Compendium', run: props.onCompendium },
      { name: 'Settings', run: props.onSettings },
    );
    return list;
  };
  const [at, setAt] = createSignal(0);

  onMount(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      const list = entries();
      const key = e.key.toLowerCase();
      if (key === 'arrowdown' || key === 's') {
        e.preventDefault();
        setAt((at() + 1) % list.length);
      } else if (key === 'arrowup' || key === 'w') {
        e.preventDefault();
        setAt((at() + list.length - 1) % list.length);
      } else if (key === 'enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        list[Math.min(at(), list.length - 1)].run();
      }
    };
    addEventListener('keydown', onKeyDown);
    onCleanup(() => {
      removeEventListener('keydown', onKeyDown);
    });
  });

  return (
    <section class="absolute inset-0 flex flex-col justify-center pl-[9vw]" aria-label="Main menu">
      <div class="title-enter">
        <h1 class="title-name font-display text-[clamp(3rem,8vw,7.5rem)] leading-none font-bold tracking-[0.06em] text-neutral-50">
          Writbearer
        </h1>
        <div class="mt-5">
          <Rule />
        </div>
      </div>
      <nav class="mt-12 flex flex-col items-start gap-1" aria-label="Menu">
        <For each={entries()}>
          {(entry, i) => (
            <button
              type="button"
              class="menu-entry group flex items-center gap-4 py-2 text-left outline-none"
              style={{ 'animation-delay': `${120 + i() * 60}ms` }}
              data-active={at() === i()}
              onMouseEnter={() => {
                setAt(i());
              }}
              onFocus={() => {
                setAt(i());
              }}
              onClick={() => {
                entry.run();
              }}
            >
              <Diamond class="menu-mark size-3 text-accent" />
              <span>
                <span class="menu-name block font-display text-[clamp(1.5rem,2.6vw,2.25rem)] leading-tight font-semibold tracking-wide">
                  {entry.name}
                </span>
                <Show when={entry.note}>
                  <span class="block text-xs text-neutral-500">{entry.note}</span>
                </Show>
              </span>
            </button>
          )}
        </For>
      </nav>
      <footer class="absolute right-8 bottom-6 left-[9vw] flex items-center justify-between text-xs text-neutral-600">
        <span>v0.1.0</span>
        <span class="flex items-center gap-3">
          <span class="flex items-center gap-1.5">
            <span class="kbd">W</span>
            <span class="kbd">S</span> move
          </span>
          <span class="flex items-center gap-1.5">
            <span class="kbd">Enter</span> select
          </span>
        </span>
      </footer>
    </section>
  );
}

interface SetupProps {
  // The seed and rating to start from, as a shared link gave them
  seed: string;
  rating: Rating;
  // The highest rating the player has opened
  open: Rating;
  // The rating a link asked for that is not open yet, or null
  closed: Rating | null;
  onBack: () => void;
  onBegin: (seed: string, rating: Rating) => void;
}

/**
 * The run setup Start opens: the difficulty rating and the seed. Begin rolls
 * the run and goes on to the pick; Escape goes back to the menu.
 */
export function RunSetup(props: SetupProps): JSX.Element {
  const [rating, setRating] = createSignal<Rating>(props.rating);
  const [seed, setSeed] = createSignal(props.seed);
  const [copied, setCopied] = createSignal(false);
  // The seed field stays folded away unless asked for, or a link gave a seed
  const [seeding, setSeeding] = createSignal(props.seed !== '');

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

  // Copies a link to this seed and rating, for another player
  async function copyLink(): Promise<void> {
    const params = new URLSearchParams({ seed: seed().trim().toUpperCase() });
    if (rating() !== 1) {
      params.set('rating', String(rating()));
    }
    await navigator.clipboard.writeText(`${location.origin}${location.pathname}?${params}`);
    setCopied(true);
  }

  return (
    <section class="absolute inset-0 flex flex-col justify-center pl-[9vw]" aria-label="New run">
      <form
        class="title-enter w-[560px] max-w-[calc(100%-9vw-2rem)]"
        aria-label="Run setup"
        onSubmit={(e) => {
          e.preventDefault();
          props.onBegin(seeding() ? seed() : '', rating());
        }}
      >
        <h1 class="font-display text-5xl font-bold tracking-[0.06em] text-neutral-50">New run</h1>
        <div class="mt-4">
          <Rule />
        </div>

        <h2 class="mt-10 mb-3 text-xs font-semibold tracking-[0.3em] text-neutral-400 uppercase">
          Difficulty
        </h2>
        <div class="flex gap-2" role="radiogroup" aria-label="Rating">
          <For each={ALL_RATINGS}>
            {(r) => (
              <button
                type="button"
                role="radio"
                aria-checked={rating() === r}
                aria-label={r > props.open ? `Rating ${r}, locked` : `Rating ${r}`}
                disabled={r > props.open}
                class="rating-tile grid size-12 place-items-center rounded-lg font-display text-xl font-bold transition focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none active:scale-95 disabled:cursor-not-allowed"
                classList={{
                  'bg-accent text-neutral-950 shadow-[0_0_24px_-4px_var(--color-accent)]':
                    rating() === r,
                  'bg-white/5 text-neutral-200 ring-1 ring-white/10 hover:bg-white/10':
                    rating() !== r && r <= props.open,
                  'bg-white/[0.02] text-neutral-700 ring-1 ring-white/5': r > props.open,
                }}
                onClick={() => {
                  setRating(r);
                }}
              >
                <Show when={r <= props.open} fallback={<Icon name="locked" class="size-4" />}>
                  {r}
                </Show>
              </button>
            )}
          </For>
        </div>
        <p class="mt-4 min-h-10 text-sm text-neutral-300" aria-live="polite">
          <span class="font-semibold text-accent">Rating {rating()}.</span> {RATING_TEXT[rating()]}
        </p>
        <Show when={props.closed !== null}>
          <p class="mt-1 text-xs text-neutral-500">
            The link asked for rating {props.closed}, which is not open yet. Beat the Creditor to
            open the next rating.
          </p>
        </Show>

        <Show
          when={seeding()}
          fallback={
            <button
              type="button"
              class="mt-6 flex items-center gap-2 rounded text-sm text-neutral-500 transition hover:text-neutral-200 focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
              onClick={() => {
                setSeeding(true);
              }}
            >
              <Icon name="seed" class="size-4" />
              Play a set seed
            </button>
          }
        >
          <div class="mt-6 flex items-center justify-between">
            <h2 class="text-xs font-semibold tracking-[0.3em] text-neutral-400 uppercase">Seed</h2>
            <button
              type="button"
              class="rounded text-xs text-neutral-500 transition hover:text-neutral-200 focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
              onClick={() => {
                setSeeding(false);
                setSeed('');
                setCopied(false);
              }}
            >
              Use a random seed
            </button>
          </div>
          <div class="mt-3 flex gap-2">
            <input
              type="text"
              aria-label="Seed"
              placeholder="Type or roll a seed"
              ref={(el) => {
                // Opened by a click, so the typing goes straight in
                if (props.seed === '') {
                  requestAnimationFrame(() => {
                    el.focus();
                  });
                }
              }}
              maxLength={32}
              class="h-12 min-w-0 flex-1 rounded-lg bg-black/50 px-4 font-mono text-base tracking-widest text-neutral-100 uppercase ring-1 ring-white/10 outline-none placeholder:tracking-normal placeholder:text-neutral-600 placeholder:normal-case focus:ring-accent/60"
              value={seed()}
              onInput={(e) => {
                setSeed(e.currentTarget.value);
                setCopied(false);
              }}
            />
            <button
              type="button"
              aria-label="Roll a seed"
              title="Roll a seed"
              class="grid size-12 shrink-0 place-items-center rounded-lg bg-white/5 text-neutral-300 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none active:scale-95 active:rotate-12"
              onClick={() => {
                setSeed(randomSeed());
                setCopied(false);
              }}
            >
              <Icon name="dice" class="size-6" />
            </button>
            <button
              type="button"
              aria-label="Copy link"
              title={copied() ? 'Link copied' : 'Copy a link to this seed'}
              disabled={seed().trim() === ''}
              class="grid size-12 shrink-0 place-items-center rounded-lg bg-white/5 ring-1 ring-white/10 transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none active:scale-95 disabled:opacity-40"
              classList={{ 'text-accent': copied(), 'text-neutral-300': !copied() }}
              onClick={() => {
                copyLink().catch(() => null);
              }}
            >
              <Icon name={copied() ? 'check' : 'link'} class="size-5" />
            </button>
          </div>
        </Show>

        <div class="mt-12 flex items-center gap-3">
          <button
            type="submit"
            class="flex h-14 items-center gap-3 rounded-lg bg-accent px-8 font-display text-xl font-bold tracking-wide text-neutral-950 shadow-[0_0_32px_-6px_var(--color-accent)] transition hover:brightness-110 focus-visible:ring-2 focus-visible:ring-white/60 focus-visible:outline-none active:scale-[0.97]"
          >
            Begin
          </button>
          <button
            type="button"
            class="flex h-14 items-center gap-2 rounded-lg px-5 text-sm text-neutral-400 transition hover:bg-white/5 hover:text-neutral-100 focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none active:scale-[0.97]"
            onClick={() => {
              props.onBack();
            }}
          >
            <Icon name="back" class="size-4" />
            Back <span class="kbd">Esc</span>
          </button>
        </div>
      </form>
    </section>
  );
}
