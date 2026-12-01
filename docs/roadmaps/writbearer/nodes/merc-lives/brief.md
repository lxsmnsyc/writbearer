---
id: merc-lives
title: "Merc lives: stand up, no permanent death"
status: done
priority: must
type: feature
story:
early: false
outline: false
milestone: gauntlets-stages
target:
ship: auto
land: auto
size: L
risk: high
spike: false
verify: pnpm vitest run test/game/merc-lives.test.ts test/sim/lives.test.ts
exclusive: []
fulfilled_by:
gate: false
added: 2026-12-01
spent: 300000
owns:
  - src/game/lives.ts
  - test/game/merc-lives.test.ts
  - test/sim/lives.test.ts
  - docs/roadmaps/writbearer/nodes/merc-lives/
shared:
  - src/sim/unit.ts
  - src/sim/mechanics/death.ts
  - src/sim/mechanics/heal.ts
  - src/game/game/listeners.ts
  - src/game/game/fight.ts
  - src/game/save.ts
  - src/game/bonus.ts
  - src/render/draw/hud.ts
reserves: []
provides: []
depends_on:
  - on: road-rewards
    kind: hard
    why: it adds the lives field on a merc and the Lives chest that fills it
  - on: rating-rules
    kind: contract
    via: rating
  - on: no-raises
    kind: hard
    why: both edit src/sim/mechanics/death.ts and heal.ts; the raise path goes first
  - on: no-hiring
    kind: hard
    why: lives are set once at the Guild House party; src/game/game/recruits.ts has no join logic after that node
---

# Merc lives: stand up, no permanent death

## Goal

Give every merc lives. A merc that falls with a life spends it and stands up after 10 seconds, fully healed, with its mana kept. A merc with none stays down until the area is cleared, then stands up fully healed. No merc is lost for good. The bearer has no lives. Start lives follow the rating: 4, 3, 3, 2, 2, 1, 1, 1, 0 for ratings 0 to 8.

## Context

- Source: doc 17 "Merc lives"; doc 18 "Lives"; `reviews/three-phases-impact.md`, rows for `state.ts`, `listeners.ts`, the sim death and heal code, and `bonus.ts`.
- `src/game/game/state.ts`, `src/game/game/listeners.ts`: today a fallen merc stays dead (`m.alive`) and `g.souls++` runs once per party death. Read the field `lives` from `road-rewards` and set the start lives from `rulesFor(rating).lives` (`rating-rules` adds it).
- `src/sim/unit.ts`, `src/sim/mechanics/death.ts`, `src/sim/mechanics/heal.ts`: add the stand-up. Keep the one `revive` path. `no-raises` removed the raise code.
- Every fall adds 1 soul, with a life or without (`src/game/game/listeners.ts:112`). `creditor-retune` reads `g.souls`.
- An area never fails by lost mercs. It ends when its objective is done or the bearer dies. Check any code that ends an area when the party is down.
- The Camp heals every merc and the bearer. It gives no lives. No Camp or Town finds a merc down, since the area before it stood every merc up. In the tomb a merc with no life stays down for the rest of the fight (`creditor-retune`).
- `src/game/bonus.ts`: `noLosses` counts mercs that went down.
- Saves: a save with no `lives` field gives each merc the rating's start lives. A merc saved as dead loads standing.
- Show a merc's lives on its HUD (`src/render/draw/hud.ts`) and on the party panel.

## Steps

- [ ] The `lives` field set at the run's start. Save and load.
- [ ] The stand-up after 10 seconds, with full health and kept mana.
- [ ] The stand-up on area clear for a merc with none.
- [ ] A soul for every fall.
- [ ] The HUD display. The `noLosses` meaning.
- [ ] Add a changeset (`minor`).

## Acceptance

- [ ] At ratings 0 to 8 a new party's mercs hold 4, 3, 3, 2, 2, 1, 1, 1 and 0 lives (`test/game/merc-lives.test.ts`).
- [ ] A merc with a life that falls is down for 10 seconds, then stands at full health with its mana unchanged, and has one life fewer (`test/sim/lives.test.ts`).
- [ ] A merc with no life stays down until the area is cleared, then stands at full health (test).
- [ ] Every fall adds exactly 1 soul (test).
- [ ] The bearer's death still ends the run (test).
- [ ] A save from before this change loads with every merc standing (test).
- [ ] `pnpm vitest run test/game/merc-lives.test.ts test/sim/lives.test.ts`
- [ ] Fast check passes: `pnpm typecheck && pnpm lint && pnpm test`

## Sizing

Changes the core death rule, saves and the HUD. Blast radius high. L, risk high.

## Notes for the worker

- Numbers here are first guesses. The fit nodes tune them. Do not ask the maintainer to approve a number.
- Stand-up time is 10 seconds as a first guess. Put it in one constant.
- The Choir item set lost its 3-piece bonus (it raised the first fallen merc) in no-raises. Give it a lives bonus in its place: a merc wearing the set that spends a life stands up sooner than 10 seconds. The number is a first guess.
