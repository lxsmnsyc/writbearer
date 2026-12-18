# Party orders

The player gives the whole party orders, as a player gives units orders in DotA 2. This replaces the shouts, the mercs' own sidestep out of warnings, and morale and Discipline. Decided by the maintainer on 2026-12-18.

## Why

- Boss fights were dull. Mercs stepped out of a boss's warnings by themselves, so the player only had to move the bearer. A merc's Discipline decided whether it was hit, not the player.
- Mercs trailed behind the bearer on a leash, so the party never moved as one body. The loose follow was reverted the same day.

## Who obeys

Every order goes to the whole party: the bearer and every living merc. Nothing is selected. A merc under control, a turned monster and a ward take no orders.

## Orders

| Input | Order | What the party does |
|---|---|---|
| Right-click on the ground | Move | Walks there in formation. No merc attacks or uses a skill on an enemy until it arrives. Then the order ends. |
| Right-click on an item, a chest, an exit or a Guild post | Move | As Move, then the bearer picks the item up, opens the chest, leaves by the exit or opens the post. |
| `A`, then left-click on an enemy | Attack | Every merc goes for that enemy, with attacks and skills, until it dies. Then the order ends. The bearer stands still. |
| `A`, then left-click on the ground | Attack-move | Walks there in formation. Mercs fight what they meet on the way, by their target priorities, then walk on. The bearer stops while a merc is fighting. The order ends on arrival. |
| `H` | Hold | Every unit stays where it stands. Mercs attack and use skills on enemies within their reach, without moving. Lasts until the next order. |
| `S` | Stop | Drops the order. The party is idle. |

- After `A`, the cursor turns to a target until the left-click. `Esc` or a right-click cancels it.
- A Move or Attack-move puts a marker on the ground where it was given. Attack marks the enemy.
- The keyboard no longer walks the bearer: `A` and `S` are orders now.
- Mercs answer an order at once. No order waits for a response delay.

## Idle

With no order, the party acts as it did before orders:

- Mercs fight enemies they see within their chase distance of the bearer, by their target priorities and skill toggles.
- A merc with nothing to fight walks to its formation spot beside or behind the bearer.
- The bearer stands still.

## Formation

On a Move or Attack-move the bearer walks to the point clicked. Each merc walks to its spot round that point, by its place in the party: the first two at the bearer's sides, the next two behind them. The spots face the way the party walked.

## Warnings

A boss's warnings and a Labyrinth's traps strike whoever is inside when they fill. No merc steps out by itself. The player gets the party out with a Move.

## Toggles that stay

- Target priorities, all of them followed. No Discipline limit greys any out.
- Chase distance, and the traits that change it: Loyal (2 tiles less) and Bloodthirsty (3 tiles more).
- Skill modes: Auto, Elites and Off. Every merc honours Elites.
- The belt rules.

The Stance toggle (Guard, Advance, Hold) is removed. Hold is an order now, and an idle merc always guards.

## What is removed

- **Shouts:** Rally, Focus, Fall back and Hold, their keys `Z`, `F`, `X` and `C`, their bar and their callouts. Focus is Attack on an enemy. Hold is `H`. Fall back and Rally are a Move.
- **Sidestep:** mercs no longer step out of warnings on their own.
- **Morale:** its levels, the party bar's morale warning, and every event that moved it: a Camp's rest, an elite or boss slain, a fellow merc's fall, Dread taking hold.
- **Discipline:** a merc's value, its job's starting value, +1 per level, the squad set's bonus, the priorities limit, the shout delay and the merc sheet's line.

## What changes with them

| Thing | Before | Now |
|---|---|---|
| Greedy | Less disciplined. | Removed: it did nothing else. |
| Veteran | One more target priority, more disciplined. | Removed: every priority is followed. |
| Loyal | Chases 2 tiles less, keeps heart, more disciplined. | Chases 2 tiles less. |
| Cowardly, Bloodthirsty, Devout | Also changed Discipline. | Keep only their other effect. |
| The Creditor's reveal | A Cowardly merc with low or broken morale runs. | A Cowardly merc below half health runs. |
| Meteor (Arcanist) | Hurt the party unless the Arcanist had 60 effective Discipline. | Never hurts the party. |
| The old sergeant (Event) | Paid for +5 Discipline. | Removed from the Events. |
| Another bearer, Refugees, the Penitents' blessing (Events) | Some choices moved morale. | Those choices keep their other outcomes. Choices left with no outcome need new ones in the [Event redesign](19-omens-and-events.md). |
| Saves | Held morale and Discipline. | The values are ignored on load. Traits no longer in the game are dropped. |
