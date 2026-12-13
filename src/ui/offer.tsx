import { type JSX, Show, createSignal } from 'solid-js';
import { Button, Icon, Tooltip } from './kit';

interface StartProps {
  seed: string;
  // To the pick screen
  onSetOut: () => void;
  // A suspended run, where it stands, and how to take it up again
  saved: { seed: string; place: string } | null;
  onResume: () => void;
  onCompendium: () => void;
  onSettings: () => void;
  // Setting out on a seed typed in, and a link to this run's seed
  onSeed: (seed: string) => void;
  shareLink: () => string;
}

/**
 * The start of a run: a suspended run to continue, the way to the pick
 * screen, and a typed seed for a run someone shared.
 */
export default function StartPicker(props: StartProps): JSX.Element {
  const [seeding, setSeeding] = createSignal(false);
  return (
    <aside
      class="panel absolute top-1/2 left-1/2 w-[420px] max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 p-7"
      aria-label="A new run"
    >
      <div class="mb-7 text-center">
        <span class="mx-auto mb-3 grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent">
          <Icon name="bearer" class="size-9" />
        </span>
        <h2 class="font-display text-4xl font-bold tracking-wide text-neutral-50">Writbearer</h2>
      </div>
      <div class="flex flex-col gap-2">
        <Show when={props.saved} keyed>
          {(saved) => (
            <button
              type="button"
              class="rounded-xl bg-white/5 px-4 py-3 text-left ring-1 ring-accent/40 transition hover:bg-accent-soft active:scale-[0.98]"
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
        <Button
          tone="ghost"
          onClick={() => {
            props.onSettings();
          }}
        >
          <Icon name="settings" class="size-4" />
          Settings
        </Button>
      </div>
      <Show
        when={seeding()}
        fallback={
          <button
            type="button"
            class="mx-auto mt-4 block rounded text-xs text-neutral-500 underline-offset-4 transition hover:text-neutral-300 hover:underline focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none"
            onClick={() => {
              setSeeding(true);
            }}
          >
            Enter a seed
          </button>
        }
      >
        <SeedForm seed={props.seed} onSeed={props.onSeed} shareLink={props.shareLink} />
      </Show>
    </aside>
  );
}

interface SeedProps {
  seed: string;
  onSeed: (seed: string) => void;
  shareLink: () => string;
}

/**
 * A seed typed in to set out on a run someone shared, and this run's seed
 * with a button that copies a link to it.
 */
function SeedForm(props: SeedProps): JSX.Element {
  const [typed, setTyped] = createSignal('');
  const [copied, setCopied] = createSignal<string | null>(null);

  // Copies the link, or shows it to copy by hand when there is no
  // clipboard, as over plain HTTP.
  async function copyLink(): Promise<void> {
    const link = props.shareLink();
    try {
      await navigator.clipboard.writeText(link);
      setCopied('Link copied.');
    } catch {
      setCopied(link);
    }
  }

  return (
    <form
      class="mt-4"
      aria-label="Seed"
      onSubmit={(e) => {
        e.preventDefault();
        props.onSeed(typed());
      }}
    >
      <div class="flex gap-2">
        <input
          type="text"
          aria-label="Seed"
          placeholder={props.seed}
          maxLength={32}
          ref={(el) => {
            // Opened by a click, so the typing goes straight in
            queueMicrotask(() => {
              el.focus();
            });
          }}
          class="h-9 min-w-0 flex-1 rounded-lg bg-black/40 px-3 font-mono text-sm text-neutral-100 uppercase ring-1 ring-white/10 outline-none placeholder:text-neutral-600 focus:ring-accent/60"
          value={typed()}
          onInput={(e) => {
            setTyped(e.currentTarget.value);
          }}
        />
        <Button type="submit" class="h-9" disabled={typed().trim() === ''}>
          Play
        </Button>
        <Tooltip content={() => `Copy a link to seed ${props.seed}`}>
          {(anchor) => (
            <button
              type="button"
              {...anchor}
              aria-label="Copy link"
              class="grid size-9 shrink-0 place-items-center rounded-lg text-neutral-400 transition hover:bg-white/6 hover:text-neutral-100 focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none active:scale-95"
              onClick={() => {
                copyLink().catch(() => null);
              }}
            >
              <Icon name="link" class="size-5" />
            </button>
          )}
        </Tooltip>
      </div>
      <Show when={copied()}>
        <p class="mt-2 text-center text-xs break-all text-neutral-400 select-all" role="status">
          {copied()}
        </p>
      </Show>
    </form>
  );
}
