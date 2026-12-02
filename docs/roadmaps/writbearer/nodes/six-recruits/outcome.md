# Outcome: six-recruits

## Done

- `STARTING_OFFERS` and `GUILD_RECRUITS` are 6. `rollStartingJobs` is unchanged: one job per slot, then others, no job twice, one fighter at least.
- `src/gen/stage/havens.ts`: the six stand in two staggered rows of three, 6 and 10 tiles down the screen from the bearer's start, so the first frame shows all six figures and labels. They stay south of the lane to the east road. Banners and torches moved out to 8.2 and 7.8 from the middle.
- `src/ui/offer.tsx`: title text says six recruits.
- `test/sim/recruits.test.ts`: 1000-seed sweep for 6 distinct jobs, one per slot, a fighter, six names; six recruits at the Guild House; recruits clear of each other and of banners and torches.
- `e2e/recruit.spec.ts`: six cards, four may be hired, two stay.
- Snapshot `test/gen/__snapshots__/stage-snapshot.test.ts.snap` updated (the Guild House spots and props moved).
- `.changeset/six-recruits.md` (patch).

## First-seed results (new `recruits` draw, level 5)

- ASHEN: Hale/vanguard, Mott/cleric, Garrick/sellsword, Agnes/arcanist, Fenn/duelist, Sabine/warden.
- WRIT: Oriel/sellsword, Fenn/ranger, Brisk/vanguard, Hale/cleric, Corvin/warden, Garrick/duelist.

## Screen check

Review found the first layout showed one recruit at the start. After the change, screenshots of ASHEN and WRIT at 1400x900 and 1280x720 (`after-*.png` in the review scratchpad) each show six figures with six labels, none overlapping, the bearer clear at the top of the group. Test: all six spots lie within the start view (frame 384x216 centered on the bearer, 16 and 8 pixels per tile).

## Files outside the brief's owned and shared paths

- `src/gen/stage/havens.ts`: the recruit spots live there.
- `e2e/seed.spec.ts`: it waited for 5 recruits.
- `test/gen/__snapshots__/stage-snapshot.test.ts.snap`.

## Checks

- `pnpm typecheck`, `rtk proxy pnpm lint`: pass.
- `pnpm vitest run test/sim/recruits.test.ts`: pass.
- `pnpm vitest run --testTimeout 120000 test/sim test/gen`: 1013 passed.
- `pnpm test:e2e e2e/recruit.spec.ts e2e/seed.spec.ts --workers 1` (port 5187): pass. The road-out case now walks north first, then east, because recruits and the Town sit in the old route.
- Earlier `pnpm test:e2e --workers 2`: 22 passed, `e2e/map.spec.ts` failed once and passed alone on rerun (flaky, as no-hiring also saw).
