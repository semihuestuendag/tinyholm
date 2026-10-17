# Ideas backlog

Ideas from the owner that are not yet decided. Decided items move to `docs/GAME_DESIGN.md`.

## Open decisions (round 2, 2026-10-16)
1. World: Island → Cove (7 islands) → growing Archipelago → one Harbor Town with channels → cities later.
2. Time: real-time growth, no withering, shared ~50-minute day.
3. Interiors: dollhouse zoom (roof lifts off) instead of a separate interior scene.
4. Fishing/boat money: A (all functional gear earned by play; Tinyholm+ = all cosmetic skins) or B (Tinyholm+ unlocks functional boats/rods).
5. Scale: A/B test with ~1.5× character/props, wider terraces, fewer trees (closer to the X reference).
6. Zoom-out key: Tab, bottom-right button on phones.

## Open decisions (added 2026-10-17)
9. Crafting vs. catalog: drop Minecraft-style crafting (gather blocks, combine by recipe) entirely and make the Sims-style drawer (catalog) the only way to get building parts, furniture and tools. Owner's note: this is starting to feel like the right call; decision after reviewing the Pinterest reference boards. Implication if adopted (Claude's note, not decided): play (fishing, farming, parties, puzzles) earns materials or unlocks that are spent in the catalog; nothing in the catalog is bought with money except cosmetics.

## New ideas (2026-10-16, evening)
- Puzzle games inside Tinyholm, reachable from the main menu without entering the island:
  - Match-3 in the style of Candy Crush, themed on island resources.
  - A daily logic puzzle in the spirit of enclose.horse (same puzzle for everyone, one submission, shareable score).
  - Sokoban-style puzzles (reference: Handshakes: Hands On, which has a community level editor).
  - Block-placement puzzle (the game in the @blakeir X post is Block Blast: 8×8 grid, three pieces at a time, full rows and columns clear).
    Twist: cleared rows turn into building material for your island. Daily mode uses one seed for everyone; endless mode uses a fair piece generator.
- Island and character as a daily "avatar" you feed and grow.
- Study these games for design lessons (owner suggested the REA reverse-engineering tool; see the note below).

## Note on REA (morluto/rea)
REA ("Reverse Engineer Anything") is an MCP server that connects an agent to Hopper/Ghidra/IDA, JS/Electron, .NET, APK and browser analysis.
Its own DISCLAIMER excludes copying proprietary software or reproducing protected code and assets.
Plan: use design teardowns (playing, public talks, documenting mechanics) for other games; reserve REA for our own builds (bundle audit, the later Steam/Electron build, third-party SDK audits).

## Note on the Block Blast teardown video (X post by @blakeir)
A creator claims to have reverse engineered Block Blast. Claims shown in the video (not verified by us):
- An on-device XGBoost model predicts each player's ad value from country, phone model, past ad revenue and settings such as vibration.
- Difficulty is adjusted by that value. "Boost then kill" makes a run easier up to the player's average game length.
- "High value ad harvest" and a "death algorithm" deal unplaceable pieces when an expensive ad is ready, then offer a revive ad.
- After a revive the high score is secretly raised by 10%, and the minute of the forced loss is A/B tested.
Tinyholm rule: none of this. Difficulty never depends on spending or ad value, pieces in daily mode come from one public seed, the piece generator is open source, scores are never altered.
