# Research: tools-scale (2026-10-16)

Tags: [V] primary source, [S] secondary, [I] inference.

SUMMARY
Building a dev-tools window inside the game makes sense for Tinyholm, and switching engines does not. None of the web-capable editors is a clear improvement for a procedural Three.js game that already exists and is mostly written by an AI agent working on text files. The plan that fits best has four parts: a lazy-loaded admin panel (Tweakpane or lil-gui), the same catalog that players use with admin rights unlocked, hand-made "stamps" (reusable prefab structures) saved as JSON in git, and outside tools (Blockbench, MagicaVoxel) for props and the character. For the scale problem, a separate interior scene is not needed. Zoom the camera in, hide the roof and front walls like a dollhouse, and place furniture on a quarter-cell grid. At about 2.8 m per cell, a 4x4-cell house is already about 11x11 m inside. The real problem is screen size, not room size [I].

KEY FINDINGS
Tooling
- Tweakpane 4 (MIT licence) is ES modules only, the latest version is 4.0.5 from about Nov 2024, and it has a plugin system [V npm, jsDelivr]. lil-gui has replaced dat.gui in the official three.js examples since r135 and is designed as a drop-in swap [S discourse.threejs.org].
- three.js editor: in 2024 its export options moved to a sidebar panel. Reloading an exported scene creates duplicate objects, and the camera is not saved [S discourse]. It is useful as a reference, not as your level editor [I].
- Theatre.js: v0.7.0 came out 10 Aug 2023 and @theatre/r3f 0.7.2 is still marked "pre-release" [V theatrejs.com, npm]. It looks barely maintained [I].
- PlayCanvas Editor: private projects need a paid plan (Personal about $15/mo, Organization $50 per seat per month). Private projects lock if you cancel [V playcanvas.com, developer.playcanvas.com]. The storage limits on the pricing page are outdated and conflict between sources [S].
- Needle Engine: the Indie tier has been discontinued. Hobby is non-commercial only and shows a watermark. Pro costs €49 per seat per month, billed yearly [V needle.tools]. Needle Inspector, a three.js devtools browser extension, is a separate free tool [V].
- Godot: single-threaded web export has been the default since 4.3 [V docs]. C# still cannot export to the web as of 4.7, and web export is WebGL2 only [V docs, forum; S cinevva].
- Unity: the Runtime Fee was cancelled on 12 Sep 2024, and Personal (free) now applies up to $200k in revenue [V unity.com]. WebGPU stopped being experimental in 6.6 (Sep 2026), but WebGL2 is still the default [S cinevva].
- Blockbench: free under GPL. Its Generic Model format exports glTF with hierarchy and keyframe animations. Animation expressions are converted to plain keyframes on export, and some multi-mesh exports lose their animations [V blockbench.net, GitHub issues].
- MagicaVoxel is free and widely described as fine for commercial use, but I could not find the official licence text [S].
- Goxel is GPL3+, the developer offers a commercial licence, and glTF2 export appears only in newer package listings [S FreshPorts, Guix].
- Kenney Asset Forge costs $19.95, and Deluxe costs $39.95 [V kenney.nl, itch.io].
- Hybrid procedural plus hand-made content:
  - Minecraft builds structures from saved templates (NBT/.mcstructure files) joined by jigsaw connectors, drawing from weighted pools, with a depth limit [V learn.microsoft.com].
  - Townscaper runs wave function collapse over a set of building pieces Stålberg designed by hand [S gamedeveloper.com].
  - Tiny Glade started as a procedural wall generator and works without a grid in real time [S 80.lv].
- Versioning edits: JSON with one item per line diffs and merges well in git, which is the CastleDB approach. Live editing benefits from a database with history. A common hybrid uses the database for editing and JSON as the master copy [S].

Interior and scale
- The Sims 4:
  - It has Walls Up, Walls Down and Cutaway views [S].
  - It snaps furniture to full, half or quarter tiles (F5), and Alt gives free placement [S].
  - Players say wall-mounted items are awkward unless walls are up [S EA forums].
- Animal Crossing NH, Stardew Valley and Dinkum use separate interior scenes with a transition [S Nookipedia, wiki, Steam].
  - ACNH furniture comes in half-tile size steps, up to 3x3 [S fandom].
  - Stardew uses a green/red tile preview for placement [S].
- Unpacking uses fixed isometric rooms where items have valid spots, and a wrong placement glows red [S reviews].
- House Flipper 2 offers grid snapping or free placement plus a top-down floor-plan view. One reviewer found snapping made almost no difference in practice [S].
- Tiny Glade is "not designed for interiors", and players keep asking for them [S Destructoid, Steam].
- LEGO Fortnite:
  - Snap mode with foundations from 4x4 to 16x16 [V lego.com].
  - Snap points were simplified to Left/Centre/Right, and roofs snap to floors [V Epic].
  - Placed pieces cannot be moved [V lego.com].
- Habbo and Sanalika use separate isometric rooms as the "house" [S/I].
- Hokko Life lets players design furniture from shapes and place it at any angle off the grid. I could not confirm a 1.0 release [S GameSpot, Team17].

RESOURCES (name | kind | price/licence | fit | tag)
- Tweakpane 4 | debug panel | MIT, free | high | V
- lil-gui | debug panel | free (MIT [I]) | high | S
- Needle Inspector | three.js devtools extension | free | medium | V
- three.js editor | web scene editor | free | low | S
- PlayCanvas Editor | engine and editor | about $15/mo for private projects | low (would mean porting) | V
- Needle Engine | three.js toolkit | €49 per seat per month for commercial use | low | V
- Godot 4 / Unity 6 Web | engines | free / free under $200k | low | V
- Blockbench | low-poly modelling and animation | GPL, free | high | V
- MagicaVoxel | voxel modelling | free (licence unverified) | high | S
- Goxel | voxel modelling | GPL3 | medium | S
- Asset Forge | kitbash modelling | $19.95 / $39.95 | medium | V
- Blender | cleanup and glTF | GPL, free | medium | I

RECOMMENDATIONS
Tooling plan:
1. Keep Vite, TypeScript and Three.js.
2. Add an admin panel built on Tweakpane (or lil-gui) that only loads behind an env/role check:
   - lighting, fog and camera presets
   - procedural generation seeds and parameters
   - a terrain brush
   - free placement with no cost and no limits
   - "save selection as stamp"
3. Make the admin editor the player catalog with admin flags turned on, so you build one placement system, not two [I].
4. Stamp format: versioned JSON in the repo under content/stamps/, holding schema version, footprint, anchor, rotations, a weighted pool and jigsaw-style connectors. A small Vite dev-server endpoint writes the files to disk, and you review and commit them with git. Your AI agent can read, change and test-generate them [I].
5. Player islands go in a database with append-only edits or snapshots, for undo and moderation [I].
6. Make props and the character in Blockbench (glTF), use MagicaVoxel for voxel props, and clean up in Blender when needed.

Interior approach ("dollhouse zoom"):
- When the player enters a house, the camera eases in about 2–3x. Roof and upper floors fade or lift off, and walls facing the camera drop to stubs, as in the Sims cutaway. The outdoor world dims [I].
- Grid: walls on cell edges or half-cell steps, furniture on a 0.25-cell grid (about 0.7 m, close to a Sims tile), a free-placement modifier for small decor, and wall items attached to wall faces [I].
- Set a minimum house footprint of about 3x3 cells per room [I].
- It plays as one continuous shot: walk in, the roof lifts, then decorate. That is far better for X clips than a loading cut [I]. Separate interior scenes only win if interiors need to be bigger than the outside [I].

CAUTIONS
- Keep houses and furniture out of the merged 16x16 chunk meshes. Use per-house meshes or instanced pieces, each with a per-instance "cut" flag, so you don't rebuild the chunk mesh on every edit [I].
- Clipping planes are cheap, but they leave open, uncapped edges and shadow problems (fix with clipShadows) [S]. Hiding whole pieces is cleaner [I].
- Cutaway is a per-viewer setting. Never sync it over the network [I].
- At 0.3 cells wide, the character fits through quarter-cell gaps, so check walkability [I].
- Details I could not confirm from official sources: the MagicaVoxel licence, the current PlayCanvas storage limits, Hokko Life's 1.0, and Unity 6.6 and Godot 4.7 details that came from secondary sources. Search coverage was thin for Dinkum, Habbo, Sanalika and LEGO Builder's Journey interiors.
