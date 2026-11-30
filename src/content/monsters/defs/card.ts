import { type ItemBase, ItemType, type Socketable } from '../../../sim/item';
import type { PairKind } from './kinds';

/** A monster's card, as src/content/cards.ts builds them: `<kind>Card`, not stackable, no sockets. */
function monsterCard(kind: PairKind, name: string, level: number, socket: Socketable): ItemBase {
  return {
    id: `${kind}Card`,
    name: `${name} Card`,
    type: ItemType.Card,
    level,
    weight: 1,
    maxSockets: 0,
    socket,
  };
}

export default monsterCard;
