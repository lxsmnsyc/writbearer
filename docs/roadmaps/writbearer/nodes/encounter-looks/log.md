# Log: encounter-looks

- Plan comes from the encounter in `generateField` (`look.layout`); no encounter keeps `planFor`, so those fields are byte-identical.
- Ruins: `src/gen/ruins.ts`, one shell per cell of a 10-tile grid (14 when open, half as many), sides 2 to 4, gap 2.6 wide in one or two sides, gap not at a corner. `Layout.gaps` records gap middles.
- Props: layout supplies tree (grove), wall (ruins, halls, cavern), pillar (halls), rubble (cavern); other look props are scattered (5 each, 3 for altar, sarcophagus, post). Over a chasm they keep 2.5 tiles from it, so no prop blocks a bridge (rim failed the reach test before this).
- Pits: 3 to 4 blocks of 2 by 2 chasm cells, laid before the reach check.
- Boss arena: cover from the look, other props scattered in the clear ground. Camp, Event, Town: edge cover from the phase's first encounter. Ambush: its encounter's.
- Labyrinth: maze untouched; non-blocking look props (rubble, candle, brazier) go in free corners of carved cells.
