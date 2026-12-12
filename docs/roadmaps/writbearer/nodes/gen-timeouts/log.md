# gen-timeouts log

Machine loaded by other agents; timings are noisy, not idle.

## Proof, before (tests as on batch fdc792e, each file run alone)

- encounter-looks: layout 3381 ms, scenery 3355 ms, objectives 5223 ms (timeout)
- pair-packs: holds only the pair 4301 ms, never makes small elite 6169 ms (timeout)
- wave-reach 2259 ms and labyrinth-area 1660 ms: passed alone

## Base 2ac6e1e (detached worktree, 4 files in one run, two runs)

- run 1: wave-reach 3637, labyrinth 2739, looks layout 4783, scenery 3820, objectives 6024 (fail), pair-packs 6496 and 7585 (fail)
- run 2: wave-reach 3704, labyrinth 2854, layout 5122 (fail), scenery 4407, objectives 7153 (fail), pair-packs 7022 and 9088 (fail)

Base is as slow as the batch or slower: no regression from this batch.

## After (branch, 4 files in one run)

All tests pass; longest 2.4 to 4.2 s on a loaded machine (labyrinth phase 1 3.8 s). Run twice during work, later runs all green.
