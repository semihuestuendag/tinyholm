# Research: world-map (2026-10-16)

Tags: [V] primary source, [S] secondary, [I] inference.

SUMMARY
Don't build a fixed, pre-drawn world map. None of the games I looked at keeps one big live world. Each keeps the live unit small (8–30 players) and starts new copies of it when demand rises. The "world" is a directory on top of that. Recommendation: an append-only sea grid that grows at its edge, the way Travian Kingdoms grows its map. The map's layout lives as static JSON on R2, and a small separate feed carries the live numbers. Rooms should be event-driven Durable Objects (DOs) with WebSocket hibernation and no server tick. On those assumptions: about $10–15/month at 1k DAU and about $55–145/month at 10k DAU, not counting Supabase. A naive always-on design costs 6–8x more.

KEY FINDINGS
Social structure
1. Animal Crossing (ACNH): up to 8 players on an island [V Nintendo support]. Dream = a snapshot uploaded once a day that others can visit while the owner is offline; nothing changed there is saved [S Nookipedia/GameSpot].
2. Palia: each housing plot is its own instance. A live visit needs the owner present and privacy set to Friends or Anyone. "Home Tours" lets people visit a single-player copy while the owner is offline [S palia.wiki.gg]. The "~25 per map instance" figure is only a player claim [S].
3. Sky: normal "server rooms" are groups of 8 that share nothing with each other. For concerts, rooms were meshed together, up to about 4,000 per instance [V AWS GameTech blog, thatgamecompany]. When instances merge, the game prefers ones with your friends [S Steam forum].
4. Club Penguin: 300 per server. The buddy list showed an icon when a buddy was on your server. Igloos could be visited while the owner was offline, and "Member Igloos" were listed on the map [S fan wiki].
5. Habbo: user rooms are found through the Navigator (categories, search by room or owner name, popular lists). No geography at all [S].
6. Webfishing: 12-player lobbies; the lobby browser is region-locked [S Steam forums/Thunderstore].
7. Roblox: matchmaking drops full servers, scores the rest, and has a "Has Friends" signal [V create.roblox.com]. Developers report a fill bug that creates 1-player servers [S DevForum].
8. Knight Online: each world has 3 sub-servers, but key zones only run on server 1, so everyone crowds there. Albion has hard zone caps and queues, and its developers considered instancing banks and markets. WoW Classic "layering" makes copies of a realm, puts a group in the same layer, and removed layers after launch [S].
9. Minecraft Realms: $7.99/month, host plus 10 online at once [V minecraft.net]. Hay Day neighborhoods: up to 30 members [S].
10. Travian Kingdoms: new players settle in the centre. When a set percentage of settleable tiles is taken, the map grows 10 tiles in every direction [V support.kingdoms.com].
11. FFXIV: houses inactive for 45 days are demolished, with warnings at 30, 35 and 42 days and an 80% refund. Demolition has been paused repeatedly after disasters [S TechRaptor/Kotaku].
12. Wind Waker: the chart is a 7x7 grid of 49 sectors, each with a feature, filled in as you discover it [S Zelda Wiki]. Townscaper: irregular "wonky" grid plus wave function collapse [S Game Developer].
13. Sanalika (Oyun Stüdyosu, 2008): streets made of venues. About 100k players opened cafés within weeks of the venue-running feature in 2010. The game has since shut down [S Webrazzi].

Cost
14. DO paid plan: 1M requests and 400k GB-s included, then $0.15 per million requests and $12.50 per million GB-s. Billed at 128 MB. An idle object that is eligible for hibernation is not billed for duration. Incoming WebSocket messages are billed 20:1; outgoing ones are free [V developers.cloudflare.com].
15. SQLite in DOs: 50M rows written included, then $1 per million. 25B rows read included. 5 GB storage, then $0.20/GB-month [V]. Each index adds one row write per insert [S Lumenize].
16. DO limits: soft limit of 1,000 requests/s per object; 32,768 hibernatable WebSockets per object [V].
17. R2: $0.015/GB-month, Class A $4.50 per million, Class B $0.36 per million. Free tier: 10 GB, 1M Class A, 10M Class B. Zero egress. CDN caching needs a custom domain [V].
18. Workers Paid: $5/month with 10M requests and 30M CPU-ms included. DOs are on the Free plan since April 2025, SQLite-backed only [V].
19. My arithmetic: one DO awake 24/7 = $4.15/month, and one DO-hour = $0.0058. This reproduces Cloudflare's own $416.51 example for 100 always-on DOs [I from V].

Cost model [I]
Assumptions:
- 45 min of play per day.
- Time split: 50% on own island, 20% visiting, 30% in towns.
- Playing alone on your own island opens no socket; edits go in a batched HTTP save once a minute.
- Average 3 people on a visited island and 12 per town channel.
- 4 incoming messages per second per player in live rooms.
- The island is stored as a blob of 1–2 rows.

Estimates:
| Scale | DO-hours | Duration | Requests | Other | Total |
|---|---|---|---|---|---|
| 1k DAU | about 2,100 | at most $7 | about $1.30 | storage, rows and R2 within free allowances | about $10–15 including the $5 base |
| 10k DAU | about 21k | at most $115 (likely much lower, since idle time between messages isn't billed) | about $15 | Workers about $5, R2 $0–5 | about $55–145 |

- Naive design (socket plus setInterval tick on every island): about 133k DO-hours, roughly $770+/month at 10k DAU.
- Map JSON: rebuild each region at most every 5 minutes, and only when something changed. That is under 1M writes a month, so free. CDN cache hits don't touch R2.

RESOURCES (name | kind | price | fit | tag)
- Cloudflare DO pricing, limits and WebSocket hibernation docs | docs | – | core | V
- PartyServer (npm) | open-source library for DO rooms with hibernation | free | room boilerplate | S
- R2 public bucket on a custom domain plus Cache-Control | storage/CDN | see #17 | map, thumbnails, snapshots | V
- Travian Kingdoms "Map expansion" | design reference | – | frontier growth | V
- Roblox matchmaking docs | design reference | – | friend-first fill | V
- AWS blog on Sky's server rooms | design reference | – | small-room model | V
- Three.js InstancedMesh | rendering | free | drawing thousands of map islands | I

RECOMMENDATIONS (Tinyholm world structure)
- Island (1 owner). Starts 32x32, expands to 64x64. One DO per island, awake only when visitors are present or a save arrives. Offline visits load the R2 snapshot read-only (like ACNH Dreams or Palia Home Tours) and wake nothing. The owner's browser renders a 256px thumbnail and an 8x8 height-and-palette summary (about 64 bytes) on save and uploads them. No server-side rendering.
- Cove (neighborhood). 7 islands in a hex "flower" around a static Jetty islet with a mailbox and notice board.
  - Slot assignment order: an inviter's free slot (held 48h), then a cove in a matching timezone band, then the newest open cove.
  - Coordinates never change.
- Archipelago (region). 16 coves, about 112 islands. New archipelagos appear in a spiral at the edge of the map when about 80% of slots are taken (Travian rule). Each surfacing is a "new land rose from the sea" moment on the map.
- Harbor Town. Start with ONE town. Only add a new distinct town every ~10 archipelagos, or when its content is ready.
  - Load is handled by channels ("Tide 1, 2…"), not new towns: cap of 24 per channel, a new channel DO when all are 80% full, friend-first placement.
  - Empty channels cost nothing.
- City (later MMO). One per "Sea" of about 1,000 islands, or once weekly active players pass about 3,000. Dungeons run as one DO per party.
- Sea Chart UI. A Wind Waker-style grid with unrevealed squares in fog.
  - Visiting a square clears its fog on your chart, stored on the client only.
  - Zoom levels: Sea, then Archipelago (islands drawn as instanced voxel impostors from the 64-byte summary), then Cove (thumbnails).
- Live data on the map:
  - Static per-archipelago JSON (about 6 KB gzipped).
  - A live.json from a WorldStats DO, cached 30s at the edge, with online counts per archipelago, town channel populations, events and the honest global counter.
  - Rooms report only join and leave events, never per message.
  - Online dots for friends only.
- Inactive islands:
  - After 14 days: "sleepy" (lights off, light fog).
  - After 60 days: "drifted". Hidden from the map, data kept forever in R2.
  - When a drifted player returns, they choose a slot near friends.
  - Only reuse slots once a cove is crowded. Never demolish anything.

CAUTIONS
- A big pre-built map with few players looks dead. Grow it, and keep crowds together in one town.
- A setInterval tick, or open timers, keeps a DO from hibernating and gets billed around the clock. Keep rooms event-driven.
- Storing one SQLite row per cell, plus indexes, can make row writes the biggest bill at 10k DAU. Store the island as a blob and coalesce writes.
- Ages 13+ in the EU: don't show strangers' online status or exact locations. Builds and thumbnails need reporting and moderation.
- The concurrency ratio, message rates and DO billing between messages are my estimates. Measure them in week one using DO analytics.
- Not verified: Palia, Sky and Habbo room caps; whether FFXIV demolition is currently active; the Supabase cost (excluded).
