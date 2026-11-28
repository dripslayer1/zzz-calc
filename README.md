# ZZZ Build Comparer

A damage calculator for Zenless Zone Zero. Enter the stat screens of a few builds, pick the
team, and it ranks the builds after counting every team buff, W-Engine passive and 4-piece disc
set effect over a rotation.

```
npm install
npm run dev     # open the page (http://localhost:5180 with the launch config)
npm test        # engine tests
npm run build
```

## What is in it (v0.2)

- **All 62 released agents** (stats + full skill multipliers, generated from Prydwen).
  Every agent's buffs that change direct damage are coded in `src/data/kits/`:
  core passive, Additional Ability (with its squad condition), Mindscapes and skill buffs.
- **105 W-Engines**; about 60 passives that change damage are coded (`src/data/wengine-buffs.ts`,
  `src/data/wengines.ts`). The rest only change Daze, Energy, Anomaly buildup or defence and are
  marked "passive not counted".
- **Disc sets:** every 4-piece effect that changes damage.
- Any agent can be the main DPS. Each gets an automatic starting rotation (its strongest basic,
  EX, Dodge Counter, Chain and Ultimate hits); Yidhari's is hand-made.

**Not modelled yet:** Anomaly / Disorder / Abloom damage, Sharp / Laceration (Armorer), Honed Edge
(Ye Shunguang), Daze. For those agents only direct hits are counted, and the page says so.

Kit numbers come from Prydwen (read 2026-11-28).

## How the maths works

- **In-combat HP / ATK:** stat-screen value × (1 + combat %) + flat. Sheer Force is the stat-screen
  value plus the change in HP / ATK (0.1 per HP, 0.3 per ATK for Rupture agents) plus flat Sheer
  Force buffs.
- **Damage per hit:** multiplier × Sheer Force (or ATK) × (1 + DMG%) × (1 + Sheer DMG%) ×
  (1 + min(CRIT Rate, 100%) × CRIT DMG) × RES × DEF (non-Rupture only) × vulnerability × stun.
- **W-Engine passives** (even unconditional ones like "CRIT Rate +20%") are counted as buffs,
  because the stat screen does not include them. 2-piece disc bonuses are on the stat screen.
- **Uptimes:** a buff at 90% uptime counts as 90% of its value (an average, not a simulation).
- **What-if checks:** the ranking is re-run with each buff fully on / off, each rotation line
  doubled / removed, and everything in / out of stun, to show whether the winner depends on guesses.

## Updating after a patch

1. `npm run dev`
2. Open https://www.prydwen.gg/zenless/characters and paste `scripts/prydwen-extract.js` into the
   browser console. Repeat on the characters page until it logs "all done" (it saves batches
   to `raw-data/` through `http://localhost:5180/import.html`).
3. `npm run gen` — rebuilds `src/data/generated/` and writes readable kit texts to
   `raw-data/digest/`.
4. For a new agent, add its buffs to a file in `src/data/kits/` (see `spec.ts` for the format);
   new W-Engines go in `src/data/wengine-buffs.ts`. `npm test` runs every agent and W-Engine.

## Plan

1. Build comparer for one team (done).
2. All agents, W-Engines and disc sets (done; Anomaly / Armorer damage still to come).
3. Disc inventory + screenshot scanner (OCR in the browser).
4. Optimizer: search your discs for the best build.
