# Log: strip-crafting
- Removed Town Event kind, generateTown, smith, bench, recipes, materials, salvage, pouch.
- Kept Guild stall names (`stage.town`, `townOpen`, `onTown`, `closeTown`, `src/ui/town.tsx`, `src/game/town.ts`) for the market, to limit churn for ws-stall.
- Full pnpm test: only the known gen timeouts failed under load; flow, large-monsters, concealment pass alone.
