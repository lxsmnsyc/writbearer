# Log: items-design

## 2026-12-12

- Read the brief, the contract stub, doc 06 "Item rework", `BASES`, `uniques.ts`, `sets.ts`, `cards.ts`, doc 05 stats and the seven job modules.
- Gold: `rollGold` gives 4 to 12 times the purse level. Monsters drop gold 20% of the time. The chest rolls at purse L + 2 (x4 for a Gold reward, x2 for a met challenge). The pile beside it rolls at 6 + area index. Item level is 2 + area index, 5 areas a phase, 3 phases. I assumed about 18 kills an area; no measured number was at hand. The run-sim-3 outcome measured about 1,185 gold at phase 1's end, close to my 1,150 to 1,440.
- Three shop visits get about 180, 1,200 and 2,500 gold. Phase 3 gold (about 4,000) has no shop after it. Put to the maintainer as question 8.
- Slots: chose the shield inside the weapon item. The Vanguard's signature shape is its shield, so one item keeps one shape and no job gets a dead offhand slot.
- Components double as Base trinkets. This answers what a "component bought plain" with 3 sockets is worn in, and makes 2 trinket slots useful.
- One recipe rule: item below + 1 component + fee. Flat fees 100/200/300 and 100 per component keep prices readable.
- 2 lines per job (14 job Uniques) plus 5 armor and 3 trinket Uniques. 7 of the 8 current Uniques keep a home; Mire Treads goes with boots.
- Cards: today's engine applies `percent` to the wearer's total, so I kept that as the base. Base stats need a new `{ base, percent }` modifier. Status thresholds scale with the target's VIT, DEX or WIL (`threshold('vit')` in `src/sim/statuses.ts`), so flat buildup cards fade; proposed a share of the threshold.
- Spell names in effects are from the job modules. Effects that name a status (Burning, Dread) were checked against today's game only loosely; job-kits should check each effect against the spell's code.

## 2026-12-13

- Revision 2 from the maintainer's answers. Q3 lines rejected: rebuilt as a recipe graph with 8 intermediates, each fed by 2 of the 8 components. Prices stay path-independent because every intermediate costs 300.
- Q6/Q7 research: iRO Card Reference (Hydra, Abysmal Knight, Raydric, Savage Babe), kRO renewal card guide (Apocalipse VIT +2, Alchemist set +7% Max HP), StrategyWiki (Pupa +700 HP), Maxroll D2 runes and damage calculation (on- vs off-weapon enhanced damage, chance stacking). Fandom and purediablo pages refused the fetch.
- Resistance kept flat: `hardDefense` in `src/sim/mechanics/damage.ts` uses the total on a fixed scale, and most wearers have 0.
- Start gold before phase 1 has no seed variance, so the gauge measures phase 1 survival and gold at visit 2 instead.
- Revision 3 from the second round of answers. Grepped `Category` (`src/sim/stats.ts`: Race, TargetElement, AttackElement, AttackRange, Rank, Kind; Kind is reduce only in `damage.ts`), `HealPriority.Amplify`, `unit.ward`, `Skill.mends` and the status ids. No shared summon code exists, so Summon is not a role.
- Pool sized at 20 finished items: 5 roles x 2 slot kinds x 2. All finished items cost 600 so the budget (about 825 + S/4 a merc) buys an Advanced weapon and one finished item each.
- Revision 4 from the fourth round. Attack speed: `Kit.interval` per job, fixed; `startAttack` sets `unit.cooldown = kit.interval`; AGI only feeds evasion. Defined `Derived.attackSpeed` as a divisor of the interval. No health regen exists; mana regen ticks in `Sim.tick`, so hp regen goes beside it.
- Cooldowns are set in `setupSkillMechanics` from `skill.cooldown` with no hook; mana cost goes through `CheckSkillCost`. Crit is `CRITICAL_MULTIPLIER` 1.4 in `damage.ts`. Ward absorbs magical damage only.
- No merc casts by hand: the player sets `SkillMode` per spell. Potions fire in `think` before the busy check, so item abilities follow that path.
- Sellsword spells never read block, so its buckler can go.
- Revision 5. Evasion is a rating (`80 + accuracy - evasion` in `src/sim/mechanics/hit.ts`), not a dodge chance, so DotA's multiplicative evasion does not fit; kept additive and asked (Q3). Resistance goes through `hardDefense`, which already falls off. Proc triggers mapped to existing events: `UnitDamage` Post, `UnitHeal` Post, `UnitSkillWindup`, status start.
