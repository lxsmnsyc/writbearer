# Log: upgrade-rarities

- Read brief, contract change request, covenant-rename outcome.
- Chose to keep job upgrade files untouched (other nodes read them): lines keep their `common`/`elite` tags as data. Offers draw from common lines only; elite lines are the x2 twin and are no longer offered.
- Fractional counts via `id*part` entries in `unit.upgrades`, so saves and `countOf` need no new shape.
- run-sim seed S2 no longer reaches the Creditor under the new draws; the three-phase test uses S6.
