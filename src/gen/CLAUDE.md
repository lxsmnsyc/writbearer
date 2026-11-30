# Generation rules

- Add new RNG draws for the layer map after the last existing draw of `generateLayerMap` (now `rollMutators`), because an earlier draw changes every saved and shared seed's map.
