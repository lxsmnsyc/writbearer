# Outcome: docs-sync

## Done

Design docs 01 to 08, 10 to 15 and the README read as the three phases of docs 17 and 18. Docs 09, 16, 17 and 18 are untouched. The prose checker finds no error in lines written here, except false positives on proper words (Magic quality, the Gatekeeper, the journey). `grep -rniE "endless|affix|ambush|resurrect|tavern"` on the owned docs finds only lines that say the thing is gone, and item affixes. All links between design docs resolve (one broken anchor in doc 08 fixed).

Files changed:

- `docs/design/01-overview.md`: phases 1 to 3, Town without tavern or Temple, 2 levels per area, compendium lines.
- `docs/design/02-tech-stack.md`: save text (lives), milestone list (six recruits, three phases, no endless).
- `docs/design/03-combat-engine.md`: `UnitRevived`, a fall instead of a corpse, ranged units need a clear line.
- `docs/design/04-elements.md`: corpses and Shatter without resurrection.
- `docs/design/05-mercenaries.md`: six recruits, no recruiting window, no hiring, wages by phase, "Death and resurrection" replaced by "Lives and falling", no Temple or injuries from raising.
- `docs/design/06-items-inventory.md`: Town services without the Temple, road rewards, set bonuses that raised a merc, loot budget for 3 phases.
- `docs/design/07-citizen-npcs-enemies.md`: no resurrection item, no wandering merc, Priest and Deserter rows.
- `docs/design/08-open-questions.md`: settled questions added, phases per run fixed.
- `docs/design/10-lore.md`: three phases, souls (every fall, the curve), no servants raised, the tomb after the Camp.
- `docs/design/11-stages.md`: node kinds, phase map, Events, Labyrinth as an area, encounters, boss fields, ground plans, shortcuts section cut.
- `docs/design/12-new-jobs.md`: six recruits, Medium flagged.
- `docs/design/13-bestiary.md`: elite affixes section cut for area effects, mini-bosses with skills, boss pools of 5.
- `docs/design/14-gauntlets.md`: Gold, Items and Lives rewards, Ambush cut, Labyrinth as an area, kinds by phase.
- `docs/design/15-director.md`: Ambush cut, losses and strength signal without levels.
- `docs/design/README.md`: files 17 and 18 listed, decisions table updated.

## Left as open questions (each marked "Open question" in its doc)

- Bench: 4 hired of 6 recruits, no way to fill the 2 bench slots (doc 05).
- Desertion and Broken morale with no hiring (docs 01, 05 wording stays as is).
- Torn bodies and injuries, both tied to resurrection (doc 05).
- The Priest NPC and curse removal, since the Temple is gone (docs 06, 07).
- Item level without monster levels (doc 06).
- Pale Choir 3-piece set bonus removed with no replacement (doc 06; `merc-lives` may add one).
- Jobs beyond the first seven: where they are offered (docs 05, 12).
- The Medium: Kaizel and Last Rites assumed raised mercs (doc 12).
- The Silence objective is built but in no encounter's list (doc 14).
- Restless dead on a fallen merc's body (doc 14).
- Whether Creditor soul thresholds still add skills (doc 10).
- The skills of the nine mini-bosses not yet built (doc 13).
- Lore road reward (doc 14).

## Notes

- Doc 10 and doc 05 describe lives as doc 17 does. `merc-lives` was not landed when this was written, so the code still adds 6% a soul; doc 10 says so under "In the game so far".
- The code keeps `src/gen/layers.ts` and the word "layer" in names. Doc 11 says so once.
- Stat and balance numbers from the four-phase plan (doc 11 balance checks, doc 10 Creditor balance) were cut, not replaced. The fit nodes measure them.
