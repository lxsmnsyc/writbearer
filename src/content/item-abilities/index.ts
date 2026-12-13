import type { ItemAbility } from '../../sim/item';
import { SNARE, STAND_FAST_ABILITY, TOLL } from './actives';
import { LANTERN_LIGHT, WAR_CADENCE, WELLSPRING } from './auras';
import { ARC, BASH, BRIAR_RETURN, CLEAVE, ECHO, HEX_MARK, LAST_OATH, MAIM, REWIND } from './procs';

/**
 * The 15 item abilities by id. job-kits sets `base.ability` of a finished
 * item to one of these.
 */
export const ITEM_ABILITIES: Record<string, ItemAbility> = {
  [ECHO.id]: ECHO,
  [LANTERN_LIGHT.id]: LANTERN_LIGHT,
  [TOLL.id]: TOLL,
  [CLEAVE.id]: CLEAVE,
  [BASH.id]: BASH,
  [WAR_CADENCE.id]: WAR_CADENCE,
  [BRIAR_RETURN.id]: BRIAR_RETURN,
  [LAST_OATH.id]: LAST_OATH,
  [STAND_FAST_ABILITY.id]: STAND_FAST_ABILITY,
  [ARC.id]: ARC,
  [REWIND.id]: REWIND,
  [WELLSPRING.id]: WELLSPRING,
  [MAIM.id]: MAIM,
  [HEX_MARK.id]: HEX_MARK,
  [SNARE.id]: SNARE,
};

export { ARC, BASH, BRIAR_RETURN, CLEAVE, ECHO, HEX_MARK, LAST_OATH, MAIM, REWIND };
export { LANTERN_LIGHT, SNARE, STAND_FAST_ABILITY, TOLL, WAR_CADENCE, WELLSPRING };
