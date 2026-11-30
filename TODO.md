# To do (from the owner, 2026-11-29)

Done 2026-11-30 (v0.6): items 1–4 below — anicoop look, pictures + picture pickers, core / skill
level pickers on every agent, Teams tab. Kept here for reference.

1. **Look better: reuse the anicoop UI.** Take the styling / components from the anicoop project
   (`C:\Users\drips\Downloads\anicoop\anicoop`) so this app matches it.
2. **Pictures for agents and W-Engines** in the pickers and results, so they are easier to find.
   The image URLs are already in the Prydwen data (`fullImage` / `thumbnailUrl` per agent, `image`
   per W-Engine in `raw-data/`); add them to `npm run gen` output. Decide: link to Prydwen's CDN
   or save copies in `public/`.
3. **Core skill level (and skill levels) for every agent, not only the main DPS.** Today only the
   main DPS card has the Core skill picker, so teammates are always counted at core F (e.g. Lucia's
   Nursery Rhyme, Dialyn's Stun multiplier, Astra Yao's ATK buff all scale with it). Show the core
   picker on every team card; also skill levels where a teammate buff scales with them (Astra Yao
   Idyllic Cadenza, Remielle Phase Flow, Lucia Darkbreaker).
4. **Teams tab: save teams and open them later.** Save the whole setup under a name (agents,
   Mindscapes, W-Engines + refinement, disc sets, inputs like Lucia HP, rotation, buff uptimes,
   enemy, maybe the builds), list them, load / rename / delete. Store in the browser like discs,
   with export / import.

Also still open:
- Check the optimizer's stat numbers against a real in-game stat page.
- Discs worn by other agents are not tracked (the optimizer may suggest them).
- Anomaly / Disorder / Abloom, Sharp (Armorer) and Honed Edge damage are not modelled.
