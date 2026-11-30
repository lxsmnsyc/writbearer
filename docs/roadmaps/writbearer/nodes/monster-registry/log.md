# Log: monster-registry

- `import/no-cycle` is on, so `isBuilt` is in `src/content/monsters/table.ts`, not in `defs/index.ts` (the table reads the defs, so the defs cannot read the table). `src/content/roster.ts` re-exports it.
- Group files hold arrays: `DEFS: readonly MonsterDef[]` in content, `LOOKS: readonly (readonly [PairKind, MonsterLook])[]` in render, since a look has no kind field.
- `fixedStats` spends no stat point. Armor, accuracy and evasion come in as flat modifiers, health and attack from the job and weapon. Accuracy and evasion add the level and soft defense grows with it until monster-stats.
- `THREAT` keeps its type `Record<MonsterKind, number>`: built entries plus each def's `threat`, 0 for an unbuilt kind. This edits `src/gen/stage/packs.ts`, which split-spawn also moves.
- `src/game/game/fight.ts` and `src/render/sprites.ts` (`isSprited` takes a string) needed one-line type changes.
- Rig hook: `drawUnit` and `emissives` draw a new monster as its base figure at the look's size, then call `look.draw` before the pieces are sorted. `hornPost` and `drownedBell` are drawn apart and cannot be a base.
- Tests mock the p1a group files with `vi.mock`, which stands in for a pairs node filling its file.
