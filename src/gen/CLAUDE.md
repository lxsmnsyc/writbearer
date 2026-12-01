# Generation rules

- Add new RNG draws for the layer map after the last existing draw of `generateLayerMap` (now `rollMutators`), because an earlier draw changes every saved and shared seed's map.
- `MAP_ROLLS` runs `rollLabyrinth` first, then the encounter roll, the rating's Elite and the area effects. The Labyrinth marks add roads to a Labyrinth column, and the encounter roll must read those roads to keep a path from meeting an encounter twice. The marks also come before the rating's Elite, so they are the same at every rating. This moves the draws of every roll after it, so every saved seed's encounters change; the draws of `generateLayerMap` do not move.
