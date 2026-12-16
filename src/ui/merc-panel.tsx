import { For, Index, type JSX, Show, createSignal, onCleanup } from 'solid-js';
import type { IconName } from './icons';
import {
  DEFAULT_TOGGLES,
  DRINK_AT,
  Priority,
  Stance,
  type Toggles,
  setToggles as applyToggles,
  copyToggles,
  skillMode,
} from '../sim/ai';
import { activeRows } from '../sim/ai/item-abilities';
import { SimEvents } from '../sim/events';
import type { SkillMode } from '../sim/skill';
import { TRAIT_BY_ID } from '../content/traits';
import { itemName } from '../gen/loot';
import {
  MORALE_NAME,
  Morale,
  effectiveDiscipline,
  moraleOf,
  prioritiesFollowed,
} from '../sim/morale';
import { resourcesOf } from '../sim/resource';
import { xpToNext } from '../sim/progress';
import type Unit from '../sim/unit';
import { isIconName } from './icons';
import { CloseMark, Icon, Tooltip } from './kit';
import SpellBar from './spell-bar';
import StatSheet from './stat-sheet';
import { nextWeapon } from '../game/recipes';
import { type WeaponTier, weaponOf } from '../sim/weapon';

// How many target priorities a merc follows. Discipline will set this later.
const MAX_PRIORITIES = 3;
const MIN_CHASE = 3;
const MAX_CHASE = 12;

const STANCES: { value: Stance; name: string; note: string; icon: IconName }[] = [
  { value: Stance.Guard, name: 'Guard', note: 'Stays beside the bearer.', icon: 'guard' },
  {
    value: Stance.Advance,
    name: 'Advance',
    note: 'Walks ahead and clears the way.',
    icon: 'advance',
  },
  {
    value: Stance.Hold,
    name: 'Hold',
    note: 'Stands its ground. Fights only what comes close.',
    icon: 'hold',
  },
];

const PRIORITIES: { value: Priority; name: string; icon: IconName }[] = [
  { value: Priority.AttackingBearer, name: 'Enemies going for the bearer', icon: 'bearer' },
  { value: Priority.Nearest, name: 'Nearest enemy', icon: 'nearest' },
  { value: Priority.LowestHealth, name: 'Weakest enemy', icon: 'weakest' },
  { value: Priority.Elites, name: 'Elites and bosses', icon: 'elite' },
  { value: Priority.Casters, name: 'Casters and healers', icon: 'casters' },
  { value: Priority.Heralds, name: 'Heralds running for a horn', icon: 'hornPost' },
  { value: Priority.WeakToElement, name: 'Enemies weak to its element', icon: 'gem' },
];

const DRINK_RULES: { value: number; name: string }[] = [
  { value: DRINK_AT.half, name: '50%' },
  { value: DRINK_AT.low, name: '30%' },
  { value: DRINK_AT.emergency, name: '15%' },
];

function findPriority(p: Priority): (typeof PRIORITIES)[number] {
  for (const x of PRIORITIES) {
    if (x.value === p) {
      return x;
    }
  }
  return PRIORITIES[0];
}

interface Props {
  unit: Unit;
  onClose: () => void;
  // Opens the pack on this merc, to hand it gear
  onGear: () => void;
  // Lives from a chest still to give, and the button that opens the screen to give them
  spareLives: number;
  onLives: () => void;
  // Called after a skill or stat point is spent
  onChange: () => void;
  // Whether the party stands in the Guild House, where the weapon is raised
  atGuild: boolean;
  gold: number;
  // Raises the weapon a tier; returns why it could not, or null
  onRaiseWeapon: () => string | null;
}

type Tab = 'orders' | 'stats';

// A weapon tier's numbers, as one line
function describeWeapon(t: WeaponTier): string {
  const parts: string[] = [];
  if (t.matk > 0) {
    parts.push(`magic attack ${t.matk}`);
  } else {
    parts.push(`damage ${t.damage.min}-${t.damage.max}`);
  }
  if (t.armor !== undefined) {
    parts.push(`armor ${t.armor}`);
  }
  if (t.block) {
    parts.push(`block ${t.block.chance}%`);
  }
  return parts.join(', ');
}

// How a morale reads on its badge: red when low, green when high
function getMoraleTone(m: Morale): 'bad' | 'good' | 'plain' {
  if (m <= Morale.Low) {
    return 'bad';
  }
  return m > Morale.Normal ? 'good' : 'plain';
}

// How far the merc chases with its orders at `chase`, after what its job
// and traits change, such as the Warden's Interpose
function getChase(unit: Unit, chase: number): number {
  const check = { id: 'CheckChase', disabled: false, source: unit, value: chase };
  unit.sim.emit(SimEvents.CheckChase, check);
  return check.value;
}

// A small round badge under the portrait: an icon, a number, its card in a tooltip
function Badge(props: {
  icon: IconName;
  label: string;
  tip: JSX.Element;
  value?: JSX.Element;
  tone?: 'plain' | 'good' | 'bad' | 'trait';
}): JSX.Element {
  return (
    <Tooltip content={() => props.tip}>
      {(anchor) => (
        <span
          {...anchor}
          tabIndex={0}
          role="img"
          aria-label={props.label}
          class="flex h-7 items-center gap-1 rounded-full px-2 text-xs font-semibold tabular-nums ring-1 outline-none focus-visible:ring-2 focus-visible:ring-accent"
          classList={{
            'bg-white/5 text-neutral-200 ring-white/10': (props.tone ?? 'plain') === 'plain',
            'bg-emerald-500/10 text-emerald-300 ring-emerald-400/30': props.tone === 'good',
            'bg-red-500/10 text-red-300 ring-red-400/30': props.tone === 'bad',
            'bg-accent-soft text-accent ring-accent/30': props.tone === 'trait',
          }}
        >
          <Icon name={props.icon} class="size-4" />
          {props.value}
        </span>
      )}
    </Tooltip>
  );
}

/**
 * The merc's job weapon as a badge: its tier as pips, its numbers and the
 * next tier's in the tooltip, and at the Guild House a button that raises
 * it. Not an item: it is never sold or refunded.
 */
function WeaponBadge(props: {
  unit: Unit;
  atGuild: boolean;
  gold: number;
  onRaise: () => string | null;
}): JSX.Element {
  const [why, setWhy] = createSignal<string | null>(null);
  // Read through gold, which a raise changes, so the tier shown follows it
  const level = (): 1 | 2 | 3 | null => (props.gold >= 0 ? props.unit.weaponLevel : null);
  const next = (): ReturnType<typeof nextWeapon> =>
    props.gold >= 0 ? nextWeapon(props.unit) : null;
  return (
    <Show when={level()}>
      {(lv) => (
        <span class="flex items-center gap-1" aria-label="Weapon">
          <Tooltip
            content={() => (
              <>
                <p class="text-sm font-semibold text-neutral-50">
                  {weaponOf(props.unit.kind, lv()).name}
                </p>
                <p class="text-neutral-500">Weapon, tier {lv()} of 3</p>
                <p class="mt-1">{describeWeapon(weaponOf(props.unit.kind, lv()))}</p>
                <Show when={next()}>
                  {(n) => (
                    <p class="mt-2 border-t border-white/10 pt-2 text-neutral-400">
                      Next, {n().name}: {describeWeapon(weaponOf(props.unit.kind, n().level))}.
                      {props.atGuild ? '' : ' Raised at the Guild House.'}
                    </p>
                  )}
                </Show>
                <Show when={why()}>
                  <p class="mt-1 text-red-300">{why()}</p>
                </Show>
              </>
            )}
          >
            {(anchor) => (
              <span
                {...anchor}
                tabIndex={0}
                role="img"
                aria-label={`${weaponOf(props.unit.kind, lv()).name}, tier ${lv()} of 3`}
                class="flex h-7 items-center gap-1.5 rounded-full bg-white/5 px-2 text-neutral-200 ring-1 ring-white/10 outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <Icon name="weapon" class="size-4" />
                <span class="flex gap-0.5">
                  <For each={[1, 2, 3]}>
                    {(t) => (
                      <span
                        class="size-1.5 rotate-45"
                        classList={{ 'bg-accent': t <= lv(), 'bg-white/15': t > lv() }}
                      />
                    )}
                  </For>
                </span>
              </span>
            )}
          </Tooltip>
          <Show when={props.atGuild && next()}>
            {(n) => (
              <button
                type="button"
                aria-label={`Raise weapon to ${n().name}`}
                disabled={props.gold < n().cost}
                class="flex h-7 items-center gap-1 rounded-full bg-accent px-2 text-xs font-semibold text-neutral-950 transition hover:brightness-110 active:scale-95 disabled:opacity-40"
                onClick={() => {
                  setWhy(props.onRaise());
                }}
              >
                <Icon name="points" class="size-3.5" />
                <Icon name="gold" class="size-3.5" />
                {n().cost}
              </button>
            )}
          </Show>
        </span>
      )}
    </Show>
  );
}

// A bar with its numbers inside, as a game's unit frame
function Bar(props: { value: number; max: number; color: string; label: string }): JSX.Element {
  const share = (): number =>
    props.max > 0 ? Math.max(0, Math.min(100, (100 * props.value) / props.max)) : 0;
  return (
    <div
      class="relative h-4 overflow-hidden rounded bg-black/60 ring-1 ring-white/10"
      role="meter"
      aria-label={props.label}
      aria-valuenow={Math.ceil(props.value)}
      aria-valuemax={props.max}
    >
      <div
        class="h-full transition-[width] duration-200"
        style={{ width: `${share()}%`, background: props.color }}
      />
      <span class="absolute inset-0 grid place-items-center text-[10px] font-semibold text-white tabular-nums [text-shadow:0_1px_2px_#000]">
        {Math.max(0, Math.ceil(props.value))} / {props.max}
      </span>
    </div>
  );
}

// One row of the orders: its icon (named in a tooltip) and its controls
function OrderRow(props: { icon: IconName; name: string; children: JSX.Element }): JSX.Element {
  return (
    <div class="flex items-center gap-3">
      <Tooltip content={() => <p>{props.name}</p>}>
        {(anchor) => (
          <span
            {...anchor}
            tabIndex={0}
            role="img"
            aria-label={props.name}
            class="grid size-8 shrink-0 place-items-center rounded-lg text-neutral-500 outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Icon name={props.icon} class="size-5" />
          </span>
        )}
      </Tooltip>
      <div class="min-w-0 flex-1">{props.children}</div>
    </div>
  );
}

/**
 * One merc's sheet, as a game's unit frame: portrait, level and bars, its
 * standing as badges, its spells as a hotbar, then its orders and stats as
 * icons. Every explanation is in a tooltip. The game is paused while it is
 * open.
 */
export default function MercPanel(props: Props): JSX.Element {
  const [tab, setTab] = createSignal<Tab>('orders');
  // Bumped when a skill or stat point is spent, so the panel reads the merc again.
  const [version, setVersion] = createSignal(0);
  // Health, mana and resources live outside the reactive graph, so read them on a timer.
  const [tick, setTick] = createSignal(0);
  const timer = setInterval(() => {
    setTick((t) => t + 1);
  }, 100);
  onCleanup(() => {
    clearInterval(timer);
  });
  const live = (): Unit => (tick() >= 0 && version() >= 0 ? props.unit : props.unit);
  const spent = (): void => {
    setVersion((v) => v + 1);
    props.onChange();
  };
  const belt = (): string => {
    const potions: string[] = [];
    for (const p of props.unit.belt) {
      if (p !== null) {
        potions.push(itemName(p));
      }
    }
    return potions.length > 0 ? potions.join(', ') : 'nothing';
  };
  // A Veteran follows one more target priority.
  const maxPriorities = (): number =>
    MAX_PRIORITIES + (props.unit.traits.includes('veteran') ? 1 : 0);
  const followed = (): number => (version() >= 0 ? prioritiesFollowed(props.unit) : 0);
  const [toggles, setToggles] = createSignal<Toggles>(
    copyToggles(props.unit.toggles ?? DEFAULT_TOGGLES),
  );

  function update(next: Toggles): void {
    setToggles(next);
    applyToggles(props.unit, next);
  }

  // Moves the priority at `from` to slot `to`, the ones between shifting over
  function movePriority(from: number, to: number): void {
    const list = [...toggles().priorities];
    if (from === to || from < 0 || from >= list.length) {
      return;
    }
    const [p] = list.splice(from, 1);
    list.splice(Math.min(to, list.length), 0, p);
    update({ ...toggles(), priorities: list });
  }

  function removePriority(index: number): void {
    const list: Priority[] = [];
    for (const [i, p] of toggles().priorities.entries()) {
      if (i !== index) {
        list.push(p);
      }
    }
    update({ ...toggles(), priorities: list });
  }

  function addPriority(p: Priority): void {
    update({ ...toggles(), priorities: [...toggles().priorities, p] });
  }

  const unused = (): (typeof PRIORITIES)[number][] => {
    const out: (typeof PRIORITIES)[number][] = [];
    for (const p of PRIORITIES) {
      if (!toggles().priorities.includes(p.value)) {
        out.push(p);
      }
    }
    return out;
  };

  function setSkill(id: string, mode: SkillMode): void {
    update({ ...toggles(), skills: { ...toggles().skills, [id]: mode } });
  }

  const traits = (): { name: string; note: string }[] => {
    const out: { name: string; note: string }[] = [];
    for (const id of props.unit.traits) {
      out.push({
        name: TRAIT_BY_ID.get(id)?.name ?? id,
        note: TRAIT_BY_ID.get(id)?.description ?? '',
      });
    }
    return out;
  };
  const morale = (): Morale => (version() >= 0 ? moraleOf(props.unit) : Morale.Normal);
  // The priority held down to drag it to another slot; a release anywhere drops it
  const [dragged, setDragged] = createSignal<number | null>(null);
  const drop = (): void => {
    // After the slot's own pointerup, which moves it
    queueMicrotask(() => {
      setDragged(null);
    });
  };
  addEventListener('pointerup', drop);
  onCleanup(() => {
    removeEventListener('pointerup', drop);
  });

  return (
    <aside
      class="panel absolute top-6 right-6 flex max-h-[calc(100%-9rem)] w-[400px] flex-col p-4"
      aria-label={`Orders for ${props.unit.name}`}
    >
      <header class="flex gap-3">
        <div class="relative shrink-0">
          <span class="grid size-16 place-items-center rounded-xl bg-accent-soft text-accent ring-1 ring-accent/30">
            <Icon
              name={isIconName(props.unit.kind) ? props.unit.kind : 'vanguard'}
              class="size-11"
            />
          </span>
          <span
            class="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full bg-neutral-900 text-[11px] font-bold text-accent ring-2 ring-accent/60"
            aria-label={`Level ${live().level}`}
          >
            {live().level}
          </span>
        </div>
        <div class="min-w-0 flex-1">
          <div class="mb-1.5 flex items-center gap-1">
            <h2 class="flex-1 truncate font-display text-lg leading-tight font-semibold text-neutral-50">
              The {props.unit.name}
            </h2>
            <Show when={props.spareLives > 0}>
              <button
                type="button"
                aria-label={`Give ${props.spareLives} spare lives`}
                class="flex h-7 items-center gap-1 rounded-lg px-1.5 text-xs text-neutral-300 transition hover:bg-white/10"
                onClick={() => {
                  props.onLives();
                }}
              >
                <Icon name="life" class="size-4 text-health" />
                {props.spareLives}
              </button>
            </Show>
            <Tooltip content={() => <p>Gear</p>}>
              {(anchor) => (
                <button
                  type="button"
                  {...anchor}
                  aria-label="Gear"
                  class="grid size-7 place-items-center rounded-lg text-neutral-400 transition hover:bg-white/10 hover:text-neutral-100"
                  onClick={() => {
                    props.onGear();
                  }}
                >
                  <Icon name="pack" class="size-4" />
                </button>
              )}
            </Tooltip>
            <button
              type="button"
              aria-label="Close"
              class="grid size-7 place-items-center rounded-lg text-neutral-500 transition hover:bg-white/10 hover:text-neutral-100"
              onClick={() => {
                props.onClose();
              }}
            >
              <CloseMark class="size-4" />
            </button>
          </div>
          <div class="space-y-1">
            <Bar
              label="Health"
              value={live().hp}
              max={live().derived.maxHp}
              color="var(--color-health)"
            />
            <Bar
              label="Mana"
              value={live().mana}
              max={live().derived.maxMana}
              color="var(--color-mana)"
            />
            <Index each={tick() >= 0 ? resourcesOf(props.unit) : []}>
              {(res) => (
                <Bar
                  label={res().name}
                  value={res().amount}
                  max={res().max}
                  color="var(--color-mana)"
                />
              )}
            </Index>
          </div>
        </div>
      </header>

      <Tooltip
        content={() => (
          <p>
            Experience {Math.floor(live().xp)} / {xpToNext(live().level)}
          </p>
        )}
      >
        {(anchor) => (
          <div
            {...anchor}
            class="mt-3 h-1 overflow-hidden rounded-full bg-black/60"
            role="meter"
            aria-label="Experience"
            aria-valuenow={Math.floor(live().xp)}
            aria-valuemax={xpToNext(live().level)}
          >
            <div
              class="h-full bg-xp transition-[width] duration-200"
              style={{ width: `${Math.min(100, (100 * live().xp) / xpToNext(live().level))}%` }}
            />
          </div>
        )}
      </Tooltip>

      <div class="mt-3 mb-4 flex flex-wrap items-center gap-1.5">
        <Badge
          icon="life"
          label={`${live().lives} lives`}
          value={live().lives}
          tone={live().lives === 0 ? 'bad' : 'plain'}
          tip={
            <p>
              <span class="font-semibold text-neutral-50">Lives.</span> A fall spends one, and the
              merc stands up after a short wait. With none, it stands up when the area is cleared.
            </p>
          }
        />
        <Badge
          icon="morale"
          label={`Morale ${MORALE_NAME[morale()]}`}
          value={Math.round(live().morale)}
          tone={getMoraleTone(morale())}
          tip={
            <p>
              <span class="font-semibold text-neutral-50">Morale: {MORALE_NAME[morale()]}.</span>
            </p>
          }
        />
        <Badge
          icon="discipline"
          label={`Discipline ${live().discipline}`}
          value={effectiveDiscipline(live())}
          tip={
            <p>
              <span class="font-semibold text-neutral-50">
                Discipline {live().discipline}
                {live().disciplineBonus > 0 ? ` +${live().disciplineBonus}` : ''},{' '}
                {effectiveDiscipline(live())} in a fight.
              </span>{' '}
              Sets how many target priorities it follows, and how fast it answers a shout.
            </p>
          }
        />
        <WeaponBadge
          unit={props.unit}
          atGuild={props.atGuild}
          gold={props.gold}
          onRaise={() => props.onRaiseWeapon()}
        />
        <For each={traits()}>
          {(t) => (
            <Badge
              icon="trait"
              label={t.name}
              tone="trait"
              tip={
                <p>
                  <span class="font-semibold text-accent">{t.name}.</span> {t.note}
                </p>
              }
            />
          )}
        </For>
      </div>

      <SpellBar
        unit={props.unit}
        version={version()}
        onSpend={spent}
        mode={(id) => skillMode(toggles(), id)}
        onMode={setSkill}
        items={activeRows(props.unit, toggles())}
      />

      <div class="mb-3 flex gap-1 border-b border-white/10" role="tablist" aria-label="Sheet">
        <For
          each={[
            { value: 'orders' as const, name: 'Orders', icon: 'hold' as const, points: 0 },
            {
              value: 'stats' as const,
              name: 'Stats',
              icon: 'str' as const,
              points: version() >= 0 ? props.unit.statPoints : 0,
            },
          ]}
        >
          {(t) => (
            <button
              type="button"
              role="tab"
              aria-selected={tab() === t.value}
              aria-label={t.name}
              class="relative -mb-px flex h-9 items-center gap-1.5 border-b-2 px-3 text-sm transition"
              classList={{
                'border-accent text-neutral-50': tab() === t.value,
                'border-transparent text-neutral-500 hover:text-neutral-200': tab() !== t.value,
              }}
              onClick={() => {
                setTab(t.value);
              }}
            >
              <Icon name={t.icon} class="size-4" />
              {t.name}
              <Show when={t.points > 0}>
                <span class="grid size-4 place-items-center rounded-full bg-accent text-[10px] font-bold text-neutral-950">
                  {t.points}
                </span>
              </Show>
            </button>
          )}
        </For>
      </div>

      <div class="min-h-0 flex-1 overflow-y-auto pr-1">
        <Show when={tab() === 'orders'}>
          <div class="space-y-3">
            <OrderRow icon="guard" name="Stance">
              <div class="flex gap-1.5" role="radiogroup" aria-label="Stance">
                <For each={STANCES}>
                  {(st) => (
                    <Tooltip
                      content={() => (
                        <p>
                          <span class="font-semibold text-neutral-50">{st.name}.</span> {st.note}
                        </p>
                      )}
                    >
                      {(anchor) => (
                        <button
                          type="button"
                          {...anchor}
                          role="radio"
                          aria-checked={toggles().stance === st.value}
                          aria-label={st.name}
                          class="grid size-11 place-items-center rounded-lg ring-1 transition outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-95"
                          classList={{
                            'bg-accent text-neutral-950 ring-accent': toggles().stance === st.value,
                            'bg-white/5 text-neutral-400 ring-white/10 hover:text-neutral-100':
                              toggles().stance !== st.value,
                          }}
                          onClick={() => {
                            update({ ...toggles(), stance: st.value });
                          }}
                        >
                          <Icon name={st.icon} class="size-6" />
                        </button>
                      )}
                    </Tooltip>
                  )}
                </For>
              </div>
            </OrderRow>

            <OrderRow icon="focus" name="Targets, in order: drag to reorder, click to remove">
              <div class="flex flex-wrap items-center gap-1.5">
                <ol class="flex gap-1.5 select-none" aria-label="Target priorities">
                  <For each={toggles().priorities}>
                    {(p, i) => (
                      <li
                        class="relative"
                        classList={{
                          'rounded-lg ring-2 ring-accent/60':
                            dragged() !== null && dragged() !== i(),
                        }}
                        onPointerDown={() => {
                          setDragged(i());
                        }}
                        onPointerUp={() => {
                          const from = dragged();
                          if (from !== null && from !== i()) {
                            movePriority(from, i());
                          }
                        }}
                      >
                        <Tooltip
                          content={() => (
                            <p>
                              <span class="font-semibold text-neutral-50">
                                {i() + 1}. {findPriority(p).name}.
                              </span>
                              {i() >= followed()
                                ? ` Ignored: its Discipline lets it follow only ${followed()}.`
                                : ''}
                              <span class="block text-[11px] text-neutral-500">
                                Drag to reorder, click to remove
                              </span>
                            </p>
                          )}
                        >
                          {(anchor) => (
                            <button
                              type="button"
                              {...anchor}
                              aria-label={findPriority(p).name}
                              class="grid size-11 cursor-grab place-items-center rounded-lg bg-white/5 text-neutral-100 ring-1 ring-white/15 transition outline-none hover:ring-red-400/50 focus-visible:ring-2 focus-visible:ring-accent active:scale-95"
                              classList={{
                                'opacity-35 grayscale': i() >= followed(),
                                'opacity-50': dragged() === i(),
                              }}
                              onClick={() => {
                                removePriority(i());
                              }}
                            >
                              <Icon name={findPriority(p).icon} class="size-6" />
                            </button>
                          )}
                        </Tooltip>
                        <span class="pointer-events-none absolute -top-1 -left-1 grid size-4 place-items-center rounded-full bg-neutral-800 text-[10px] font-bold text-neutral-300 ring-1 ring-white/15">
                          {i() + 1}
                        </span>
                      </li>
                    )}
                  </For>
                </ol>
                <Show when={toggles().priorities.length < maxPriorities() && unused().length > 0}>
                  <span class="mx-0.5 h-6 w-px bg-white/10" />
                  <ul class="flex flex-wrap gap-1" aria-label="More targets">
                    <For each={unused()}>
                      {(p) => (
                        <li>
                          <Tooltip content={() => <p>Add: {p.name}</p>}>
                            {(anchor) => (
                              <button
                                type="button"
                                {...anchor}
                                aria-label={`Add ${p.name}`}
                                class="grid size-8 place-items-center rounded-lg text-neutral-500 ring-1 ring-white/10 ring-dashed transition outline-none hover:bg-white/5 hover:text-neutral-100 focus-visible:ring-2 focus-visible:ring-accent active:scale-95"
                                onClick={() => {
                                  addPriority(p.value);
                                }}
                              >
                                <Icon name={p.icon} class="size-4" />
                              </button>
                            )}
                          </Tooltip>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
              </div>
            </OrderRow>

            <OrderRow
              icon="healingDraught"
              name={`Drinks a healing potion below this health. On the belt: ${belt()}.`}
            >
              <div class="flex gap-1" role="radiogroup" aria-label="Drink potions">
                <For each={DRINK_RULES}>
                  {(r) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={toggles().drinkAt === r.value}
                      class="h-8 rounded-lg px-3 text-xs font-semibold tabular-nums ring-1 transition active:scale-95"
                      classList={{
                        'bg-accent text-neutral-950 ring-accent': toggles().drinkAt === r.value,
                        'bg-white/5 text-neutral-400 ring-white/10 hover:text-neutral-100':
                          toggles().drinkAt !== r.value,
                      }}
                      onClick={() => {
                        update({ ...toggles(), drinkAt: r.value });
                      }}
                    >
                      {r.name}
                    </button>
                  )}
                </For>
              </div>
            </OrderRow>

            <OrderRow icon="chase" name="How far it chases enemies from the bearer, in tiles">
              <div class="flex items-center gap-3">
                <input
                  type="range"
                  aria-label="Chase distance"
                  class="flex-1 accent-accent"
                  min={MIN_CHASE}
                  max={MAX_CHASE}
                  value={toggles().chase}
                  onInput={(e) => {
                    update({ ...toggles(), chase: Number(e.currentTarget.value) });
                  }}
                />
                <span class="w-6 text-right text-sm font-semibold text-neutral-100 tabular-nums">
                  {getChase(props.unit, toggles().chase)}
                </span>
              </div>
            </OrderRow>
          </div>
        </Show>
        <Show when={tab() === 'stats'}>
          <StatSheet unit={props.unit} version={version()} onSpend={spent} />
        </Show>
      </div>
    </aside>
  );
}
