# E2E rules

- Run e2e from a worktree outside `.git/` (for example `.claude/worktrees/`), because Vite refuses to serve files under `.git/`.
- A spec that leaves the Guild House picks a party with a recruit whose job is in `FIGHTERS` (`kinds(page, 'FIGHTERS')` in `support/guild.ts`), because the pick screen needs a fighter and the jobs drawn change with the seed. `hire(page, recruit)` picks that recruit plus others to 4 and confirms.
- Specs cannot import `src/` modules that pull `~icons`; read game data through the page.
- Wait for a list to render before reading its `count()`; read it through a locator assertion such as `toHaveCount`.
