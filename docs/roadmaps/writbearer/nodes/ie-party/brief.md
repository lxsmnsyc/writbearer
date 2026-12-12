---
id: ie-party
title: Bench, contracts and injuries
status: todo
priority: should
type: feature
outline: true
milestone: items-economy
size: XL
depends_on:
  - on: no-hiring
    kind: hard
    why: this node starts from a game with no mid-run hire
---

Note 2026-12-12: wages and the Bench are removed, and the 2 recruits not picked on the pick screen are gone (`pick-screen`). What may remain: contracts, betrayal, dismissal.


# Bench, contracts and injuries

## Goal

What is left of party management after the three-phase decisions: the party is the Guild House party and no merc is hired later (`no-hiring`; the Guild House shows 6 recruits, `six-recruits`), mercs have lives and are never lost for good (`merc-lives`), and there is no raising (`no-raises`). That removes the Guild recruiter, the recruiting window, the tavern, injuries from resurrection and their Temple treatment. Wages stay. Refine this node to what remains: contracts over several phases, betrayal, dismissal, and whether the 2 recruits not picked at the Guild House form a bench, swapped at Camp and Town Events. Drop any item that needs a new hire.

## Context

- Source: `docs/design/05-mercenaries.md#party-size, #wages-and-contracts, #death-and-resurrection` (the last is replaced by lives in docs 17 and 18; `docs-sync` rewrites it)
- Items: `../../COVERAGE.md`, entries with target `ie-party`.
