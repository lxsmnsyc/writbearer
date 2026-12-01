# Outcome: doc16-sync

Doc 16 now reads the game's values. Doc 09's "Where the game differs from doc 16" list is replaced by one line that points to doc 16.

## Changed in doc 16

- Heal: 40 + 20r (code: `healAmount` in `src/content/cleric.ts`).
- Crush 10 mana, 6 s. Charged Arrow 3.5 s.
- Storm chain at 1.5 times the arrow's ratio (`CHAIN_SHARE`), in the Charged Arrow and Arc Volley rows.
- Interpose: 3 tiles, 80%, chase 4 tiles.
- Living Shield, Retaliate, Thunderhead, Untouchable, Thousand Cuts (20 blows, +60%) and Overchannel read as the brief says.
- Shards: 28 a merc from level 1 to level 29, 112 a party. 28 shards max 3 spells (27) and leave 1. Points in the option A record are 28 and 112 too.
- Resurrection, Martyr and Strong Rise: slots marked open, replaced by `cleric-legendaries`.
- Recruits rows: no mid-run hiring, no endless recruits. Mastery row: an Elite area does not double its chest.

## Not settled

- The old upgrade rows (Living Shield, Retaliate, Thunderhead, Untouchable, Thousand Cuts, Overchannel) do not exist in `src/content/jobs/*`. The game uses the redrawn legendaries. I wrote the brief's readings into the old rows as asked, so I could not check them against code.
- The brief's "Mastery chest: 3 cards, +1 shard on a met bonus challenge" conflicts with GOAL.md (Mastery reward dropped). Doc 16 keeps "dropped". `mastery` still exists as a gold-only reward in `src/game/game/rewards.ts`.
- Doc 16 line 316 (option A example, "level 25, 24 points") and line 198 (Diablo 2 level list) are record text and still say 24.
- `START_LEVEL` is still 5 in `src/game/stage.ts`.
