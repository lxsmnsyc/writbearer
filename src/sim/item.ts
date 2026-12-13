import type { BaseEvent } from '../core/event-emitter';
import type { Lifecycle } from '../core/lifecycle';
import type Sim from './sim';
import type { Modifier } from './stats';
import { workingItems } from './strip';
import type Unit from './unit';

/** Item slots per merc. All alike: any item goes in any slot. */
export const ITEM_SLOTS = 4;

/** A slot of a merc, from 0 to ITEM_SLOTS - 1. */
export type ItemSlot = number;

/** The slots in order. */
export const SLOT_INDEXES: readonly ItemSlot[] = [0, 1, 2, 3];

/** Where an item goes. Accessories fit either accessory slot. */
export const enum ItemType {
  Weapon = 0,
  Shield = 1,
  Head = 2,
  Body = 3,
  Cloak = 4,
  Boots = 5,
  Accessory = 6,
  Gold = 7,
  // Drunk from the belt or by the bearer. Stacks.
  Potion = 8,
  // A monster card or a gem, set into a socket for good.
  Card = 9,
  // A component, pair or finished item of the shop's pool (items-v2)
  Gear = 10,
}

/** The tier an item sits on. Lower tiers have more sockets. */
export const enum ItemTier {
  Component = 1,
  Pair = 2,
  Finished = 3,
}

/** Sockets an item of each tier has. */
export const SOCKETS: Record<ItemTier, number> = { 1: 3, 2: 2, 3: 1 };

/** Share of the full price an item sells for, after the visit it was bought in. */
export const SELL_SHARE = 0.5;

/** A role an item serves. For the shop's grouping only. */
export type ItemRole = 'tank' | 'support' | 'damage' | 'caster' | 'control';

/** Status ids that count as control for items. */
export const CONTROL_STATUSES: readonly string[] = [
  'stun',
  'rooted',
  'freeze',
  'chill',
  'petrify',
  'blind',
  'slowed',
];

/** A recipe: exact part ids and the fee. Nothing stands in for a part. */
export interface Recipe {
  parts: readonly string[];
  fee: number;
}

/** What a card or a gem does once set into a socket. */
export interface Socketable {
  // One line on what it does
  describe: string;
  modifiers: readonly Modifier[];
  // An effect beyond stats, such as buildup on hit, while it is worn
  setup?: (unit: Unit) => Lifecycle;
}

/** What a weapon is, which decides who can wield it and how it is drawn. */
export type WeaponKind = 'sword' | 'mace' | 'bow' | 'dagger' | 'staff';

/** The least base STR and DEX a merc needs to wield or wear an item. */
export interface Requirements {
  str?: number;
  dex?: number;
}

/** A range a base value is rolled in. */
export interface Span {
  min: number;
  max: number;
}

/** Static data for one kind of item. */
export interface ItemBase {
  id: string;
  name: string;
  type: ItemType;
  weapon?: WeaponKind;
  // The level a potion kind comes at. Not a drop level: nothing rolls gear.
  level: number;
  // The shop's pool only: the tier, the plain price (tier 1), the recipe
  // (tiers 2 and 3), the roles it serves and its fixed stats
  tier?: ItemTier;
  price?: number;
  recipe?: Recipe;
  roles?: readonly ItemRole[];
  modifiers?: readonly Modifier[];
  maxSockets: number;
  // Absent means none
  requirements?: Requirements;
  // Jobs that can use it, by job name. Absent means anyone.
  jobs?: readonly string[];
  // Spans of weapon damage and armor: an item takes the middle
  damage?: { min: Span; max: Span };
  // Magic attack, for staves and holy symbols
  matk?: Span;
  armor?: Span;
  block?: { chance: number; amount: number };
  // What a potion restores over a few seconds, as shares of max health and mana
  potion?: { health?: number; mana?: number };
  // How many fit in one pack slot or belt slot. Absent means one.
  stackMax?: number;
  // Cards and gems: what they do in a socket
  socket?: Socketable;
  // A finished item's one named ability: an active, a passive proc or an aura
  ability?: ItemAbility;
}

/** One copy of an item: its base, sockets and cards. */
export interface Item {
  uid: number;
  base: ItemBase;
  // The base's middle values
  rolls: { min?: number; max?: number; armor?: number; matk?: number };
  // What a unique or a set piece gives beyond its base
  bonuses: Modifier[];
  sockets: number;
  // Cards and gems set into the sockets, at most `sockets` of them
  cards: ItemBase[];
  // A unique's id, its rolled values, and what it does beyond stats while worn
  unique?: string;
  uniqueValues?: number[];
  effect?: (unit: Unit) => Lifecycle;
  // A squad set's piece, by its id
  piece?: string;
  // A unique's or a set piece's own name
  name?: string;
  // Gold only
  quantity: number;
  // The Guild House visit it was bought or built in, for the full refund
  visit?: number;
}

/** A unique, a set piece or neither: what an item is beyond its base. */
export function specialOf(item: Item): 'unique' | 'set' | null {
  if (item.unique !== undefined) {
    return 'unique';
  }
  return item.piece === undefined ? null : 'set';
}

/** Whether a job can use an item at all. */
export function usableBy(item: Item, job: string): boolean {
  return item.base.type !== ItemType.Gold && (!item.base.jobs || item.base.jobs.includes(job));
}

/** Whether a unit's base STR and DEX, before gear, reach what an item asks. */
export function meetsRequirements(item: Item, unit: Unit): boolean {
  const need = item.base.requirements;
  if (!need) {
    return true;
  }
  return unit.base.str >= (need.str ?? 0) && unit.base.dex >= (need.dex ?? 0);
}

/** "Requires STR 12, DEX 8", or an empty string when the item asks nothing. */
export function requirementText(item: Item): string {
  const need = item.base.requirements;
  const parts: string[] = [];
  if (need?.str) {
    parts.push(`STR ${need.str}`);
  }
  if (need?.dex) {
    parts.push(`DEX ${need.dex}`);
  }
  return parts.length > 0 ? `Requires ${parts.join(', ')}` : '';
}

/** Whether equipping the item checks requirements: weapons, shields and accessories. */
export const checksRequirements = (item: Item): boolean =>
  item.base.type === ItemType.Weapon ||
  item.base.type === ItemType.Shield ||
  item.base.type === ItemType.Accessory;

/** Whether an item is a potion, for the belt. */
export const isPotion = (item: Item): boolean => item.base.type === ItemType.Potion;

/** Whether two items stack: same base, and the base stacks at all. */
export const stacks = (a: Item, b: Item): boolean =>
  a.base === b.base && (a.base.stackMax ?? 1) > 1;

/** Whether an item is a card or a gem, for sockets. */
export const isCard = (item: Item): boolean => item.base.type === ItemType.Card;

/** Whether a card or gem can go into an item: every card fits any item with a free socket. */
export function canSocket(card: Item, into: Item): boolean {
  return card.base.socket !== undefined && into.cards.length < into.sockets;
}

/** Whether an item can go into a recipe: false once it holds a card. */
export const canBuildFrom = (item: Item): boolean => item.cards.length === 0;

/** Every stat bonus an item gives its wearer, base values and a unique's or set piece's bonuses. */
export function itemModifiers(item: Item): Modifier[] {
  const out: Modifier[] = [...(item.base.modifiers ?? [])];
  if (item.rolls.armor) {
    out.push({ stat: 'armor', add: item.rolls.armor });
  }
  if (item.base.block) {
    out.push({ stat: 'blockChance', add: item.base.block.chance });
    out.push({ stat: 'blockAmount', add: item.base.block.amount });
  }
  out.push(...item.bonuses);
  for (const card of item.cards) {
    out.push(...(card.socket?.modifiers ?? []));
  }
  return out;
}

/** When the AI fires an active. */
export type AbilityRule = 'alliesHurt' | 'foesNear' | 'targetPack';

/** What sets off a passive proc or trigger. */
export type ProcTrigger =
  | 'attackHit' // the wearer's basic attack deals damage
  | 'attacked' // a hostile hit (not a damage over time tick) damages the wearer
  | 'spellHit' // the wearer's spell deals damage
  | 'healCast' // a heal the wearer casts lands
  | 'lowHealth' // the wearer's health falls below `below`
  | 'windup' // the wearer starts a spell's windup
  | 'controlApplied'; // a control status from the wearer starts on a foe

/** The one named ability of a finished item. Counts once per merc per `id`. */
export type ItemAbility =
  // Instant, cooldown only, fired by the AI rule under the player's mode
  | {
      kind: 'active';
      id: string;
      name: string;
      describe: string;
      // Seconds; the same id shares one cooldown per merc
      cooldown: number;
      // Tiles, read by the rule and the effect
      radius: number;
      rule: AbilityRule;
      use: (unit: Unit, sim: Sim) => void;
    }
  // A proc or trigger with its own rules
  | {
      kind: 'passive';
      id: string;
      name: string;
      describe: string;
      trigger: ProcTrigger;
      // 0 to 1; 1 is always
      chance: number;
      // Internal cooldown in seconds; 0 for none
      cooldown: number;
      // attackHit only: melee basic attacks only
      melee?: boolean;
      // lowHealth only: share of max health
      below?: number;
      // The event is the one that set it off
      fire: (unit: Unit, event: BaseEvent, sim: Sim) => void;
    }
  // Modifiers held by allies within `radius` tiles, the wearer included; data only
  | {
      kind: 'aura';
      id: string;
      name: string;
      describe: string;
      radius: number;
      modifiers: readonly Modifier[];
    };

/** The abilities a unit's working items give, each id once. */
export function abilitiesOf(unit: Unit): ItemAbility[] {
  const out: ItemAbility[] = [];
  const seen = new Set<string>();
  for (const item of workingItems(unit)) {
    const ability = item.base.ability;
    if (ability && !seen.has(ability.id)) {
      seen.add(ability.id);
      out.push(ability);
    }
  }
  return out;
}
