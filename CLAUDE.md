# Tinyholm: notes for Claude

Read this first in every session. Then read `docs/HANDOFF.md` (full history and current state) and `CHANGELOG.md`.

## Owner and language
- Owner: Semih (Köln, Germany; solo developer, no company yet). Talk to him in **Turkish**. Code, comments, commit messages and docs that agents read are in **English**; `docs/HANDOFF.md` is Turkish.
- He wants honesty over flattery: say plainly what is verified, what is estimated, and what failed.
- Before large coding blocks, tell him first so he can switch on ultracode.

## What Tinyholm is
A cozy, social, browser-first voxel diorama game. Every player owns a small island ("our cube": sea, land, sky). Friends visit, throw parties with minigames, fish, farm and decorate. Toy-brand ambition (LEGO-like quality and trust, without LEGO's protected look or name). Global audience, English UI, ages 13+.

## Stack and commands
- Vite 8 + TypeScript 5.9 + Three.js 0.186. No game engine. Exact version pins; `.npmrc` has `save-exact=true` and `ignore-scripts=true`.
- `npm install` · `npm run dev` (http://localhost:5173, `?seed=1234&size=48`) · `npm run typecheck` · `npm run build` · `npm run clips [-- recipe seed]`.
- Planned backend (not built yet): Cloudflare Workers + Durable Objects (one per island, WebSocket hibernation, event-driven, no ticks), R2 snapshots, Supabase (Frankfurt) for auth and relational data behind the API Worker, Paddle for payments. See `docs/ARCHITECTURE.md`.

## Layout
- `src/world/` seeded generation, voxel storage, chunk mesher · `src/render/` meshes, props, sky, waterfall, effects · `src/game/` player, camera, input, villagers · `src/audio/` synthesized SFX and generative music · `src/ui/` HUD and CSS.
- `scripts/clips/` clip factory (fixed-step capture, Playwright + ffmpeg, 1080×1350).
- `docs/` architecture, research, design renders, ideas backlog, handoff. `.claude/skills/` vetted skills (see `SOURCES.md` there).

## Non-negotiable product rules
- Fair by default: no pay-to-win, no loot boxes or paid randomness, no premium currency, no guilt timers or withering, no streak punishment, no fake players or bots in the online count, no ad-value-based difficulty (see the Block Blast note in `docs/IDEAS.md`).
- Tinyholm+ never sells time skips. Functional progression is earned by play.
- Never copy protected assets: no Nintendo sounds or melodies, no LEGO studs/minifigure look, never write "LEGO" in marketing.
- Safety: private islands by default, friends-only visits, preset chat for all, filtered free text for 13+ opt-in, report and block everywhere, user strings rendered with `textContent` only.

## Engineering rules
- No secrets or service keys in the client. Server is authoritative for anything valuable (currency ledger with idempotency).
- Durable Objects stay event-driven: no `setInterval` ticks, store islands as blobs, coalesce writes. Crops and timers are evaluated lazily from timestamps.
- Keep the core loop playable offline; backend failures degrade features, never the game.
- Never auto-post to X. Confirm before outward-facing actions (scheduled tasks, publishing, deleting).
- Verify visual changes with screenshots (Playwright with `/opt/pw-browsers/chromium` in cloud sessions, the local browser on the Mac).

## Model advice (required)
The owner switches models manually. Before starting any significant task, and whenever the next task needs a different tier than the current one, open the reply with one line in Turkish: `Model önerisi: <model> · <neden>` (add `· ultracode: aç/kapat` when relevant). Guide:
- **Fable 5.1:** hardest work: architecture and backend design, security reviews, payment/ledger code, large refactors, tricky multi-file bugs, final review before a public release.
- **Opus 5.5:** default for day-to-day coding, gameplay systems, rendering, UI, design docs.
- **Sonnet 5.5:** research sweeps, docs updates, copy and X drafts, straightforward single-file changes, clip runs.
- **Haiku 5.5:** tiny mechanical edits, renames, formatting, quick lookups.
- Ultracode only for big coding blocks; never for conversation or decision rounds.
If unsure whether the current model is enough, say so and suggest the switch before doing the work, not after.

## Release notes (required)
After every important change (feature, behavior change, design decision written to docs, dependency change, fix the owner would notice):
1. Add an entry at the top of `CHANGELOG.md` (Keep a Changelog style, sections Added / Changed / Fixed / Removed / Docs). Use semantic versions; while pre-1.0, bump the minor for features or decisions and the patch for fixes and small docs.
2. Set the same version in `package.json`.
3. Commit, then create an annotated git tag `vX.Y.Z` and push both (`git push origin main --follow-tags`). Cloud sessions cannot push tags (the git proxy answers 403); there, push the commit, say so in the reply, and let the next local session create and push the missing tags.
4. In the Turkish reply to the owner, include a 2–4 line summary of the release notes.
Small refactors and typo fixes can be batched into the next release.
