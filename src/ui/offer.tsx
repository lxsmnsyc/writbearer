import { type JSX, Show, createSignal } from 'solid-js';
import { Button, Icon } from './kit';

interface StartProps {
  seed: string;
  gold: number;
  // To the pick screen
  onSetOut: () => void;
  // A suspended run, where it stands, and how to take it up again
  saved: { seed: string; place: string } | null;
  onResume: () => void;
  onCompendium: () => void;
  // Starting on a seed typed in, or a new random one, and copying a link
  // to this one
  onSeed: (seed: string | null) => void;
  shareLink: () => string;
}

/**
 * The start of a run: its seed, a suspended run to continue, and
 * the way to the pick screen.
 */
export default function StartPicker(props: StartProps): JSX.Element {
  return (
    <aside
      class="panel absolute top-1/2 left-1/2 w-[520px] -translate-x-1/2 -translate-y-1/2 p-7"
      aria-label="A new run"
    >
      <div class="mb-6 text-center">
        <span class="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent">
          <Icon name="bearer" class="size-9" />
        </span>
        <h2 class="font-display text-4xl font-bold tracking-wide text-neutral-50">Writbearer</h2>
        <p class="mt-1 text-xs tracking-[0.2em] text-neutral-500 uppercase">A new run</p>
      </div>
      <p class="mt-3 mb-5 text-sm leading-relaxed text-neutral-400">
        The Guild sends the Writ down into the Hollow. Six recruits wait, and four may go, one of
        them a fighter. The Guild's purse holds{' '}
        <span class="font-semibold text-accent">{props.gold} gold</span> for the stalls. No one is
        left to hire below.
      </p>
      <SeedBar seed={props.seed} onSeed={props.onSeed} shareLink={props.shareLink} />
      <div class="mt-5 flex flex-col gap-2">
        <Show when={props.saved} keyed>
          {(saved) => (
            <button
              type="button"
              class="rounded-xl bg-white/5 px-4 py-3 text-left ring-1 ring-accent/40 transition hover:bg-accent-soft"
              onClick={() => {
                props.onResume();
              }}
            >
              <span class="font-semibold text-neutral-50">Continue the last run</span>
              <span class="block text-xs text-neutral-400">
                Seed {saved.seed} · {saved.place}. Setting out instead starts over.
              </span>
            </button>
          )}
        </Show>
        <Button
          tone="primary"
          size="lg"
          onClick={() => {
            props.onSetOut();
          }}
        >
          Pick the party
        </Button>
        <Button
          tone="ghost"
          aria-label="The Compendium (K)"
          onClick={() => {
            props.onCompendium();
          }}
        >
          <Icon name="compendium" class="size-4" />
          The Compendium <span class="kbd">K</span>
        </Button>
      </div>
      <p class="mt-5 text-center text-[10px] text-neutral-600">
        Icons by Lorc, Delapouite and others at game-icons.net, under CC BY 3.0.
      </p>
    </aside>
  );
}

interface SeedProps {
  seed: string;
  onSeed: (seed: string | null) => void;
  shareLink: () => string;
}

/**
 * The run's seed: typed in to play a run someone shared, drawn anew, or
 * copied as a link to share this one.
 */
function SeedBar(props: SeedProps): JSX.Element {
  const [typed, setTyped] = createSignal('');
  const [copied, setCopied] = createSignal<string | null>(null);
  const copy = async (): Promise<void> => {
    const link = props.shareLink();
    try {
      await navigator.clipboard.writeText(link);
      setCopied('Link copied.');
    } catch {
      // No clipboard, as over plain HTTP: show the link to copy by hand.
      setCopied(link);
    }
  };
  return (
    <form
      class="well p-3"
      aria-label="Seed"
      onSubmit={(e) => {
        e.preventDefault();
        props.onSeed(typed());
        setTyped('');
        setCopied(null);
      }}
    >
      <div class="mb-2 flex items-center gap-2">
        <Icon name="seed" class="size-4 text-neutral-500" />
        <span class="eyebrow">Seed</span>{' '}
        <span class="font-mono text-sm font-semibold text-neutral-100">{props.seed}</span>
        <span class="flex-1" />
        <Button
          size="sm"
          tone="ghost"
          onClick={() => {
            props.onSeed(null);
            setCopied(null);
          }}
        >
          New seed
        </Button>
        <Button
          size="sm"
          tone="ghost"
          onClick={() => {
            copy().catch(() => null);
          }}
        >
          Copy link
        </Button>
      </div>
      <div class="flex gap-2">
        <input
          type="text"
          aria-label="Play a seed"
          placeholder="Play a seed"
          maxLength={32}
          class="h-8 flex-1 rounded-lg bg-black/40 px-3 font-mono text-sm text-neutral-100 uppercase ring-1 ring-white/10 outline-none placeholder:text-neutral-600 placeholder:normal-case focus:ring-accent/60"
          value={typed()}
          onInput={(e) => {
            setTyped(e.currentTarget.value);
          }}
        />
        <Button type="submit" size="sm" class="h-8">
          Play
        </Button>
      </div>
      <Show when={copied()}>
        <p class="mt-2 text-xs break-all text-neutral-400 select-all" role="status">
          {copied()}
        </p>
      </Show>
    </form>
  );
}
