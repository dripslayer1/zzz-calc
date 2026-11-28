# ZZZ Build Comparer

A damage calculator for Zenless Zone Zero. Enter the stat screens of a few builds, pick the
team, and it ranks the builds after counting every team buff, W-Engine passive and 4-piece disc
set effect over a rotation.

```
npm install
npm run dev     # open the page
npm test        # engine tests
npm run build
```

## What is in it (v0.1)

- **Main DPS:** Yidhari (full skill multipliers).
- **Teammates:** Lucia, Lycaon (all team buffs).
- **W-Engines:** Kraken's Cradle, Grill O'Wisp, Cauldron of Clarity, Puzzle Sphere,
  Radiowave Journey, Dreamlit Hearth.
- **Disc sets:** 4-piece effects that change damage (Yunkui Tales, Woodpecker Electro,
  Moonlight Lullaby, King of the Summit, Swing Jazz, ...).

Kit numbers come from Prydwen (read 2026-11-28). Each data file names its source.

## How the maths works

- **In-combat HP / ATK:** stat-screen value × (1 + combat %) + flat. Sheer Force is the stat-screen
  value plus the change in HP / ATK (Yidhari: 0.1 per HP, 0.3 per ATK) plus flat Sheer Force buffs.
- **Damage per hit:** multiplier × Sheer Force (or ATK) × (1 + DMG%) × (1 + Sheer DMG%) ×
  (1 + min(CRIT Rate, 100%) × CRIT DMG) × RES × DEF (non-Rupture only) × vulnerability × stun.
- **Uptimes:** a buff at 90% uptime counts as 90% of its value (an average, not a simulation).
- **What-if checks:** the ranking is re-run with each buff fully on / off, each rotation line
  doubled / removed, and everything in / out of stun, to show whether the winner depends on guesses.

## Adding an agent

1. Add `src/data/agents/<name>.ts` with stats, skills (multipliers: base + growth per level),
   a `kit()` function returning its buffs, and a default rotation for main DPS agents.
2. Register it in `src/data/index.ts`.
3. Shared situations (inside Ether Veil, HP ≤ 50%, ...) live in `src/data/conditions.ts` so one
   slider controls every buff that depends on them.

## Plan

1. Build comparer for one team (done).
2. All agents, W-Engines and disc sets.
3. Disc inventory + screenshot scanner (OCR in the browser).
4. Optimizer: search your discs for the best build.
