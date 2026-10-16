# Research: ugc-character (2026-10-16)

Tags: [V] primary source, [S] secondary, [I] inference.

TINYHOLM RESEARCH: WORKSHOP/UGC + CHARACTER CREATOR (2026-10-16)

SUMMARY
- Workshop: the safe path for a solo dev is to start with content that is pure data (Mario Maker model), then add visual scripting, and only later run real code inside a layered sandbox. That sandbox is QuickJS-WASM in a Worker inside a cross-origin sandboxed iframe, the same setup Figma uses. ShadowRealm is not an option in 2026. Mods that carry code are an active malware route on Steam this year.
- DSA: as a micro enterprise you are exempt from the online-platform duties (Arts 20-28, which include Art 28 on minors). You still owe the hosting duties: notice-and-action and statements of reasons.
- Character creator: big studios keep body ranges narrow and keep the hitbox fixed. Use per-part multipliers with notches, a total-height budget and no sliders for sexualized regions. Adapt animation by tying stride to leg length. A creator released before launch works well as marketing.

KEY FINDINGS
Topic A
- Luau's library changes make embedding safe, but they do not isolate scripts sharing one VM, so Luau recommends separate VMs for untrusted code. getfenv stays only for compatibility. [V] luau.org/sandbox
- Figma's first plugin sandbox used the Realms shim. After a vulnerability was disclosed, Figma moved to a C JS VM (QuickJS) compiled to WASM. Plugin UI runs in an iframe and document access runs in QuickJS. [V] figma.com/blog/how-we-built-the-figma-plugin-system
- quickjs-emscripten provides setMemoryLimit, a stack cap, an interrupt handler or deadline, and per-context globals. Its README notes that it does not harden the host. [V] npm README
- ShadowRealm is still at Stage 2.7 with no browser implementations. An Aug 2026 Node PR proposes removing its experimental support. [V] github tc39/proposal-shadowrealm, nodejs PR #65650
- SES gives lockdown(), harden() and Compartments whose globals are only what you pass in. [V] ses README. It runs on the same thread, so it has no CPU or memory limits and an infinite loop freezes the game. [I]
- A sandboxed iframe with allow-scripts and without allow-same-origin gets an opaque origin, so it cannot reach the parent's DOM, cookies or storage. Combining allow-scripts with allow-same-origin lets the frame remove its own sandbox. [S] rocketvalidator, Joshua Rogers
- Workers have no DOM, but they do have fetch and importScripts. Lock them down with CSP worker-src and connect-src. [V] MDN
- Steam malware: on Sept 21 2026 a People Playground mod led the developer to disable the Workshop, and Valve removed items containing C#. A Wallpaper Engine campaign running since late 2025 delivered backdoors and crypto miners. Malicious logic was also found hidden in an Unreal map asset. [S] Dexerto, TechRadar, Digital Trends
- Mario Maker 2: players can report courses, maker names and comments. Nintendo deletes courses that break its Code of Conduct, and deleted courses cannot be restored. [V] Nintendo support
- UEFN: islands are published only through the Creator Portal, and publishers must be 18+. Review has 2 stages, metadata and assets first, then gameplay. A failed release does not take down the live version. [V] dev.epicgames.com
- Rec Room Circuits V2 is visual scripting that is event-driven with typed data. [V] Rec Room blog. KrunkScript is statically typed with client and server scripts. [V] docs.krunker.io
- Hytopia has a TS SDK and is in closed beta (June 2026). It is tied to the $HYBUX token on Base. [S] games.gg, w3gamer. Reputational caution if you cite it. [I]
- Dreams depended on Sony's moderation team running around the clock. Live support ended Sept 1 2023. [S] MCV, VGC. Lesson: UGC needs ongoing moderation and operations work. [I]
- DSA Art 19 exempts micro and small online platforms from Section 3 (Arts 19-28) except Art 24(3). [V] Art 19 text. All hosting providers, whatever their size, still need notice-and-action (Art 16) and statements of reasons (Art 17). [S] sota.io, recitals. The July 2025 Art 28 guidelines on minors do not apply to micro and small enterprises. [S] Merlin/IRIS. Germany's Digital Services Coordinator is the Bundesnetzagentur, under the DDG. [V] bundesnetzagentur.de

Topic B
- Fortnite: Epic says outfits may look bigger, but hitboxes do not differ and outfits are cosmetic only. [V] Epic help center
- Roblox: Avatar Settings "Custom Build" lets each experience clamp the min/max of body type, height, width, head and proportions. [V] create.roblox.com. Editor caps were about 90-105% height, 70-100% width and 95-100% head. [S] fandom wiki
- Tomodachi Life: Living the Dream has sliders for height and body type, with the other residents shown on the same screen for comparison. Fans count 127 notches. [S] game8, miichart. It sold 8M by Aug 2026. TikTok Mii-tutorial search pages show 930K+ posts. [S] Wikipedia, TikTok
- Sims 4 CAS has only global Weight and Muscle sliders, plus push/pull on individual parts. [S] simscommunity
- ACNH has no body sliders, its face and hair options are gender-free, and you can change your look at a mirror. [S] Palia has no confirmed body sliders, and its mirror allows a full change once a week. [S] Fall Guys customizes a fixed bean with colors, patterns and costumes. [V] Xbox store
- Capcom released Dragon's Dogma 2 Character Creator & Storage free before launch, and creations carried into the game. [V/S] Gematsu. Monster Hunter Wilds beta characters transferred to the full game. [S]
- Unreal Stride Warping scales foot IK targets by a stride factor. [V] Epic docs. Advancing the gait phase by distance/strideLength keeps planted feet still. [S]
- Non-uniform scale on a parent with rotated children causes shear. Scale separate part meshes rather than bones. [S] Blender/Unity/Spine forums

RESOURCES (name | kind | price/license | fit | tag)
- quickjs-emscripten | WASM JS VM | MIT | v3 mod scripting | [V]
- ses / Endo | JS hardening | Apache-2.0 | extra layer inside the worker, not enough alone | [V]/[I]
- Ajv | JSON Schema validator | MIT | v1 kit validation on client and server | [I]
- Figma plugin-system blog | architecture reference | free | v3 design | [V]
- luau.org/sandbox | design reference | free | capability model | [V]
- Roblox Avatar Settings docs | slider-clamp precedent | free | Topic B | [V]
- Unreal Stride Warping docs | animation reference | free | gait scaling | [V]
- DSA (EUR-Lex), dsc.bund.de | legal | free | compliance | [V]
- Commission Art 28 guidelines (July 2025) | best practice | free | minors safety | [S]

RECOMMENDATIONS
Workshop, phased
- v1 "Kits", data only:
  - Minigames are JSON built from rule blocks you write (zones, spawners, timer, score, win condition, team split), and maps are palette-limited voxels.
  - No user code, uploaded images or URLs. Text is limited to a filtered title and description.
  - Validate with a schema on the server and cap sizes. Pin each kit version by content hash, so a party never changes mid-game.
  - Players add or remove kits from their own party list; only the host's list counts.
  - Visibility goes private, then friends, then public. Public requires your review queue or a reputation threshold.
  - Ship a report button, a notice form, a statement-of-reasons template, an appeal email, ToS with a content license, and the point of contact (Arts 11/12/14/16/17).
- v2: visual scripting (Rec Room-style nodes) that compiles to a deterministic bytecode, which your interpreter runs with an op budget per tick.
- v3: TypeScript-subset mods running in QuickJS-WASM, inside a Worker, inside an iframe sandboxed with allow-scripts only. Serve that iframe from a separate registrable domain (e.g. tinyholm-usercontent) with CSP connect-src 'none'. Mods talk to the game only through a capability API over MessageChannel, sending declarative commands (spawn, move, score, play sfx). The host keeps the renderer, the network and authority. Set a memory limit, a CPU deadline, and terminate on overrun. Mods are signed bundles reviewed before public release.
- Never: eval in the main origin, user HTML or CSS, external fetch, native code.

Character creator sliders (multipliers on the ~0.62-cell base, 7-9 snapped notches, left/right always linked)
- Head 0.85-1.30, biased big for cuteness
- Torso height 0.85-1.15 and torso width 0.85-1.20
- Leg length 0.75-1.20
- Arm length follows torso and legs (derived, no slider)
- Hands 0.80-1.30 and feet 0.80-1.35
- Height budget: auto-normalize total visual height to 0.55-0.70 cells. Head width must stay at least torso width × 0.9.
- No chest, hip or groin sliders, and no free per-axis deformation.
- Hitbox: one fixed capsule for every player.
- Animation:
  - hipHeight = legLen
  - stride = k·legLen
  - phase advances by distance/stride
  - analytic two-bone IK for feet
  - arm swing scales with arm length
- Build parts as separate voxel meshes and recompute child offsets each change, with no bone scaling.
- UX:
  - live 3/4 preview with idle and dance animations
  - dice randomize, 6-8 presets, per-slider reset, undo
  - a lineup comparing you with friends
  - a shareable character code and PNG/GIF card
  - free re-edit at an in-game mirror
- Marketing: put the standalone "Make your Tinyholmer" web page live before launch; it saves the character to the player's account (Dragon's Dogma 2 model).

CAUTIONS
- The micro-enterprise exemption ends 12 months after you outgrow it. Moderation for an audience aged 13+ is still expected in practice. [S]/[I]
- Germany's GDPR consent age is 16. Check JMStV and USK rules and get legal advice; I did not research these. [I]
- Public publishing by 13-17 year olds: Epic requires publishers to be 18+, so consider limiting minors to friends-only sharing. [V]/[I]
- Opaque-origin postMessage must target "*", so pass messages over a MessagePort, not a broadcast. [S]
- QuickJS is slower and hard to debug, which was Figma's main complaint. [S]
- Mii-style content goes viral partly through celebrity and political recreations. Expect requests to remove likenesses and add moderation hooks for names on character cards. [S]/[I]
- Several numbers above come from fan sites (Roblox caps, Mii notches), so treat them as approximate. [S]
