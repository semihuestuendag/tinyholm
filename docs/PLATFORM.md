# Tinyholm platform plan

Status: proposal, 2026-10-17. Answers the owner's infrastructure questions (engine, how the site and game run, mobile and Steam, the developer panel, the clip factory) and lists what can be built before any cloud account exists. Decisions marked **proposed** need the owner's yes; everything else describes the code as it is. Backend topology lives in `docs/ARCHITECTURE.md`; this file covers the client side, the shells around it and the tooling.

## 1. Do we have a game engine?

No third-party engine. Three.js is only the renderer (scene graph, WebGL, materials, shadows). Everything a game engine would normally provide is our own code, about 3,300 lines of TypeScript in `src/`:

| Concern | Our module | Notes |
|---|---|---|
| World generation | `src/world/generator.ts`, `noise.ts`, `rng.ts` | Seeded, deterministic, pure functions |
| Voxel storage and meshing | `src/world/world.ts`, `mesher.ts`, `render/chunks.ts` | Flat `Uint8Array`, 16x16 column chunks, greedy-free mesher with vertex AO |
| Physics and character | `src/game/player.ts`, `character.ts` | Kinematic AABB, auto-hop, no physics library |
| Camera and input | `src/game/camera.ts`, `input.ts` | Orthographic iso rig with critically damped springs; keyboard, mouse, touch joystick, pinch |
| Audio | `src/audio/audio.ts` | Everything synthesized with Web Audio, no asset files |
| UI | `src/ui/hud.ts`, `style.css` | Plain DOM, glass HUD |
| Loop and orchestration | `src/main.ts` | `Game` class, fixed-step capture mode |

Call this the **Tinyholm runtime**. It is an engine in the sense that matters: it owns the loop, the world model, rendering, input, audio and UI. It is not a general-purpose engine and never should be.

Why we stay engine-less (decided in `docs/ARCHITECTURE.md`, confirmed here):

- The whole game is 634 kB of JavaScript, 167 kB gzipped, and starts in well under a second. Unity, Godot and PlayCanvas web exports are multi-megabyte downloads with a loading bar, which kills the "tap a link, you are on your island" promise and the X clip loop.
- The simulation is plain TypeScript, so the same movement and minigame rules run inside a Cloudflare Durable Object (one writer per island, server-authoritative minigames). No engine exports a headless server build that cheaply.
- Deterministic fixed-step rendering (`startCapture`, `captureStep`) is what makes the clip factory possible. Engines fight this.
- Cost: we own physics, UI and audio. Mitigation: keep each module small and tested (none exists yet; see section 7), and keep the simulation core free of DOM and Three.js imports so it stays portable.

Rule: never add a second runtime (no Unity for Steam, no Godot for mobile). One runtime, many shells.

## 2. How the site and the game run

### Today (v0.6.x)

1. `npm run build` runs `tsc --noEmit`, then Vite bundles `index.html`, one JS file and one CSS file into `dist/`. The bundle has relative paths (`base: './'`), so it works from any static host or sub-path, even inside a sandboxed iframe.
2. The browser loads the page, Three.js creates a WebGL2 context on the `#game` canvas, `generateIsland({ seed, size })` builds the voxel world from the URL (`?seed=1234&size=48`), the mesher produces one mesh pair per chunk, and `renderer.setAnimationLoop` drives the game loop.
3. Audio unlocks on the first gesture (browser autoplay rule); the music scheduler and SFX are synthesized on the fly.
4. There is no server, no account, no save. Edits live in memory and vanish on reload. The "share" button composites the canvas and the CSS sky into a PNG for the Web Share API.

The dev server is Vite (`npm run dev`, port 5173, `.claude/launch.json` starts it from the desktop app).

### Planned (see `docs/ARCHITECTURE.md`)

- **Site** and **game** are one Cloudflare project with static assets: `/` landing page, `/play` the game, `/roadmap`, `/legal/*` (Impressum, Datenschutz, AGB), `/report` (DSA notice form, open to non-users), `/kuendigen` (§312k BGB cancellation). Static pages are plain HTML generated at build time, not a second framework.
- **API Worker** verifies Supabase JWTs, mints single-use room tickets, enforces rate limits, receives Paddle webhooks.
- **IslandDO** per island: chunk diffs in SQLite, party room, minigames; snapshots to **R2** for visitors; **UserDO** for presence and invites.
- **Supabase (Frankfurt)** for auth and relational data, reached only through the API Worker.
- **Offline-first (proposed, from the time decision):** the island is always editable locally (IndexedDB), online or not, and syncs when connected. A **Draft** layer lets the owner experiment on a copy and publish with "Go live"; the previous snapshot stays in R2, so undo is free. One writer per island means no merge conflicts. Edits that spend resources are validated server-side at publish time; decoration is free. The degradation ladder L3 to L5 in the architecture becomes a normal mode rather than an emergency.

## 3. Cross-platform plan: one runtime, many shells

The web bundle is the product. Every other platform is a thin shell around the same `dist/`, plus a small platform adapter.

| Platform | Shell | Store and payment | Input | Status |
|---|---|---|---|---|
| Web (desktop and mobile browsers) | None; static hosting | Paddle on the web, merchant of record | Keyboard, mouse, touch, gamepad later | Now |
| PWA (installable) | Web manifest + service worker | Same as web | Same | Next, no account needed |
| Desktop mini mode | Document Picture-in-Picture (Chromium only), popup window fallback for Safari and Firefox | Same as web | Mouse, keyboard | With fishing |
| Steam (Windows, macOS, Linux, Steam Deck) | Electron bundling Chromium, `steamworks.js` for overlay, achievements, cloud saves; always-on-top mini window | Steam one-time price; Tinyholm+ bought on the web, entitlement synced by account | Gamepad via Gamepad API, Steam Input | After launch |
| iOS and Android | Capacitor (WKWebView, Android WebView) with native plugins: share, haptics, push, store billing | App Store and Play billing for Tinyholm+ inside the app (store rules), same entitlement in Supabase | Touch, controllers later | After Steam |

Why Electron and not Tauri for Steam: Tauri uses the system WebView, which is WebKitGTK on Linux and therefore on Steam Deck, where WebGL is unreliable. Electron ships one known Chromium everywhere; the download is about 100 MB, which Steam players accept.

Why Capacitor and not a native rewrite: zero gameplay code duplication, and WebGL2 plus Web Audio are solid in WKWebView and Android WebView. Risks to plan for: Apple guideline 4.2 (minimum functionality) can reject thin wrappers, so the mobile build must feel native (haptics, share sheet, push, home-screen island widget later); store billing takes 15 to 30 percent; Paddle may not be used inside the iOS app.

PWA notes: on iOS, Safari may evict storage of sites that are not installed and not visited for 7 days, so the local save is a cache, never the only copy; the server snapshot is the source of truth once accounts exist. Push notifications on iOS work only for installed PWAs.

### Shared-code rules (apply from the first shell on)

- `src/sim/` (to be extracted from `world/` and `game/`): no DOM, no Three.js, no Node imports. This is what the Durable Object runs too.
- One `Platform` interface with implementations per shell: `storage`, `share`, `purchase`, `push`, `miniWindow`, `openExternal`. The web implementation is the default; shells override.
- Feature detection, never user-agent sniffing. Touch mode already switches on the first touch pointer event.
- Repo stays a single package until the first shell is built; then move to `packages/core`, `packages/client`, `apps/web`, `apps/desktop`, `apps/mobile` (pnpm workspaces).

### Performance tiers

| Tier | Target device | Budget |
|---|---|---|
| A | Desktop, recent phones | 60 fps, pixel ratio 2, shadows on |
| B | 4-year-old Android, iPhone SE | 60 fps at pixel ratio 1, shadows on, fewer props |
| C | Old laptops, integrated GPUs | 30 fps floor, shadows off |

The adaptive pixel-ratio drop in `main.ts` is the start of tier handling; the rest is a `quality` setting in the Studio panel and a one-time probe on first run.

## 4. Studio: the owner's developer panel

Name: **Studio** (the owner calls it the admin or developer panel). Two surfaces with different trust levels.

### 4.1 In-game Studio overlay

What it is: a Tweakpane panel drawn over the game, loaded as a separate JS chunk via dynamic `import()` so it never ships in the normal bundle.

Access:

- Development: `?studio=1` on localhost only (`import.meta.env.DEV`).
- Production: the API returns `role: "owner"` for Semih's account; the client then loads the chunk. Even if someone forces the chunk to load, every Studio write that matters (publishing stamps, flags, moderation) goes through the API, which checks the role again. The overlay is a convenience, not a security boundary.

Panels, in build order:

1. **World**: all `IslandParams` (size, terraces, coast noise, river, pond, tree density, houses, tower), seed browser with previous and next, regenerate, A/B compare two seeds side by side (needed for the scale test).
2. **Sky and light**: the 8 sky keys as editable colors and times, lerp space switch (RGB versus OKLab), sun and hemisphere intensities, day length, time scrubber, pause.
3. **Camera**: zoom limits, pitch, spring stiffness, cube view (Tab) framing.
4. **Audio**: master, music, SFX, ambience gains; music key and scale; a "play every SFX" board that reports each sound's nearest scale note (this is the sound-conductor tool).
5. **Build**: free placement with no cost or limits, terrain brush (raise, lower, flatten, smooth), eraser, "save selection as stamp" (footprint, anchor, rotations, weighted pool) to `content/stamps/*.json` through a Vite dev-server endpoint; stamps are reviewed and committed with git.
6. **Performance**: fps, frame time, draw calls, triangles, pixel ratio, chunk rebuild time, memory; quality tier override.
7. **Capture**: start and stop a clip recipe from inside the game, pick aspect ratio and length (section 5).
8. **Flags** (after the backend exists): read-only view of kill switches and degradation level, with the switches themselves on the web admin.

Design rule: the player catalog and the Studio build tool are the same placement system with admin flags on (research `tools-scale.md`). Build one placement system, not two.

### 4.2 Web admin

A separate static app on `admin.<domain>` behind Cloudflare Access (only the owner's Google account can even see the login page), talking to the API Worker, which checks the owner role on every call. Contents: moderation queue and reports (DSA statements of reasons), kill switches and degradation level, Paddle reconciliation view, feature flags, user lookup, island snapshot viewer. No game rendering here except snapshot thumbnails.

Phases: Studio v0 (World, Sky, Camera, Audio, Performance; local only) can be built now with no accounts. Build panel and stamps follow the catalog. Web admin comes with the backend.

## 5. Clip factory v2

### Where v1 stands

`package.json` still calls `node scripts/clips/make-clips.mjs`, but `scripts/clips/` was never committed: `.gitignore` line 7 (`clips/`) also matches `scripts/clips/`, so the renderer written in the cloud session exists only in that session's working copy, if at all. The in-game half survived: `startCapture`, `captureStep` and `newIsland` in `src/main.ts`, plus the `capture` CSS class. v1 rendered a 9-second clip in about 78 seconds by taking one Playwright screenshot per frame and piping them to ffmpeg.

First step regardless of v2: change `.gitignore` to `/clips/` and try to recover the script from the cloud session; otherwise rewrite it.

### Goals

- Several clips per day with no manual step except the owner's approval. Never auto-post (project rule).
- Each recipe renders in all needed aspect ratios: 4:5 (X feed), 9:16 (Shorts, Reels, TikTok), 16:9 (YouTube, Steam page).
- Deterministic: same recipe, same seed, same frames. Review a clip once, trust the batch.
- Render faster than real time so a nightly batch of 12 to 20 clips finishes in minutes.

### Design

1. **Capture stays in the game.** The fixed-step mode already exists. Add a `ClipRecipe` type: seed, size, camera path (keyframes for zoom, yaw, target), sky time and day length, actions (walk path, place from catalog, time skip, villager focus), duration, fps, aspect ratios, caption template.
2. **Encode in the browser with WebCodecs**, not screenshots: `VideoEncoder` (H.264 `avc1`, hardware or software) fed from the canvas frame by frame, muxed to MP4 with a small muxer library. Frame-exact, no dropped frames, several times faster than real time in headless Chromium. Fallback: `MediaRecorder` on `canvas.captureStream()` (real-time only, WebM) transcoded by ffmpeg.
3. **Driver**: a Node script with Playwright launches headless Chromium, opens `http://localhost:5173/?capture=1`, calls `game.renderClip(recipe)`, downloads the MP4 blobs, and writes `clips/YYYY-MM-DD/<recipe>-<seed>-<aspect>.mp4` plus `captions.md` (hook sentence, first-reply link text, alt text). ffmpeg is used only for the fallback path and for optional cover frames.
4. **Replay recipes (later)**: record real play sessions as input logs (the sim is deterministic with fixed steps), then re-render them with cinematic camera paths. Real building sessions become clips without acting.
5. **Scheduling**: a nightly `launchd` job on the Mac (the machine is here and has the GPU), optional GitHub Actions job (ubuntu runner with Playwright Chromium and ffmpeg) when the Mac is off. Output lands in a review folder; the morning summary lists new clips and proposed captions.
6. **Captions**: generated from the recipe's hook template plus the latest `CHANGELOG.md` entry ("Day N: ..."), never fabricated numbers; the owner edits before posting.
7. **Review**: Finder preview or a small local HTML gallery that shows each clip with its caption and a copy button. No upload anywhere until the owner posts.

Targets: 9-second clip under 15 seconds of wall time per aspect ratio; a nightly batch of 4 recipes x 3 seeds x 3 aspects in under 10 minutes.

## 6. Engineering infrastructure we can set up before any cloud account

| Item | Why now | Effort |
|---|---|---|
| `.gitignore` fix (`/clips/`) | Stops losing `scripts/clips/` again | Minutes |
| GitHub Actions: typecheck + build on every push and PR, actions pinned to commit SHAs | Catches breakage; required by the security baseline | Small |
| Unit tests with Vitest: generator determinism (same seed, same world hash), mesher face counts, raycast, player collision, SFX scale quantization | First tests in the repo; protects the refactor of `main.ts` | Medium |
| Playwright smoke test: page loads, world generates, no console errors, screenshot diff per seed | Visual regression for sky and scale work | Medium |
| PWA manifest + service worker (precache the bundle) | Installable, offline core loop, groundwork for mobile | Small |
| Studio v0 (local only) | Needed for the scale A/B test and sky tuning | Medium |
| Clip factory v2 (local) | Daily clips for X, replaces the lost v1 | Medium |
| `main.ts` split: `Game` into `app/bootstrap`, `app/loop`, `app/actions`, `capture/`, `share/` | Required before the catalog work lands | Medium |

None of these need Cloudflare, Supabase or Paddle. They are the natural first coding block after the design decisions.

## 7. Open questions for the owner

1. Offline-first plus Draft layer as described in section 2: yes or no.
2. Steam before or after mobile. This plan says Steam first (desktop players pay once, controllers are simple, no store-billing work).
3. Electron for Steam: accept the roughly 100 MB download.
4. Studio v0 scope: the five local panels, or World plus Sky only for the first block.
5. Clip factory: rebuild v2 directly with WebCodecs, or first restore v1 from the cloud session if it still exists.
