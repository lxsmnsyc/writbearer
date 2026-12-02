import { For, type JSX, Show, createSignal } from 'solid-js';
import type Game from '../game/game';
import type Unit from '../sim/unit';
import { iconOr } from './icons';
import { Button, Icon, Notice, Panel } from './kit';

interface Props {
  game: Game;
  // Bumped by the game whenever lives are given, so the panel reads them again
  version: number;
}

/**
 * Gives the lives of a Lives chest to mercs, one at a time, any number to
 * one merc. The game is paused while it is open. Closing it keeps the lives
 * that are left; a merc's panel opens it again.
 */
export default function Lives(props: Props): JSX.Element {
  const [message, setMessage] = createSignal<string | null>(null);
  const open = (): boolean => props.version >= 0 && props.game.livesOpen;
  const left = (): number => (props.version >= 0 ? props.game.spareLives : 0);
  const mercs = (): Unit[] => (props.version >= 0 ? props.game.mercsOf() : []);
  // Read in a function, so the count follows the version
  const livesOf = (merc: Unit): number => (props.version >= 0 ? merc.lives : 0);

  return (
    <Show when={open()}>
      <Panel
        label="Lives"
        title="Lives"
        icon="life"
        place="center"
        class="w-[420px]"
        aside={
          <span class="flex items-center gap-1 text-lg font-semibold text-accent">
            <Icon name="life" class="size-5" />
            {left()}
          </span>
        }
        onClose={() => {
          setMessage(null);
          props.game.openLives(false);
        }}
      >
        <ul class="flex flex-col gap-2">
          <For each={mercs()}>
            {(merc, i) => (
              <li class="well flex items-center gap-3 p-3">
                <Icon name={iconOr(merc.kind, 'vanguard')} class="size-7" />
                <span class="min-w-0 flex-1 truncate text-sm text-neutral-200">{merc.name}</span>
                <span class="flex items-center gap-1 text-sm text-neutral-300">
                  <Icon name="life" class="size-4" />
                  {livesOf(merc)}
                </span>
                <Button
                  tone="primary"
                  size="sm"
                  aria-label={`Give a life to ${merc.name}`}
                  disabled={left() <= 0}
                  onClick={() => {
                    setMessage(props.game.giveLife(i()));
                  }}
                >
                  +1
                </Button>
              </li>
            )}
          </For>
        </ul>
        <Notice text={message()} />
      </Panel>
    </Show>
  );
}
