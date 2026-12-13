---
id: card-percent
title: Cards scale by percent
status: done
priority: must
type: feature
milestone: hub-items
size: M
risk: medium
verify: pnpm typecheck && pnpm vitest run test/sim/card-percent.test.ts test/sim/cards.test.ts
owns:
  - src/content/cards.ts
  - test/sim/card-percent.test.ts
  - docs/roadmaps/writbearer/nodes/card-percent/
shared:
  - src/sim/item.ts
  - test/sim/cards.test.ts
reserves: []
provides: []
depends_on:
  - on: items-design
    kind: contract
    via: items-v2
  - on: item-slots
    kind: hard
    why: card fits are slot and item kinds that item-slots removes, and both edit src/sim/item.ts (canSocket, Socketable) and the card tests
  - on: hidden-stats
    kind: hard
    why: Crawler and Hollowed Saint become buildupOnHit modifiers and the Hollowed card a buildupTaken modifier, which hidden-stats adds and runs
added: 2026-12-12
spent: 240000
---

# Cards scale by percent

## Goal

Card fits go: every card fits any item with a free socket, and the job weapon has no sockets. Each card bonus follows the rule for its kind in `contracts/items-v2.md` "Cards": base stats and resistance stay flat, health, mana, attack, armor, accuracy and evasion are a percent of the wearer's total, chances stay points, and the buildup cards are modifiers (`buildupOnHit`, `buildupTaken`) instead of listeners, so a card is worth its socket for the whole run.

## Context

- Source: `contracts/items-v2.md` "Cards" (both tables, and the "Today and Reworked" card table). A `{ stat, percent }` modifier is a percent of the wearer's total after flat adds (`deriveStats`, `src/sim/stats.ts`).
- Today: `Socketable.fits` and `canSocket` in `src/sim/item.ts` (L44-48, L204-212) match a card to an item type; the `WEAPON`, `SHIELD`, `HEAD`, `BODY`, `ACCESSORY` constants and `buildupOnHit`, `steadyNerve` listeners are in `src/content/cards.ts`; `gem` already uses `fits: 'any'`.
- Reworked values (contract table): Revenant Knight +10% armor; Hollow Archer +10% accuracy; Tithe-Taker, Skulker, Horn-Bearer +10%, +8%, +15% evasion; Gatekeeper +40% armor and -15% evasion; Crawler adds 15% of the target's Poison threshold (`buildupOnHit`, share 0.15); Hollowed Saint adds 25% of its Dread threshold (share 0.25); Hollowed keeps its half-rate Dread factor, now `buildupTaken` factor 0.5. Unchanged: Mite, Horn Post, Confessor, Drowned Bell, Penitent Slinger, gems, and the cards already in percent.
- Open point: Hollow Shieldbearer is `+8% block chance` on a shield. Block stays on the Vanguard weapon only and no shield item remains. Keep it as a chance in points (a block chance reads on the Vanguard only) and say so in the outcome, so the orchestrator can decide.
- New cards from monster defs (`src/content/monsters/defs.ts`, `DEF_CARDS`) are not edited here; if one of them carries a flat value of a percent kind, list it in the outcome.

## Acceptance

- [ ] `Socketable.fits`, the kind constants and the type check in `canSocket` are gone; `canSocket(card, item)` is true for every card and every item with a free socket, false for a full item or a weapon (test over `CARDS` and one item of each tier).
- [ ] Each reworked card gives its percent: a wearer with 40 armor and a Revenant Knight card has 44 armor; a wearer with 100 evasion and Tithe-Taker has 110 (test over the table).
- [ ] Crawler adds 15% of the target's Poison threshold per basic attack hit, and Hollowed Saint 25% of Dread, with no listener left in `cards.ts` (test; the setup functions are removed).
- [ ] Hollowed still halves incoming Dread buildup, now as a modifier, and an immunity still wins (test).
- [ ] A card in a socket of a tier-1, tier-2 and tier-3 item changes the wearer's stats the same way (test).
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Data-heavy edit of one content file plus a small change in `item.ts`; about 4 files, 300 lines (low to medium). Two hard dependencies (medium); `item.ts` is shared (medium). Coverage is good, since `cards.test.ts` and `item-bonuses.test.ts` exist. M.

## Notes for the worker

- `item.ts` and `cards.test.ts` are shared with item-slots: it lands first, so rebase onto it and change only the card parts (`Socketable`, `canSocket`) and the card test expectations.
- Do not touch `src/content/items.ts`; it belongs to recipes-shop and job-kits.
- Keep every card id and name. Saves hold card ids.
- Changeset: patch (changed numbers) plus minor if the fits removal is user-visible; use minor.
