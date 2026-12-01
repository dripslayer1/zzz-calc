# ZZZ Build Comparer

**Live:** https://dripslayer1.github.io/zzz-calc/ — updates by itself on every push to `main`
(`.github/workflows/pages.yml` builds and publishes it to GitHub Pages).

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

## Disc Inventory (scanner)

The **Disc Inventory** tab reads Drive Disc screenshots with OCR (tesseract.js) entirely in the
browser — the engine files are served from `public/ocr/` (copied by `npm run ocr`, which runs
before `dev` / `build`), so no image or data leaves the computer.

1. **Screen recording (fastest):** open the Drive Disc inventory, record with Win + Alt + R while
   clicking through your discs (up to ~5 per second was read reliably in tests; scrolling speed
   does not matter), then drop the video on the page. Frames are stepped through 15 per second;
   the disc panel is only read when it changed and then held still, repeats are dropped, and discs
   you already saved are skipped. Compare the "found" count with the in-game disc count.
   **Screenshots:** Win + Shift + S, then **Ctrl + V** on the page (or drop many at once).
2. On a full 16:9 screen the disc panel position is found automatically (measured on a real
   2560×1440 recording). For other layouts, drag a box around the panel once; it is reused.
3. Each result is shown next to the cleaned image it was read from, with warnings for anything
   guessed. Fix fields if needed, then save. Discs are kept in this browser; Export / Import JSON
   moves them between browsers.

## Optimizer

The **Optimizer** tab picks the 6 discs from your inventory that give the most rotation damage for
the team, W-Engine, rotation and buff uptimes set on the Build Comparer tab.

- Stat screen = agent base stats (level 60) + W-Engine base ATK and bonus stat + disc stats +
  2-piece bonuses (`src/optimizer/stats.ts`, `sets.ts`). The active 4-piece set's buffs are applied.
- Search (`src/optimizer/search.ts`, in a Web Worker): measures how much each stat is worth at a
  realistic build, keeps a short list of discs per slot (best of the 4-piece set being tried, best
  of everything else, best of the most useful 2-piece sets), then tries every valid combination
  of the short list with the exact damage maths, and repeats once from the best build found.
- Rules: 4-piece set (or try all you own), required 2-piece, allowed main stats on slots 4–6.
- Checked: on random inventories it finds exactly the same best build as trying all 531,441
  combinations; 480 discs × 11 set options take ~5 s. "Add to Build Comparer" gives the same
  damage there (differences only from rounding).

**Not modelled yet:** Anomaly / Disorder / Abloom damage, Sharp / Laceration (Armorer), Honed Edge
(Ye Shunguang), Daze. For those agents only direct hits are counted, and the page says so.

Kit numbers come from Prydwen (read 2026-11-28).

## Fight (Deadly Assault / Shiyu Defense)

At the top of the Build Comparer, pick the current Deadly Assault boss (and which Deadly Assault buff you take) or a Shiyu Defense room.
The fight sets the enemy RES for your main DPS's element (weakness −20%, resistance +20%) and adds the boss mechanics and buffs
(e.g. Overheat stacks, Dissonant uptime) to the uptimes and "Buffs counted". The Optimizer uses the same fight.
Data lives in `src/data/fights.ts` (from Game8); update it when Deadly Assault or Shiyu rotates.
Not modelled: Anomaly / Sharp damage, Shiyu Frontier 1–4 effects.

## Anomaly, Disorder and Sharp damage

Every agent's rotation list ends with their Anomaly (Assault, Burn, Shock, Shatter, Corruption, Windswept) and Disorder lines.
- Anomaly / Disorder DMG = multiplier x ATK x Anomaly Proficiency / 100 x 2 (level 60) x DMG% x Anomaly (or Disorder) DMG% x DEF x RES x DMG taken x Stun. No crit, except Jane's Assault and Phoenix's Sear.
- Multipliers (ZZZ wiki): Assault 713%, Burn 50% x 20, Shock 125% x 10, Shatter 500%, Corruption 62.5% x 20. Disorder = 450% + the old anomaly's remaining time (set the seconds on the line).
- Windswept 1250% is LYNED's number (not confirmed in-game). Vortex, Abloom, Polarity Disorder and Lumiflux anomalies are not modelled.
- Sharp DMG (Claret): multiplier x DEF; a crit uses the Laceration DMG Bonus instead of CRIT DMG, and CRIT Rate over 100% rolls a second Laceration. The 175% base Laceration bonus is LYNED's number (not confirmed in-game). Maim / Gash are not modelled.
- Anomaly Proficiency counts in the Optimizer (disc substats, slot 4, Chaos Jazz / Freedom Blues / Feathered Fate 2-pieces, W-Engines).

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
3. Disc inventory + screenshot / video scanner (done; checked on a real 16 s recording: 18/18 discs).
4. Optimizer (done).
