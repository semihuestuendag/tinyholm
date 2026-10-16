# Ideas backlog

Ideas from the owner that are not yet decided. Decided items move to `docs/GAME_DESIGN.md`.

## Open decisions (round 2, 2026-10-16)
1. World: Island → Cove (7 islands) → growing Archipelago → one Harbor Town with channels → cities later.
2. Time: real-time growth, no withering, shared ~50-minute day.
3. Interiors: dollhouse zoom (roof lifts off) instead of a separate interior scene.
4. Fishing/boat money: A (all functional gear earned by play; Tinyholm+ = all cosmetic skins) or B (Tinyholm+ unlocks functional boats/rods).
5. Scale: A/B test with ~1.5× character/props, wider terraces, fewer trees (closer to the X reference).
6. Zoom-out key: Tab, bottom-right button on phones.

## New ideas (2026-10-16, evening)
- Puzzle games inside Tinyholm, reachable from the main menu without entering the island:
  - Match-3 in the style of Candy Crush, themed on island resources.
  - A daily logic puzzle in the spirit of enclose.horse (same puzzle for everyone, one submission, shareable score).
  - Sokoban-style puzzles (reference: Handshakes: Hands On, which has a community level editor).
  - A puzzle from an X post by @blakeir (post could not be opened from the cloud session; waiting for a screenshot).
- Island and character as a daily "avatar" you feed and grow.
- Study these games for design lessons (owner suggested the REA reverse-engineering tool; see the note below).

## Note on REA (morluto/rea)
REA ("Reverse Engineer Anything") is an MCP server that connects an agent to Hopper/Ghidra/IDA, JS/Electron, .NET, APK and browser analysis.
Its own DISCLAIMER excludes copying proprietary software or reproducing protected code and assets.
Plan: use design teardowns (playing, public talks, documenting mechanics) for other games; reserve REA for our own builds (bundle audit, the later Steam/Electron build, third-party SDK audits).
