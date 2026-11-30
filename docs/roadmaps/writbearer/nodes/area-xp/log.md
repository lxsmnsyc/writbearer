# Log: area-xp

- Weights live in a WeakMap in `src/sim/progress.ts`. The `xp` step sets them on placed units only; made units have none.
- The area's total is the weight of the units spawned when the area is entered (same `sim.time` as the first sight) plus the waves and mobs the stage rolled, counted from `stage.waves` and `stage.mobs`. A Horde has no packs, so its first sight is a wave unit and adds nothing to the total.
- A pack's mini-boss is found from `ctx.pack.mini`; a wave's from `unit.named` at kill time, since `named` is set after the spawn.
- A wave's mini-boss escort is counted as a flat 4 in the precount, for the same reason.
- Kills never take an area past 1 - 1e-6 of a level, so the clear's top-up is always exactly one level.
- Loot level is `itemLevel(index)`, plus 1 for a boss or a mini-boss, which keeps every drop level as it was.
- A failed Escort gives no level: it pays nothing.
