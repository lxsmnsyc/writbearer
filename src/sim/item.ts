import type { Lifecycle } from '../core/lifecycle';
import type { Modifier, Weapon } from './stats';
import type Unit from './unit';

export const enum EquipSlot {
  Weapon = 0,
  Offhand = 1,
  Head = 2,
  Body = 3,
  Cloak = 4,
  Boots = 5,
  Accessory1 = 6,
  Accessory2 = 7,
}

export const EQUIP_SLOTS: readonly EquipSlot[] = [
  EquipSlot.Weapon,
  EquipSlot.Offhand,
  EquipSlot.Head,
  EquipSlot.Body,
  EquipSlot.Cloak,
  EquipSlot.Boots,
  EquipSlot.Accessory1,
  EquipSlot.Accessory2,
];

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
}

/** What a card or a gem does once set into a socket. */
export interface Socketable {
  // The kinds of item it fits. Gems fit any.
  fits: readonly ItemType[] | 'any';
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
}

/** The slot an item goes into, given the accessory slot to use. */
export function slotFor(item: Item, second = false): EquipSlot | null {
  switch (item.base.type) {
    case ItemType.Weapon:
      return EquipSlot.Weapon;
    case ItemType.Shield:
      return EquipSlot.Offhand;
    case ItemType.Head:
      return EquipSlot.Head;
    case ItemType.Body:
      return EquipSlot.Body;
    case ItemType.Cloak:
      return EquipSlot.Cloak;
    case ItemType.Boots:
      return EquipSlot.Boots;
    case ItemType.Accessory:
      return second ? EquipSlot.Accessory2 : EquipSlot.Accessory1;
    default:
      return null;
  }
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

/** The weapon damage a weapon gives, or null for anything else. */
export function weaponOf(item: Item): Weapon | null {
  if (item.base.type !== ItemType.Weapon || item.rolls.min === undefined) {
    return null;
  }
  return {
    min: item.rolls.min,
    max: item.rolls.max ?? item.rolls.min,
    matk: item.rolls.matk ?? 0,
  };
}

/** Whether an item is a card or a gem, for sockets. */
export const isCard = (item: Item): boolean => item.base.type === ItemType.Card;

/** Whether a card or gem fits an item, and the item has a free socket. */
export function canSocket(card: Item, into: Item): boolean {
  const fits = card.base.socket?.fits;
  return (
    fits !== undefined &&
    into.cards.length < into.sockets &&
    (fits === 'any' || fits.includes(into.base.type))
  );
}

/** Every stat bonus an item gives its wearer, base values and a unique's or set piece's bonuses. */
export function itemModifiers(item: Item): Modifier[] {
  const out: Modifier[] = [];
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
