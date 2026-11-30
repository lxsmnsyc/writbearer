# Outcome: tier-lines

## Built

- `docs/design/16-builds.md`, section Legendaries. Each job's legendaries table is followed by a `#### Lines` table with columns Spell, Common lines and Elite lines. 7 tables, 28 spells.
- The rules for lines sit at the top of the Legendaries section, under "Rules every common and elite line follows".
- Each line reads `Name: +amount number (marker)`. Markers:
  - (damage): grows a no-damage spell's damage legendary. Offer it only once the spell holds that legendary.
  - (Legendary name), such as (Oathbound): grows a number only that legendary has. Offer it only once the spell holds that legendary.
  - No marker: grows a base number of the spell, offered at any time.

## Sizing rule

- One common adds a share of the number's rank-1 value. The share is 10% for the Vanguard, Warden, Sellsword and Cleric, and 8% for the Ranger, Duelist and Arcanist. An elite adds twice a common.
- Damage, slow and threshold lines add percent points. +15% damage turns 150% into 165%.
- Cooldown and mana lines take their share off what is left. Two -10% cooldown lines give 81%, so stacking never reaches 0.
- Rank-1 values come from the code. Heal is 60 health (40 + 20r). Crush costs 10 mana with a 6 s cooldown. Charged Arrow has a 3.5 s cooldown.
- A spell cast by a link legendary uses its own lines, not the lines of the spell that links to it.

## Numbers not in the code yet

Every number marked with a legendary's name or (damage) belongs to a legendary, so it exists only once that legendary is built. These base numbers are missing too:

- Shield Wall: the half of non-physical damage stopped is a literal `0.5` in `SHIELD_WALL` (`src/sim/statuses.ts`). Warded Face and Sealed Face need it as a number they can raise, capped at 100%.
- Frost Shard has no Chill buildup. Cold Splinters (Shatter) adds Chill to Shatter's 6 shards, so Shatter needs a base amount. First guess: Frost Nova's 33.
- Flurry has no bleed. Hemorrhage reads bleed, and its only line is Flurry's damage per hit. The Duelist node picks the bleed amount.
- Turncoat's gold price, Martyr's 50% and Resurrection's rise health are legendary numbers that no code has.
- Thunderstorm's 0.5 s strike interval: Lightning Rod strikes once a second today (`rodRatio` is a damage a second).
- Spare Jaws adds whole snares to Minefield's 6.

## Deviations

- Added the legendary-name marker beside (damage). Without it, legendaries with fixed numbers (Oathbound's 6 tiles, Hound's 70%, Regicide's 10%) have no line. ut-rules or the offer code must gate those lines the same way as (damage) lines.
- No Lines table covers the innates. The brief asks only for the 28 spells.

## Stubs left

- None. Docs only.

## Gotchas

- Lines stack with no cap. Thresholds (Execute's 20%, Exorcism's 30%) and shares (Shield Wall, Host Ward) can pass 100% after many picks. Shield Wall says "to 100% at most". The job nodes should clamp the others too.
- `check_prose.py` still reports 18 errors in doc 16, all in older text that uses game terms the checker flags. The new text has none.

## Proposed learnings

- A line grows only a number that exists in code or in a legendary | a new number is a hidden effect | src/content/jobs/ | yes, check each line's key against the spell's numbers

## Verification

- `grep -c '^#### Lines' docs/design/16-builds.md` prints 7.
- `check_prose.py docs/design/16-builds.md`: no errors in the new text, 18 in older text.

## Size

- Estimated M, actual M.
- Risk estimated low, measured low.
