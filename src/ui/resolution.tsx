import { type JSX, Show } from 'solid-js';
import type Game from '../game/game';
import { Button, Panel } from './kit';

interface Props {
  game: Game;
  // Bumped by the game whenever its state changes, so the screen reads it again
  version: number;
}

const KEY_LINE = ['', 'The first key is yours.', 'The second key is yours.'];

/**
 * The short screen after the Guild's portal: the contract is settled and the
 * party goes on. The game is paused while it is open; closing it moves on.
 */
export default function Resolution(props: Props): JSX.Element {
  const open = (): boolean => props.version >= 0 && props.game.resolutionOpen;
  const keys = (): number => (props.version >= 0 ? props.game.regionKeys : 0);

  return (
    <Show when={open()}>
      <Panel
        label="Contract settled"
        title="Contract settled"
        icon="seed"
        place="center"
        class="w-[380px]"
      >
        <p class="mb-4 text-sm text-neutral-300">
          The boss is dead and the Guild has its due. The party steps through the portal.
        </p>
        <Show when={keys() > 0}>
          <p class="well mb-4 p-3 text-sm text-neutral-200">{KEY_LINE[keys()]}</p>
        </Show>
        <Button
          tone="primary"
          onClick={() => {
            props.game.closeResolution();
          }}
        >
          Go through
        </Button>
      </Panel>
    </Show>
  );
}
