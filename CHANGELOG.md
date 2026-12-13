# Changelog

All notable changes to Tinyholm. Newest first. Format inspired by Keep a Changelog; versions are semantic (pre-1.0: minor = features or decisions, patch = fixes and small docs).
Every version has a matching git tag `vX.Y.Z`.

## [0.7.0] - 2026-12-13
### Changed
- Direction: Tinyholm is a free, non-commercial, open-source game. README states this.
- `.gitignore`: `clips/` now matches only the repo root, so `scripts/clips/` can be tracked; local agent files and `.env*` are ignored.

### Added
- `LICENSE` (MIT).

### Removed
- Vendored third-party agent skills, local agent instruction files, the session opening prompt and the two monetization reports (they described a paid model and were removed from the public tree).

## [0.6.3] - 2026-10-17
### Docs
- `docs/research/round-3/monetization-teardown.md`: design teardown of 19 comparable games and products (Animal Crossing and Pocket Camp, Hay Day, Stardew Valley, Palia, Sky, Habbo, Club Penguin, Toca Boca, Webfishing, Tiny Glade, Roblox, Minecraft, Fortnite, Finch, Pokemon Go and others): benchmarks, ten mechanics worth adopting, practices to reject, a Tinyholm+ feature list with a price test plan, a fixed-price shop catalog (no SKU under EUR 1.99), revised scenario assumptions and open questions.
- Business plan artifact: revenue per payer restated net of 19% VAT and Paddle fees ($3.1 / $3.8 / $4.6 per payer-month); base-case break-even moves from about 1,700 to about 2,800 MAU; shop tiers updated to the report's catalog.
- `docs/IDEAS.md`: open decision 9, crafting versus catalog (owner leaning toward the Sims-style drawer only).

## [0.6.2] - 2026-10-17
### Docs
- `docs/PLATFORM.md`: platform plan. No third-party engine (Three.js plus our own runtime); how the site and the game run today and after the backend; one-runtime-many-shells cross-platform plan (PWA, Electron for Steam, Capacitor for mobile); Studio developer panel spec; clip factory v2 design; engineering infrastructure that needs no cloud account; open questions for the owner.
- Business plan artifact revised: ad plots, rewarded ads, sponsored regions and portals removed; revenue scenarios recomputed for Tinyholm+ plus a fixed-price cosmetic shop (base-case break-even moves from about 1,000 to about 1,700 MAU); X hooks and timeline updated.
- Known gap recorded: `scripts/clips/` was never committed because the `.gitignore` rule `clips/` also matched it; `npm run clips` fails until the renderer is restored or rebuilt.
### Fixed
- Git tags v0.1.0 to v0.6.1 created and pushed from the first local session (the cloud session could not push tags).

## [0.6.1] - 2026-10-17
### Docs
- Release process: cloud sessions cannot push git tags (proxy 403), so tags v0.1.0–v0.6.1 are created and pushed from the first local session; the exact commands are in `docs/HANDOFF.md`, section 7.

## [0.6.0] - 2026-10-17
### Docs
- `CLAUDE.md`: project rules for every agent session, including this release-notes process and a model-advice rule (Claude names the model to switch to before significant tasks).
- `docs/HANDOFF.md`: full Turkish summary of everything done so far, current state, open decisions and review notes for the next session.
- `docs/MASTER_PROMPT.md`: opening prompt for continuing the project in a new session (Claude desktop app, Code tab).
- `CHANGELOG.md` created; earlier versions below were reconstructed from git history and tagged retroactively.
### Changed
- `package.json`: name `tinyholm`, version tracks this changelog.

## [0.5.1] - 2026-10-16
### Docs
- `docs/IDEAS.md`: ideas backlog with the eight open decisions; new ideas (puzzles reachable from the main menu, a fair block-placement puzzle whose cleared rows become island building material, a daily seeded puzzle, a Finch-style daily avatar that never punishes absence).
- Notes on the REA reverse-engineering tool (use for our own builds only) and on the Block Blast teardown video (a list of practices Tinyholm will never use).

## [0.5.0] - 2026-10-16
### Docs
- `docs/research/round-2/`: eight research reports: world map and regions, living world and clock, fishing and boats, workshop and character creator, tooling and interior scale, audio, UI motion, brand.
- `docs/design/scale-vs-reference.jpg`: the X reference island measured against our 32×32 island (reference ≈14–16 cells, character ≈1 cell tall; ours ≈0.62 cells tall).

## [0.4.0] - 2026-10-16
### Added
- `?size=` URL parameter (24–160) for island size.
- `docs/design/`: renders of one seed at sizes 32/48/64/96/128 and a close-up for character scale.

## [0.3.1] - 2026-10-16
### Fixed
- Clip factory: day-to-night timing and CSS backdrop lag in capture mode; orbit framing (zoom 37) so the island fits 4:5.

## [0.3.0] - 2026-10-16
### Added
- Clip factory (`npm run clips`): fixed-step capture mode in the game (`startCapture`, `captureStep`, `newIsland`), Playwright screenshots and ffmpeg H.264 output at 1080×1350, 30 fps. Recipes: orbit, daynight, seeds, village. Writes `clips/<date>/` with suggested captions.
### Docs
- Party-games and chat research.

## [0.2.0] - 2026-10-16
### Docs
- `docs/ARCHITECTURE.md`: decision record (Cloudflare Workers + Durable Objects, R2, Supabase Frankfurt behind an API Worker, Paddle, guest tokens with claim on sign-up, degradation ladder, kill switches).
- `docs/research/`: architecture, data/auth/payments, security, monetization and costs, X marketing.
### Changed
- Dependencies pinned to exact versions, install scripts disabled.
- HUD text rendered with `textContent` only.

## [0.1.1] - 2026-10-16
### Fixed
- Relative asset paths (`base: './'`) and guarded `history.replaceState` so the build runs inside sandboxed frames.

## [0.1.0] - 2026-10-16
### Added
- First playable prototype: seeded procedural island (terraces, river with waterfall, pond, A* paths, village, tower), chunked voxel meshing with ambient occlusion, instanced low-poly props, orthographic isometric camera with springs, player physics with auto-hop and x-ray silhouette, villagers with speech bubbles, day/night cycle, synthesized SFX and generative kalimba music, glass HUD, touch joystick, block dig/place (to be replaced by the catalog and terraforming tools).
