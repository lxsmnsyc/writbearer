import { For, type JSX, Show, createSignal } from 'solid-js';
import type Game from '../game/game';
import type { UpgradeOffer as UpgradeOfferData } from '../game/offers';
import { type Tier, type Upgrade, buildFor, countOf, upgradeById } from '../sim/builds';
import type { Skill } from '../sim/skill';
import { effectiveRank } from '../sim/unit/casting';
import type Unit from '../sim/unit';
import { iconOr } from './icons';
import { Icon, Notice, Panel } from './kit';

interface Props {
  game: Game;
  // Bumped by the game whenever an offer opens or is taken, so the panel reads it again
  version: number;
}

const TIER_LABEL: Record<Tier, string> = {
  common: 'Common upgrade',
  elite: 'Elite upgrade',
  legendary: 'Legendary upgrade',
};

// The name's color: legendaries in amber, elites in the accent, commons in gray
const TIER_CLASS: Record<Tier, string> = {
  common: 'text-neutral-300',
  elite: 'text-accent',
  legendary: 'text-amber-400',
};

/**
 * Upgrade offer for one merc: 3 cards, the player takes 1. The game is
 * paused until a card is taken, so the panel has no close button.
 */
export default function UpgradeOffer(props: Props): JSX.Element {
  const [message, setMessage] = createSignal<string | null>(null);
  const offer = (): UpgradeOfferData | null => (props.version >= 0 ? props.game.offer : null);

  return (
    <Show when={offer()} keyed>
      {(open) => {
        const merc = (): Unit => props.game.mercsOf()[open.merc];
        return (
          <Panel
            label={TIER_LABEL[open.tier]}
            title={open.title}
            icon="mastery"
            place="center"
            class="w-[640px]"
          >
            <ul class="grid grid-cols-3 gap-3">
              <For each={open.cards}>
                {(id, i) => {
                  const upgrade = (): Upgrade | undefined => upgradeById(id);
                  const spell = (): Skill | undefined =>
                    buildFor(merc().kind)?.spells.find((s) => s.id === upgrade()?.spell);
                  return (
                    <li>
                      <button
                        type="button"
                        aria-label={`Take ${upgrade()?.name ?? id} for ${merc().name}`}
                        class="well flex h-full w-full flex-col gap-2 p-3 text-left transition hover:bg-white/10"
                        onClick={() => {
                          setMessage(props.game.pickCard(i()));
                        }}
                      >
                        <span class="flex items-center gap-2 text-neutral-200">
                          <Icon name={iconOr(merc().kind, 'vanguard')} class="size-6" />
                          <span class="min-w-0 truncate text-sm">{merc().name}</span>
                        </span>
                        <Show when={upgrade()}>
                          {(u) => (
                            <>
                              <span class={`text-sm font-semibold ${TIER_CLASS[open.tier]}`}>
                                {u().name}
                                <Show when={countOf(merc(), u().id) > 0}>
                                  {` (now ×${countOf(merc(), u().id)})`}
                                </Show>
                              </span>
                              <span class="text-[11px] text-neutral-500">{spell()?.name}</span>
                              <span class="text-xs text-neutral-300">
                                {u().describe(
                                  effectiveRank(merc(), u().spell),
                                  countOf(merc(), u().id) + 1,
                                )}
                              </span>
                            </>
                          )}
                        </Show>
                      </button>
                    </li>
                  );
                }}
              </For>
            </ul>
            <Notice text={message()} />
          </Panel>
        );
      }}
    </Show>
  );
}
