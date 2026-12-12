import { For, type JSX, Show, createSignal } from 'solid-js';
import type Game from '../game/game';
import type { UpgradeOffer as UpgradeOfferData } from '../game/offers';
import { type Tier, type Upgrade, buildFor, countOf, upgradeById } from '../sim/builds';
import { ELITE_ONLY, RARITY_SCALE, type Rarity, describeHeld } from '../sim/rarity';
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
  common: 'Upgrade cards',
  elite: 'Elite upgrade cards',
  covenant: 'Covenant upgrade',
};

// The name's color: covenants in amber, elites in the accent, commons in gray
// A rarity's name color, from gray up to violet
const RARITY_CLASS: Record<Rarity, string> = {
  common: 'text-neutral-300',
  uncommon: 'text-green-400',
  rare: 'text-sky-400',
  epic: 'text-purple-400',
  legendary: 'text-orange-400',
  mythical: 'text-rose-400',
  ancient: 'text-yellow-300',
  primordial: 'text-fuchsia-300',
};

const COVENANT_CLASS = 'text-amber-400';

// The label of a rarity: "Rare"
const rarityName = (rarity: Rarity): string => rarity[0].toUpperCase() + rarity.slice(1);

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
                {(card, i) => {
                  const lines = (): Upgrade[] => card.lines.flatMap((id) => upgradeById(id) ?? []);
                  const spell = (): Skill | undefined =>
                    buildFor(merc().kind)?.spells.find((s) => s.id === card.spell);
                  const scale = (): number => (card.rarity ? RARITY_SCALE[card.rarity].scale : 1);
                  const nameClass = (): string =>
                    card.rarity ? RARITY_CLASS[card.rarity] : COVENANT_CLASS;
                  return (
                    <li>
                      <button
                        type="button"
                        aria-label={`Take ${lines()
                          .map((u) => u.name)
                          .join(', ')} for ${merc().name}`}
                        class="well flex h-full w-full flex-col gap-2 p-3 text-left transition hover:bg-white/10"
                        onClick={() => {
                          setMessage(props.game.pickCard(i()));
                        }}
                      >
                        <span class="flex items-center gap-2 text-neutral-200">
                          <Icon name={iconOr(merc().kind, 'vanguard')} class="size-6" />
                          <span class="min-w-0 truncate text-sm">{merc().name}</span>
                        </span>
                        <Show when={card.rarity}>
                          {(rarity) => (
                            <span class={`text-xs font-semibold uppercase ${nameClass()}`}>
                              {rarityName(rarity())}
                              {` ×${scale()}`}
                            </span>
                          )}
                        </Show>
                        <span class="text-[11px] text-neutral-500">{spell()?.name}</span>
                        <For each={lines()}>
                          {(u) => (
                            <span class="flex flex-col">
                              <span class={`text-sm font-semibold ${nameClass()}`}>
                                {u.name}
                                <Show when={countOf(merc(), u.id) > 0}>
                                  {` (now ×${countOf(merc(), u.id)})`}
                                </Show>
                              </span>
                              <span class="text-xs text-neutral-300">
                                {describeHeld(
                                  u,
                                  effectiveRank(merc(), u.spell),
                                  countOf(merc(), u.id) +
                                    scale() * (ELITE_ONLY.has(u.id) ? 0.5 : 1),
                                )}
                              </span>
                            </span>
                          )}
                        </For>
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
