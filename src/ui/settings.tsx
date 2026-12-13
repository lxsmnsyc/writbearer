import { type JSX, createSignal, onCleanup, onMount } from 'solid-js';
import { Panel, Tabs } from './kit';

interface Props {
  onClose: () => void;
}

const TABS = [{ value: 'credits', name: 'Credits' }] as const;

const LINK =
  'text-neutral-200 underline underline-offset-4 transition hover:text-accent focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none';

/**
 * The settings screen. It replaces the title while open and closes with
 * its button or Escape.
 */
export default function SettingsPanel(props: Props): JSX.Element {
  const [tab, setTab] = createSignal<'credits'>('credits');

  onMount(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        props.onClose();
      }
    };
    addEventListener('keydown', onKeyDown);
    onCleanup(() => {
      removeEventListener('keydown', onKeyDown);
    });
  });

  return (
    <Panel
      label="Settings"
      title="Settings"
      subtitle={
        <>
          <span class="kbd">Esc</span> to close.
        </>
      }
      icon="settings"
      place="center"
      class="w-[520px] max-w-[calc(100%-2rem)]"
      onClose={() => {
        props.onClose();
      }}
    >
      <Tabs
        label="Settings"
        value={tab()}
        onChange={(t) => {
          setTab(t);
        }}
        tabs={TABS}
      />
      <section class="flex flex-col gap-3 text-sm text-neutral-300" aria-label="Credits">
        <p>
          Icons by Lorc, Delapouite and others, from{' '}
          <a class={LINK} href="https://game-icons.net" target="_blank" rel="noreferrer">
            game-icons.net
          </a>
          , under{' '}
          <a
            class={LINK}
            href="https://creativecommons.org/licenses/by/3.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY 3.0
          </a>
          .
        </p>
      </section>
    </Panel>
  );
}
