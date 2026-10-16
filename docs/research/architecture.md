# Tinyholm: Backend and Realtime Architecture Recommendation

*Research date: 2026-10-16. Author: backend architecture research pass for the Tinyholm solo founder.*

**Evidence tags used throughout**

- **[V]** Verified against a primary or official source (vendor docs, vendor blog, changelog, official status page, or the person's own post). Source linked.
- **[S]** Secondary source: third-party blog, aggregator, press, community forum, or a vendor-competitor page. Plausible, not independently confirmed.
- **[I]** My inference or engineering estimate. Treat these as working assumptions to check with a load test.

**Method note.** WebFetch was unreliable in this environment, so every claim comes from web search result extracts. Several Cloudflare figures came from the official docs pages as indexed by search. Re-check all pricing on the live pages before you commit money. Prices change, and Hetzner changed its prices twice in 2026.

---

## 1. Executive recommendation (10 bullets)

1. **Build the realtime layer on Cloudflare Workers + Durable Objects (DO), with one DO per island.** That DO is both the island's persistent block store and its live party room. Minigames run inside that same DO. Use PartyServer-style hibernation, or the raw Hibernation API, so idle islands cost almost nothing. This fits your shape: thousands of small rooms (4 to 64 players) that should cost zero when empty, scale with no capacity planning, run near the host, and never need a server to be provisioned during a viral spike. **[I]**, based on the pricing and limits in [V] items below.
2. **Keep the simulation logic as pure, shared TypeScript** (movement kinematics, voxel collision, minigame rules). The browser client and the DO run the same modules. Put DO-specific code behind a thin `RoomHost` adapter. This one design choice is your lock-in escape hatch: the same rooms can later run on Colyseus or uWebSockets.js on Hetzner if Cloudflare ever stops fitting. **[I]**
3. **Use WebSockets (binary frames) as the only realtime transport for now.** DOs do not offer WebTransport or UDP. For a cute, non-twitch game, 10 to 20 Hz over WebSocket is fine; slither.io, agar.io and fly.pieter.com all ran this way. WebTransport is now Baseline (Safari 26.4 shipped it in March 2026 [V](https://webkit.org/blog/17862/webkit-features-for-safari-26-4/)), so revisit it only for twitchy dungeon combat. **[I]**
4. **Movement model: client-predicted, trust-but-verify.** In social mode the client owns its own movement and the server sanity-checks it (speed cap, collision, teleports). In minigames the server owns every outcome: eliminations, block destruction, checkpoints, votes, scoring. Remote avatars render about 100 to 200 ms in the past with snapshot interpolation. This is the cheapest route to "feels instant" while still blocking trivial cheats. **[I]**
5. **Persistence: the island DO's built-in SQLite is the source of truth for block diffs,** stored as one row per 16³ chunk (blob), written in batches. Immutable compressed snapshots go to R2 and are served through the CDN to visitors. Supabase (Frankfurt) stays, but only for Auth plus the relational data: profiles, friends, subscriptions, moderation. Never put voxel edits in Postgres, and never put Supabase on the realtime hot path. **[I]**
6. **The island DO is the single writer, which removes most conflicts.** Edits from the owner and friends get a total order and a monotonic version. Clients apply edits optimistically and roll back on rejection. Minigame destruction goes into a throwaway overlay layer that never touches the persistent island. **[I]**
7. **Region strategy: one global deployment and no EU jurisdiction lock.** A DO is placed near the first request that creates it and never moves afterwards. That means near the island owner, which is ideal because the owner hosts the island's parties. Keep PII in Supabase EU and only pseudonymous game state in DOs. **[V]** placement rules [docs](https://developers.cloudflare.com/durable-objects/reference/data-location/); the GDPR stance is **[I]** and should be checked with counsel.
8. **Design so a viral spike degrades, not crashes.** The static client plus client-side seed generation means the game stays playable solo (and offline) even if every backend is down. Visitor reads are CDN-cached R2 snapshots. Kill switches in config degrade the game step by step: read-only islands, then parties off, then queued signups. The only global singletons are sharded. Expect the first breakage under a spike to be Supabase (Auth rate limits, pooler connections), any accidental global DO, and moderation, not the DO room fleet. **[I]**, informed by the [S] incident reports in §6.
9. **Cost: the realtime layer is roughly $5/mo at 1k MAU, about $20 at 10k, about $200 at 100k, and about $1.5k to $2.5k at 1M MAU** (assumptions in §5). DO duration billing (128 MB × wall-clock time while a room ticks) dominates, so stop the tick loop whenever a room is idle. The bigger 1M-MAU line item is **Supabase Auth MAU overage** (about $2.9k/mo at 1M MAU if every MAU signs in) [S]. Plan an exit from Supabase Auth, or limit Auth to registered users, before you reach that scale.
10. **Avoid Hathora (shut down 5 May 2026 [S/V-press](https://insider-gaming.com/stormgate-going-offline-provider-hit-ai-pivot/)) and Supabase Realtime as a game transport.** Supabase Realtime is capped at 500 connections on Pro and 10k without a spend cap, and it is not authoritative [V](https://supabase.com/docs/guides/realtime/limits). Also avoid running Nakama or SpacetimeDB as a solo founder unless you specifically want their models. Colyseus on Hetzner is the credible plan B. Its trade is lower raw cost at large scale for more ops work and weaker spike resilience.

---

## 2. Option comparison

### 2.1 Status check: dead, pivoted, or changed in 2025-2026

| Vendor | Status (Oct 2026) | Evidence |
|---|---|---|
| **Hathora** | **Dead for games.** Announced 4 Mar 2026; game hosting shut down 5 May 2026; the team joined Fireworks AI after an AI pivot. Stormgate went offline because of it. | [S] [PCWorld](https://www.pcworld.com/article/3105695/ai-is-coming-for-your-online-gaming-servers-next.html), [Insider Gaming](https://insider-gaming.com/stormgate-going-offline-provider-hit-ai-pivot/), [TechSpot](https://www.techspot.com/news/111969-stormgate-servers-go-dark-following-ai-focused-hosting.html), [Edgegap migration page](https://edgegap.com/migration/hathora) |
| **Unity Multiplay** | **Ended 31 Mar 2026** (announced Dec 2025). | [S] via [Edgegap](https://edgegap.com/blog/easily-migrate-from-unity-s-matchmaking-to-edgegap-matchmaking-system) |
| **PartyKit** | **Acquired by Cloudflare (Apr 2024).** Its ideas live on as the `partyserver` / `partysocket` libraries on top of plain DOs, now at version 0.5.x. | [V] [Cloudflare blog](https://blog.cloudflare.com/cloudflare-acquires-partykit); [S] [npm/jsDelivr README](https://cdn.jsdelivr.net/npm/partyserver@0.5.6/README.md) |
| **Rivet** | **Broadened** from game-server hosting to general "actors" (Durable-Objects-like), with AI agents now a headline use case. Still usable for games; Apache-2.0 self-host. | [V] [rivet.dev/cloud](https://rivet.dev/cloud/), [docs](https://www.rivet.dev/docs/actors); the pivot reading is [I] |
| **Cloudflare Containers** | **GA 13 Apr 2026** on Workers Paid. No inbound UDP (reported during beta; unconfirmed post-GA). | [V] [changelog](https://developers.cloudflare.com/changelog/post/2026-04-13-containers-sandbox-ga/); UDP [S] [Sliplane](https://sliplane.io/blog/cloudflare-released-containers-everything-you-need-to-know) |
| **SpacetimeDB** | **Active.** 2.0 shipped with new Maincloud pricing and a free tier; v2.10.x by Sep 2026; scaling features (inter-DB messaging, tiered storage) scheduled for 31 Oct 2026; a Maincloud outage occurred 11 Jun 2026. | [V] [2.0 release](https://github.com/clockworklabs/SpacetimeDB/releases/tag/v2.0.1), [Maincloud](https://spacetimedb.com/maincloud); [S] [roadmap](https://runtimewire.com/article/spacetimedb-october-31-scaling-plan-single-thread), [outage tracker](https://pingoru.io/providers/spacetimedb) |
| **Colyseus** | **Active.** 0.17 is stable (auto-reconnect, end-to-end types). 0.16 added StateView and experimental WebTransport. A 0.18 preview with client prediction appears in an SDK index. | [V] [0.17 blog](https://colyseus.io/blog/colyseus-017-is-here/); [S] 0.18 preview via [Haxe lib index](https://lib.haxe.org/p/colyseus/versions/) |
| **Hetzner** | **Two price rises in 2026.** +30-37% on 1 Apr; on 15 Jun, CPX/CCX rose 113-176% for new orders (for example CPX22 went from €7.99 to €19.49 in DE/FI). | [V] [Hetzner docs](https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/); [S] [Northflank](https://northflank.com/blog/hetzner-cloud-server-price-increases) |
| **geckos.io** | **Alive but small** (last push about Mar 2026 per an aggregator; built on node-datachannel). | [S] [GitTrend](https://gittrend.io/repo/geckosio/geckos.io) |

### 2.2 Main comparison table

Legend: Ops = operational burden for a solo developer. Cost = realtime layer at about 100k MAU / about 1.2k peak CCU (§5 assumptions).

| Option | Transport / latency model | Authoritative server? | Scaling model | Pricing at our scale | EU / data residency | Lock-in | Ops (solo) | Maturity | Verdict |
|---|---|---|---|---|---|---|---|---|---|
| **Cloudflare Durable Objects** (+ PartyServer) | WebSocket (TCP) to a single-threaded actor placed near the creator; no UDP or WebTransport **[I/S]** | Yes: arbitrary JS/TS per room; 30 s CPU per invocation by default, raisable to 5 min [V](https://developers.cloudflare.com/durable-objects/platform/limits) | One object per room; effectively unlimited objects; up to 32,768 hibernatable WebSockets per object; roughly 500-1,000 simple req/s per object [V](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/) | $5/mo base; requests $0.15/M (incoming WS messages billed 20:1, outgoing free); duration $12.50/M GB-s at 128 MB; **no egress fees** [V](https://developers.cloudflare.com/durable-objects/platform/pricing/). About $200/mo at 100k MAU **[I]** | `jurisdiction("eu")` available; location hints (weur, eeur, enam, wnam, apac, apac-ne, apac-se, oc) [V](https://developers.cloudflare.com/durable-objects/reference/data-location/) | High (DO API), mitigated by a portable sim core | **Lowest**: no servers, no autoscaling setup | DOs GA since 2022; SQLite DOs since 2024-25; outages in Jun 2025 and Nov 2025 | **Recommended** |
| **Colyseus self-hosted** (Hetzner / Fly) | WebSocket; experimental WebTransport (0.16+) [V](https://colyseus.io/blog/colyseus-017-is-here/) | Yes, a full framework (rooms, state sync, reconnection) | Processes plus Redis presence/driver plus a load balancer [V](https://docs.colyseus.io/scalability); 1-2k CCU per small vCPU for simple games (vendor rule of thumb) [V](https://docs.colyseus.io/faq) | Hardware only. After the 2026 Hetzner increases, a few dedicated boxes run roughly €300-1,000/mo at 1M MAU **[I]** | You choose: Hetzner DE/FI is EU | Low (MIT, portable) | **High**: provisioning, TLS, Redis, deploys, regions, spike capacity | Mature (10+ years) | **Plan B / escape hatch** |
| **Colyseus Cloud** | Same as above; 32 regions advertised | Yes | Managed instances; **auto-scaling not available**, upgrades are manual [V](https://docs.colyseus.io/cloud/compute-plans) | From $15/mo; no CCU limits; no free tier [V](https://colyseus.io/pricing/) | Frankfurt region (indie/dev tier in older docs) [S] | Medium | Medium | Medium | Good if you go with Colyseus |
| **Plain Node + uWebSockets.js** on Hetzner/Fly | WebSocket; very high connection density [S](https://evilmartians.com/chronicles/choose-your-fighter-benchmarking-5-websocket-servers-for-nodejs) | Yes, but you build everything yourself | You build room routing, presence and LB | Cheapest at large scale. Fly egress $0.02/GB EU [V](https://fly.io/pricing.md) | You choose | None | **Highest** | Library mature; stack is DIY | Only if you outgrow DOs |
| **Supabase Realtime** (broadcast / presence) | WebSocket via the Supabase Realtime cluster | **No** (pub/sub relay; no server logic per room) | Project-wide caps: Pro 500 connections / 500 msg/s; 10k connections / 2,500 msg/s without a spend cap [V](https://supabase.com/docs/guides/realtime/limits) | 5M messages included, then $2.50/M [V](https://supabase.com/docs/guides/realtime/pricing). A 20 Hz game blows through this fast **[I]** | Project region (Frankfurt available) | Medium | Low | Mature for app realtime, **not for games** | **Reject** for gameplay; acceptable for admin dashboards |
| **Nakama** (Heroic Labs) | WebSocket (rUDP for native) | Yes (Go/Lua/TS runtime matches) | Cluster (enterprise) or single node + CockroachDB/Postgres | Open source Apache-2.0; Heroic Cloud is quote/CPU-based; AWS Marketplace lists about $13.33/day for Nakama CPU [S](https://heroiclabs.com/pricing) | Self-host anywhere | Medium | High (Go service plus DB) | Very mature | Overkill: social and matchmaking you don't need yet, plus ops |
| **SpacetimeDB** | WebSocket to a DB-as-server; subscriptions | Yes (reducers in Rust/C#/TS) | A module is single-instance-ordered; horizontal scaling features land Oct 2026 [S](https://runtimewire.com/article/spacetimedb-october-31-scaling-plan-single-thread) | Free 2,500 TeV/mo; Pro $25/mo; energy-based [S](https://gist.github.com/rfi36056/ce73f14b8909534958c881d541f9b37c) / [V](https://spacetimedb.com/maincloud) | Maincloud region unclear; self-host possible (BSL) | **Very high** (a new programming model) | Medium | Young; BitCraft is the flagship | Interesting for cities later; too risky as the core |
| **Rivet** (Actors) | WebSocket / HTTP; TCP/UDP containers | Yes (actors, DO-like) | Actors sleep when idle; awake actor-hours billed [V](https://rivet.dev/cloud/) | Free 100k awake actor-hours; Hobby from $20/mo + usage [V](https://rivet.dev/cloud/) | Self-host Apache-2.0 [V](https://www.rivet.dev/docs/self-hosting/) | Low-medium (open source) | Medium | Young; strategy shifting toward AI agents | Credible DO-alternative to watch |
| **Edgegap** | Container orchestration, 615+ locations; WebSocket/WebTransport via your server | Yes (any binary) | Session-based containers; matchmaker | About $0.00115 per vCPU-min (about $0.069/vCPU-h, 2025), egress $0.10/GB [V](https://edgegap.com/blog/announcement-offering-changes-for-2025) | Global, including EU | Medium | Medium (you still build the server) | Mature for session games | Fits **dungeons/minigame matches** later, not persistent islands |
| **Photon (Fusion / Realtime)** | Photon cloud relay; WebGL supported | Fusion: host/server modes, Unity-centric | CCU tiers | Free 100 CCU; about $125/500 CCU, $250/1k CCU [S](https://crux.supercraft.host/blog/photon-fusion-pricing-2026/) / [V free tier](https://blog.photonengine.com/?p=5466) | EU region available | **High** (Unity/C# SDK) | Low | Very mature | **Wrong stack** (Three.js/TS) |
| **geckos.io** | WebRTC DataChannel (UDP-like, unordered) from Node | Yes (you build it) | Single process; DIY | Hardware cost | You choose | Low | High; WebRTC NAT and TURN pain | Small project | Not worth the complexity for a cute game |
| **Hathora** | n/a | n/a | n/a | n/a | n/a | n/a | n/a | **Shut down** | **Dead** |

### 2.3 Why Durable Objects win for *this* product (the big picture)

Your workload has a shape most hosts aren't built for:

- **Very many small, mostly idle, persistent rooms.** There's one island per player, and nearly all of them sit empty almost all the time. A DO costs nothing while hibernated or evicted, and its SQLite storage sits inside the room. A dedicated-server host (Colyseus, Edgegap) either pays for idle capacity or has to load and save island state on every session. **[I]**
- **Spiky, unpredictable demand from X/Twitter virality.** DOs need no capacity planning: each new island room is just a new object. On Hetzner you'd be scrambling to provision boxes, and Colyseus Cloud has no auto-scaling [V](https://docs.colyseus.io/cloud/compute-plans). **[I]**
- **No egress fees.** A 64-player room pushes about 3.3 GB/hour (§4.3). On Cloudflare Workers that's free [S](https://makerkit.dev/pricing-calculator/cloudflare); on Edgegap it's $0.10/GB. **[V/I]**
- **Solo founder.** Zero servers to patch, one deploy command, and the same vendor as your static hosting and CDN.

Where DOs are weak, and how the design copes with each weakness:

| Weakness | Mitigation |
|---|---|
| WebSocket only (TCP head-of-line blocking on lossy mobile links) | Low tick rates (10-20 Hz), small packets, interpolation buffer sized for jitter; casual genre **[I]** |
| Single thread per room (roughly 500-1,000 req/s guidance [V](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/)) | Cap rooms at 64; batch client inputs to 10 msg/s in big rooms; load test 64 bots per DO **[I]** |
| Code deploys restart objects and drop sockets (behaviour widely reported, not confirmed in an official page in this research) **[S/I]** | Seamless auto-reconnect with resume tokens; checkpoint minigame phase; deploy off-peak |
| Vendor outages (Jun 2025: SQLite DOs unavailable for 2h28m [V](https://blog.cloudflare.com/cloudflare-service-outage-june-12-2025/); Nov 2025: core proxy 5xx for about 5.5 h [S](https://www.ilert.com/postmortems/cloudflare-global-outage-nov-2025)) | Offline-capable client; local edit queue in IndexedDB; status banner |
| Lock-in | Portable sim core; R2 snapshots double as an export format; Postgres holds the account graph |
| Duration billed at 128 MB while a room ticks [V](https://developers.cloudflare.com/durable-objects/platform/pricing/) | Stop the tick loop when the room is idle or has a single player; `setInterval` blocks hibernation [V](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/) |

---

## 3. How comparable browser games are built (lessons)

Public architecture detail on these games is scarce. Most studios never publish it.

| Game | What is known | Tag | Lesson for Tinyholm |
|---|---|---|---|
| **bloxd.io** (voxel, TS/JS) | Small team; 8M+ monthly players and 17k+ peak CCU (2025 interview); later third-party claims of 33k peak. The founder credits JS/TS for web reach. Infrastructure not disclosed. | [S] [London Issue](https://londonissue.co.uk/2025/06/12/bloxd-founder-arthur-baker-discusses-uk-gaming-industry-with-andy-ross-from-studio-vision-podcast/), [Medium](https://medium.com/@GamingArchivist/bloxd-io-the-minecraft-inspired-io-game-with-over-461-million-plays-a7c32315a87c) | A TS voxel game with minigames can reach tens of thousands of CCU with a small team. Distribution through portals (CrazyGames) drove its growth. |
| **fly.pieter.com** (Three.js, solo) | Launched with a Python `websockets` server broadcasting all player positions **every 100 ms (10 Hz)**, code mostly AI-written; later reports mention PeerJS. | [V] [levelsio on X](https://x.com/levelsio/status/1894429987006288259); [S] [review](https://www.aiapps.com/items/fly-pieter/) | 10 Hz broadcast plus interpolation is enough for "casual and fun" and went viral. Naive full broadcast is O(N²) and caused well-publicised lag at peak (anecdotal) **[I]**: use rooms and interest management from day one. |
| **slither.io** | The developer said the hard part was making each server stable at **600 players**; chose WebSockets because they were stable enough for HTML5. Many capped servers. | [S] [PocketGamer interview](https://www.pocketgamer.com/articles/070063/interview-the-future-of-slither-io-and-tips-direct-from-the-developer/) | Shard into many capped instances; WebSockets are fine for .io-scale realtime. |
| **agar.io** | The creator reportedly said a 1-core server handled about 190 players; tick-based loop (50 ms in private-server configs). | [S] [freeCodeCamp](https://www.freecodecamp.org/news/an-embarrassing-tale-why-my-server-could-only-handle-10-players-3b83b6fa8136/) | Serialize each snapshot once and send the same bytes to many clients; avoid per-client JSON building. |
| **Krunker.io** | Acquired by FRVR in May 2022. Docs describe global servers with built-in client-server messaging; a "30-60 Hz" tick claim is unsourced. | [V] [GameDeveloper](https://www.gamedeveloper.com/press-release/frvr-acquires-popular-free-to-play-shooter-krunkerio); tick [S-weak] | Shooters need 30-60 Hz plus lag compensation. Tinyholm does not; don't copy shooter netcode. |
| **Voxiom.io, Smash Karts** | No public infrastructure details found (Smash Karts' Photon use unconfirmed). | — | — |
| **Minecraft Classic (web)** | Invite link for up to 9 friends; Microsoft account required; implementation not public. | [S] [Sportskeeda](https://www.sportskeeda.com/minecraft/news-how-play-minecraft-classic-friends) | Invite-link parties capped at a single-digit size are a proven web pattern, matching your free 4-player tier. |
| **Habbo** (and Sanalika-style worlds) | Original server ran on Sulake's Java FUSE platform. Community emulators (Kepler: Java/Netty) model the world as **rooms**, each an independent unit with its own users and items. | [S] [Ars Electronica archive](https://webarchive.ars.electronica.art/en/archives/prix_archive/prix_projekt.asp%3FiProjectID=12433.html), [Kepler](https://github-redirect.dependabot.com/Quackster/Kepler) | "Room = unit of scale" has run social worlds for 20 years. Island-as-room plus city shards is the same model. |
| **Cloudflare demos** (Durable World 3D, multiplayer Doom) | DO plus WebSocket position sync. Cloudflare admitted the Doom demo handled abrupt disconnects poorly. | [S] [community](https://community.cloudflare.com/t/durable-world-a-3d-multiplayer-world/589856), [blog](https://blog.cloudflare.com/doom-multiplayer-workers/) | Reconnect and resume must be designed in from day one. |
| **Stormgate** (Hathora customer) | Went offline when Hathora shut down; patched for offline play. | [S] [Insider Gaming](https://insider-gaming.com/stormgate-going-offline-provider-hit-ai-pivot/) | Vendor death is a real risk. Keep the sim portable and the data exportable. |

---

## 4. Recommended architecture

### 4.1 Component diagram

```mermaid
flowchart LR
  subgraph Client["Browser client (Vite + TS + Three.js)"]
    GEN["Seed island generator<br/>(client-side)"]
    SIM["Shared sim core<br/>(movement, voxel collision,<br/>minigame rules)"]
    NET["Net layer<br/>binary codec, interpolation,<br/>prediction, reconnect"]
    IDB[("IndexedDB<br/>offline edit queue,<br/>snapshot cache")]
  end

  subgraph CF["Cloudflare (global)"]
    STATIC["Workers static assets / Pages<br/>(game bundle, immutable)"]
    API["API Worker<br/>JWT verify (JWKS), rate limit,<br/>room tickets, Paddle webhooks"]
    CDN["CDN cache"]
    R2[("R2: island snapshots<br/>islands/{id}/v{n}.bin (immutable)")]
    subgraph DOs["Durable Objects"]
      ISL["IslandDO (1 per island)<br/>SQLite chunk diffs + live party room<br/>+ minigame runtime"]
      USR["UserDO (1 per user)<br/>presence, invites, friend fan-out"]
      CITYDIR["CityDirectoryDO (per region)<br/>shard assignment (later)"]
      CITY["CityShardDO (N per city, later)<br/>AOI grid, 60-80 players"]
      DUN["DungeonDO (per instance, later)"]
    end
    CFG["Config / kill switches<br/>(KV or static JSON)"]
  end

  subgraph SB["Supabase (eu-central-1 Frankfurt)"]
    AUTH["Supabase Auth<br/>(asymmetric JWT, JWKS)"]
    PG[("Postgres<br/>profiles, islands index,<br/>friends, subscriptions,<br/>reports, bans")]
  end

  PADDLE["Paddle (billing)"]

  Client -->|HTTPS| STATIC
  Client -->|login| AUTH
  NET -->|HTTPS REST| API
  NET -->|"WSS (room)"| ISL
  NET -->|"WSS (presence)"| USR
  Client -->|GET snapshot| CDN --> R2
  API --> ISL
  API --> USR
  API -->|service role, pooled| PG
  API --> CFG
  ISL -->|"snapshot export (debounced)"| R2
  ISL -->|"version bump (via API Worker / queue)"| PG
  USR <-->|RPC presence fan-out| USR
  USR -->|"friend list (cached)"| PG
  PADDLE -->|webhook| API
  CITYDIR --> CITY
  NET -.->|"WSS (later)"| CITY
  NET -.->|"WSS (later)"| DUN
```

### 4.2 Responsibilities

| Component | Owns | Hot path? | Notes |
|---|---|---|---|
| Static client (Workers static assets or Pages) | Game bundle, art, procgen | Yes (download) | Pages still works. Cloudflare's own docs now steer new full-stack projects to Workers static assets, so start there [V](https://developers.cloudflare.com/workers/static-assets/migrate-from-pages/). Static asset requests are free [S](https://www.morphllm.com/comparisons/cloudflare-pages-vs-workers). |
| API Worker | Auth verification, room tickets, REST (island metadata, friends), rate limits, Paddle webhooks | Yes | Verifies Supabase JWTs locally against the cached JWKS (asymmetric keys are the default for new projects since 1 Oct 2025 [V](https://supabase.com/changelog/29289-supabase-auth-asymmetric-keys-support-in-2025)). Uses the Workers Rate Limiting binding (per-location counters) [V](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/). |
| IslandDO | Island block diffs (SQLite), live room, minigames, edit permissions | Yes | Addressed with `idFromName(islandId)`, so it is placed near its first requester (the owner) and stays there [V](https://developers.cloudflare.com/durable-objects/reference/data-location/). |
| UserDO | Online presence, party invites, notifications, a cached friend list | Light | One hibernating WebSocket per online user; wakes only on events. |
| Supabase Postgres | Accounts, social graph, subscription state, moderation, island index (owner, seed, visibility, snapshot version) | **No** (cold path only) | Accessed only by the API Worker and DOs on cold paths, through the pooler or Hyperdrive. |
| R2 + CDN | Immutable island snapshots for visitors | Yes (reads) | $0.015/GB-month; Class A $4.50/M; Class B $0.36/M; free egress [S-docs mirror](https://60eb615a.previews.developers.cloudflare.com/r2/pricing/index.md). |

---

## 5. Zoom-in details

### 5.1 Room lifecycle (IslandDO)

```
            ┌─────────── no sockets, evicted ───────────┐
            ▼                                            │
 [COLD] --first join--> [WARM: loading] --> [SOLO] --2nd player--> [LIVE: ticking]
   ▲                       (lazy SQLite)       │  ▲                     │
   │                                           │  └─ <2 players / idle ─┘
   └── alarm: flush + snapshot export ◄── [DRAINING] ◄── last socket closes
```

1. **Ticket.** The client calls `POST /api/islands/:id/join` with its Supabase JWT. The API Worker verifies the JWT (cached JWKS). It then checks visibility and friendship (cached; falls back to Postgres) and whether the user is banned. It returns a **60 s HMAC-signed room ticket**: `{uid, islandId, role: owner|friend|guest, hostPlan, exp}`. The ticket keeps DOs from ever calling Supabase on connect. **[I]**
2. **Connect.** The client opens `wss://rt.tinyholm.com/island/:id?t=<ticket>`. The Worker forwards the upgrade to `env.ISLAND.idFromName(id)`. The DO verifies the ticket and enforces capacity: the free host cap is 4, the subscriber cap 32 or 64 (from `hostPlan` in the owner's ticket or meta). It then calls `ctx.acceptWebSocket(ws, [uid])` and stores `{uid, slot, role}` with `serializeAttachment` so the socket survives hibernation **[V-docs pattern](https://developers.cloudflare.com/durable-objects/api/state/)**. Use `newUniqueId` only for ephemeral instances (dungeons, city shards), because `idFromName` costs a one-time global uniqueness check of up to a few hundred ms on first use [V](https://9d2efef1.previews.developers.cloudflare.com/durable-objects/api/namespace/index.md).
3. **Warm.** The DO lazily loads `meta` and all `chunks` rows into memory (an island is small; see §5.4) and sends `WELCOME` with the island version plus the diffs the client lacks. The client sends its `knownVersion`, which comes from the CDN snapshot it already loaded.
4. **Solo → Live.** With one socket the room is event-driven: no tick loop, and the object can hibernate between edits. When a second player joins, the room starts a `setInterval` tick (10 Hz social, 20 Hz minigame). While the interval is alive the DO cannot hibernate, so duration is billed [V](https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/).
5. **Idle optimisation.** If no input arrives for 3 s (everyone AFK or chatting), the room stops the interval and switches to event-driven relay. The next input restarts it. This saves duration cost in long chat sessions. **[I]**
6. **Leave and reconnect.** On `webSocketClose` the room reserves the player's slot and avatar for 30 s. The client reconnects with exponential backoff plus jitter (0.25, 0.5, 1, 2, 4 s, then a cap) and sends `HELLO{resumeToken, lastAckTick}`. If the host leaves, the room keeps running for 60 s, then sends `HOST_LEFT` and returns guests to their own islands. Alternatively, a host setting lets friends stay in build mode. **[I]**
7. **Draining.** When the last socket closes: flush dirty chunks (a synchronous SQLite transaction), set an **alarm at +60 s**, and let the object hibernate. In `alarm()`, if the version changed since the last export, build the snapshot, `PUT` it to R2 as `islands/{id}/v{version}.bin`, then notify the API Worker (or a Queue) to update `islands.snapshot_version` in Postgres. Debounce exports to at most one every 5 min per island. **[I]**
8. **Deploys and runtime restarts.** Assume any deploy drops every socket (behaviour widely reported; Cloudflare's Oct 2026 change reportedly extends draining for *runtime* updates to 20 min but not your own deploys [S](https://vpsranking.com/news/serverless/serverless-2026-10-12-cloudflare-runtime-update-grace-period/)). Hence: (a) clients auto-reconnect in under 2 s; (b) persist the minigame phase and scores to SQLite at every phase change, so a restart resumes at the round boundary ("round restarted" toast); (c) `PROTO_VERSION` in `HELLO`, and the server answers `UPGRADE_REQUIRED` so old tabs reload.
9. **Keepalive.** Use `setWebSocketAutoResponse("ping","pong")` for client heartbeats. Auto-responses do not wake the object or add duration [V](https://developers.cloudflare.com/durable-objects/platform/pricing/). Heartbeat every 20-30 s to stay under the edge idle timeout (about 100 s per a third-party source; unverified) [S](https://websocket.org/guides/infrastructure/cloudflare/).

### 5.2 Message protocol

**Transport:** one binary WebSocket per room (ArrayBuffer frames), plus one low-traffic WebSocket to UserDO for presence and invites. Use two sockets because a socket terminates in exactly one DO. Proxying through a Worker would keep the Worker alive and billing. **[I]**

**Encoding:** hand-rolled `DataView` codec, little-endian, about 3 KB of client code, generated from a single `protocol.ts` schema shared by client and server. Hot-path messages are fixed binary layouts. Cold-path messages (chat, lobby config, votes) use the same envelope with a UTF-8 or MessagePack body, so you don't hand-pack strings. Skip Protobuf or FlatBuffers: the bundle cost isn't worth it at this message count. **[I]**

**Envelope:** `u8 type | payload`. One WebSocket frame can carry several messages (`u8 type | u16 len | payload ...`) to batch per tick.

**Quantisation:** positions as `int16` in units of 1/32 block, a ±1,024-block range (islands and cities fit). Yaw as `u8` (1.4° steps). Velocity is not sent (the client derives it). Animation state `u4` plus flags `u4`. Entity id is a `u8` room slot (≤64; cities use `u16`).

| Dir | Type | Payload (bytes) | Rate | Reliability notes |
|---|---|---|---|---|
| C→S | `HELLO` | protoVer u16, ticket/resume token, knownIslandVersion u32, lastAckTick u32 | once | — |
| C→S | `INPUT` | seq u16, clientTick u32, pos 3×i16, yaw u8, anim/flags u8, buttons u8 (≈14 B); in big rooms, 2 inputs per frame | 10-20 Hz while moving, 2 Hz idle | Latest wins; the server validates |
| C→S | `EDIT` | seq u16, x/y/z 3×i16, blockId u16, op u8 (≈11 B) | ≤10/s (rate-limited) | Acked by version |
| C→S | `CHAT` / `EMOTE` | utf8 ≤200 chars / emoteId u8 | user-driven, ≤1/s chat | Server filters |
| C→S | `MG_ACTION` | game-specific (dig target, vote, tag) | event | Validated by the minigame |
| C→S | `PING` | t u32 | 1/s first 5 s, then via auto-response | RTT and clock-offset estimate |
| S→C | `WELCOME` | slot u8, serverTick u32, roster, island diffs since knownVersion, room phase | once | — |
| S→C | `SNAPSHOT` | serverTick u32, ackInputSeq u16, count u8, [slot u8, pos 6, yaw 1, anim 1, flags 1] × movers (≈10 B each) | 10 Hz social / 20 Hz minigame | Serialize once per tick and send the same buffer to all (per-client only for hide-and-seek AOI) |
| S→C | `CORRECTION` | pos, vel, tick | rare | Only when the server rejects a client position |
| S→C | `EDITS` | fromVersion u32, n, [x,y,z,blockId] | as they happen (batched per tick) | Ordered by version |
| S→C | `EDIT_REJECT` | seq u16, authoritative cell | rare | Client rolls back |
| S→C | `JOIN` / `LEAVE` / `CHAT` / `EMOTE` | … | event | — |
| S→C | `MG_STATE` | phase u8, timer u16, scores, game delta blob | on change plus 2 Hz | — |
| S→C | `NOTICE` | code u8 (`DRAIN`, `UPGRADE_REQUIRED`, `READ_ONLY`, `ROOM_FULL`, `KICKED`) | event | Kill switches surface here |

**Clock sync:** the client estimates `serverTick` from `PING` RTT/2 (NTP-style, keeping the minimum-RTT sample). The render time for remote entities is `serverTimeEstimate − interpDelay`. **[I]**

### 5.3 Tick, interpolation and bandwidth math

**Tick choices** **[I]**:

| Mode | Server sim | Snapshot send | Remote interpolation delay | Own avatar |
|---|---|---|---|---|
| Social / visit / party | event + 10 Hz | 10 Hz | ~200 ms (2 intervals) + jitter, adaptive 150-300 ms | Client-authoritative, server-validated |
| Minigame (≤32) | 20 Hz | 20 Hz | ~100 ms (2 intervals), adaptive | Predicted; server reconciles (sends a `CORRECTION` if the error exceeds 0.5 block) |
| Minigame (33-64) | 20 Hz | 15-20 Hz | ~120 ms | Same; inputs batched to 10 msg/s |
| City shard (later) | 10 Hz | AOI-prioritised: near 10 Hz, far 2-3 Hz | ~200 ms | Client-authoritative, validated |

Rationale: buffered interpolation trades latency for smoothness [S](https://docs.unity3d.com/Packages/com.unity.netcode@1.8/manual/interpolation.html). Walking avatars in a cute game hide 200 ms easily. Your own avatar is never delayed. fly.pieter.com went viral on 10 Hz [V](https://x.com/levelsio/status/1894429987006288259).

**Per-packet overhead assumption:** TCP/IPv4 40 B + TLS record ~22-29 B + WS header 2-4 B ≈ **~70-80 B** (TCP ACKs and IPv6 add more). Payload: 6 B header + 10 B per moving entity. **[I]**

**Downstream per client** = rate × (80 + 6 + 10·N), where N = movers (worst case: everyone moving).

| Players in room (N) | 10 Hz social | 20 Hz minigame | Room total egress @20 Hz (N clients) | Per room-hour @20 Hz |
|---|---|---|---|---|
| 4 | 1.3 KB/s (10 kbps) | 2.5 KB/s (20 kbps) | 10 KB/s | 36 MB |
| 8 | 1.7 KB/s (13 kbps) | 3.3 KB/s (26 kbps) | 26 KB/s | 95 MB |
| 32 | 4.1 KB/s (33 kbps) | 8.1 KB/s (65 kbps) | 259 KB/s (2.1 Mbps) | 0.93 GB |
| 64 | 7.3 KB/s (58 kbps) | 14.5 KB/s (116 kbps) | 927 KB/s (7.4 Mbps) | 3.3 GB |

**Upstream per client:** 20 Hz × (80 + 14) ≈ 1.9 KB/s (15 kbps); in batched mode, 10 Hz × (80 + 28) ≈ 1.1 KB/s.

**Takeaways** **[I]**:
- Bandwidth is a non-issue even on 3G (64-player minigame is about 116 kbps down). On Cloudflare, server egress is free; on Edgegap a 64-player hour would cost about $0.33.
- **The DO limit that bites first is message rate, not bandwidth.** 64 players × 20 inputs/s is 1,280 inbound msg/s plus 20 broadcasts × 64 sends. Cloudflare's guidance is roughly 1,000 req/s for simple work per object [V](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/). Batch inputs (two samples per message, so 10 msg/s per client, about 640 msg/s), avoid per-message storage writes, and **load test 64 bots in one DO before selling the 64-player tier.** Sell 32 first if the test is marginal.
- Billing for a 64-player room: 640 msg/s ÷ 20 = 32 billable req/s ≈ 115k req/h ≈ **$0.017/h**, plus duration 0.125 GB × 3,600 s = 450 GB-s ≈ **$0.0056/h**. Fractions of a cent per party-hour.

### 5.4 Persistence schema sketch

**Island size assumption:** 128×128×64 blocks gives at most 8×8×4 = 256 chunks of 16³. Diffs are sparse; a typical edited island is 5-50 KB compressed. **[I]**

**IslandDO SQLite** (SQLite-backed DO; storage up to 10 GB per object on Paid [V](https://developers.cloudflare.com/durable-objects/platform/limits)):

```sql
CREATE TABLE meta (k TEXT PRIMARY KEY, v BLOB) WITHOUT ROWID;
-- island_id, owner_id, seed, gen_version, version (u32), build_policy, host_plan, last_export_version

CREATE TABLE chunks (
  cx INTEGER, cy INTEGER, cz INTEGER,
  version INTEGER NOT NULL,        -- island version at last write
  data BLOB NOT NULL,              -- sparse diff: varint count, then (u16 localIndex, u16 blockId)*; or palette+RLE when dense
  PRIMARY KEY (cx, cy, cz)
) WITHOUT ROWID;                    -- no secondary indexes: every index costs extra row writes

CREATE TABLE edit_log (             -- ring buffer for griefing rollback / undo (keep last ~5k or 7 days)
  version INTEGER PRIMARY KEY,
  ts INTEGER, actor TEXT,
  payload BLOB                      -- packed edits (cell, old, new)
);

CREATE TABLE acl (uid TEXT PRIMARY KEY, role INTEGER) WITHOUT ROWID; -- co-builders, bans from this island
CREATE TABLE mg_checkpoint (k TEXT PRIMARY KEY, v BLOB) WITHOUT ROWID; -- minigame phase checkpoint for restarts
```

Billing reality check: SQLite DOs bill **$1.00 per million rows written** beyond 50M/month, and **every index adds row writes** [V](https://developers.cloudflare.com/durable-objects/platform/pricing) / [S](https://lumenize.com/blog/do-sqlite-write-costs/). Writing one row per *edit* would cost about $1.8k/mo at 1M MAU. Writing one row per *dirty chunk per flush* (flush every 3-5 s while editing, on room close, and on eviction risk) costs about 10× less. Skip edit_log in solo mode, or pack it per flush.

**Postgres (Supabase, Frankfurt)**: relational and low write rate only:

```sql
profiles(user_id uuid PK REFERENCES auth.users, handle citext UNIQUE, display_name text,
         avatar jsonb, created_at timestamptz, is_guest bool)
islands(island_id uuid PK, owner_id uuid UNIQUE REFERENCES profiles, seed bigint,
        gen_version int, name text, visibility text CHECK (visibility IN ('private','friends','public')),
        snapshot_version int, updated_at timestamptz)
friendships(user_lo uuid, user_hi uuid, status text, created_at timestamptz,
        PRIMARY KEY (user_lo, user_hi))                       -- user_lo < user_hi
friend_requests(from_id uuid, to_id uuid, created_at timestamptz, PRIMARY KEY (from_id, to_id))
subscriptions(user_id uuid PK, paddle_subscription_id text UNIQUE, status text,
        tier text, current_period_end timestamptz, updated_at timestamptz)
reports(id bigserial PK, reporter uuid, target uuid, island_id uuid, kind text, payload jsonb, created_at timestamptz)
bans(user_id uuid PK, reason text, until timestamptz)
```

RLS: clients get read access to their own rows and friends' public profile fields. All writes go through the API Worker (service role). Paddle webhooks land in the API Worker, which verifies the signature, upserts `subscriptions`, then pokes the user's IslandDO to refresh `host_plan`.

**Comparison of storage options for block diffs**

| Option | Fit | Why |
|---|---|---|
| **DO SQLite, chunk-blob rows** | **Chosen** | Zero-latency local reads inside the room; single writer; transactional; cheap at chunk granularity; no separate service in the hot path |
| Postgres rows per block | Poor | Row explosion; vacuum and IO pressure; pooler limits under spikes |
| Postgres JSONB blob per island | OK for small scale | Whole-blob rewrite per save; contention; puts Supabase on the hot path |
| R2 only (object per island) | For snapshots only | No partial updates; Class A $4.50/M writes; eventual-consistency semantics |
| KV | No | Eventually consistent (about 60 s); writes are expensive; a forum report says KV write propagation broke multiplayer coordination [S](https://news.ycombinator.com/item?id=25084470) |
| D1 | Possible alternative to Postgres for metadata | Each DB is a single-threaded DO capped at 10 GB [V](https://developers.cloudflare.com/d1/reference/faq); not for voxels |

**CDN snapshot flow for visitors:**
1. `GET /api/islands/:id` returns `{seed, genVersion, snapshotVersion, live: bool, visibility}`, edge-cached for 15-30 s (private islands bypass the cache and require auth).
2. `GET https://cdn.tinyholm.com/islands/{id}/v{snapshotVersion}.bin` serves an immutable object with `Cache-Control: public, max-age=31536000, immutable`, so popular islands are served from the CDN and never wake a DO. Private or friends-only islands use a short-lived signed URL or a Worker check before R2 (still edge-cacheable with a cache key that includes the authorisation class). **[I]**
3. Generate from the seed, apply the snapshot, render. If `live`, connect to the IslandDO with `knownVersion = snapshotVersion` to catch up and see the party.

**Conflict handling** **[I]**:
- **Online edits:** the IslandDO serializes all edits, so there are no true concurrent writes. The client applies an edit optimistically with `seq`. The server checks permission (build policy: owner-only / friends / everyone in party / minigame overlay), rate limit, and reach (distance from the player's validated position). It then appends the edit at `version+1` and broadcasts `EDITS`. If rejected, it sends `EDIT_REJECT` with the true cell, and the client reverts.
- **Same cell from two players within one tick:** server arrival order wins; the loser gets the authoritative cell in the next `EDITS`.
- **Offline or solo edits** (made while disconnected or during an outage): queued in IndexedDB as `{baseVersion, edits[]}`. On reconnect, the server applies each edit unless that cell's last-modified version is greater than `baseVersion` and the modifier is someone else; such cells are returned as conflicts and the server wins. The owner's own offline edits always win over their own older edits.
- **Minigame edits** never touch persistence. They go into a copy-on-write **overlay layer** (`Map<cellIndex, blockId>`) that is discarded on round end. Spleef can blow up the floor of a cherished island harmlessly.
- **Griefing:** the `edit_log` ring buffer lets the owner "undo party changes since T". Friends' builds can also be staged as a "pending" layer that the owner accepts (optional and later).

### 5.5 Minigame server framework (how a minigame plugs into a party room)

**Room phases (state machine in IslandDO):** `SOCIAL → LOBBY (host picks game + config, players ready up) → COUNTDOWN (3 s, server tick-synchronised start) → PLAYING → RESULTS (8 s) → SOCIAL`. Late joiners spectate. Players who drop keep their slot for 30 s.

**Plug-in contract (shared TS module; the server runs it authoritatively, the client runs it for prediction and UI):**

```ts
export interface MinigameDef<Cfg, S> {
  id: 'spleef' | 'parkour' | 'buildbattle' | 'hideseek' | 'lava' | string;
  minPlayers: number; maxPlayers: number;
  defaultConfig: Cfg;
  arena(island: IslandView, cfg: Cfg): ArenaSpec;          // chooses/clears a flat area; builds the arena in the overlay layer
  setup(ctx: MgCtx, cfg: Cfg, players: PlayerRef[]): S;    // seeded RNG from ctx.rng (server seed broadcast)
  onInput(ctx: MgCtx, s: S, p: PlayerRef, inp: InputFrame): void;       // after generic movement validation
  onAction(ctx: MgCtx, s: S, p: PlayerRef, a: MgAction): ActionResult;  // dig, tag, vote... must validate itself
  onBlockEdit?(ctx: MgCtx, s: S, p: PlayerRef, e: Edit): 'allow' | 'deny';
  tick(ctx: MgCtx, s: S, dt: number): void;                // fixed 20 Hz
  visibility?(s: S, viewer: PlayerRef, target: PlayerRef): boolean;      // per-viewer interest (hide & seek)
  result(s: S): MgResult | null;                           // non-null ends the round
  encodeState(s: S, full: boolean): Uint8Array;            // compact MG_STATE delta
  checkpoint?(s: S): Uint8Array;                           // persisted at phase changes for DO restarts
}

interface MgCtx {
  tick: number; rng: SeededRng;
  overlay: OverlayWorld;                // copy-on-write blocks, auto-discarded
  players: ReadonlyMap<Slot, PlayerState>;  // validated positions from the movement layer
  eliminate(p: PlayerRef, reason: string): void;
  broadcast(evt: MgEvent): void; sendTo(p: PlayerRef, evt: MgEvent): void;
  timer(name: string, ms: number): void;
}
```

The room owns the generic parts: phase machine, countdown, movement validation, overlay lifecycle, scoreboard, spectating, reconnection, and the per-viewer snapshot filter. A minigame is a roughly 200-500 line module registered in a `MINIGAMES` map. Adding one is a client+server deploy with no infrastructure change. **[I]**

**Authority per game (cheat model)** **[I]**:

| Game | Server decides | Client may predict | Anti-cheat notes |
|---|---|---|---|
| Spleef (dig the floor) | Block removal (reach ≤4.5 blocks from the validated position, 150 ms cooldown); elimination when the server-side y drops below the kill plane | Dig visuals, own movement | Reject digs outside reach or line-of-sight; ignore client-claimed falls |
| Parkour race | Start time (server tick); checkpoint order; finish time = server tick at crossing; min time between checkpoints (speed cap from shared physics) | Movement | Teleport or speed checks against shared kinematics; replay inputs if divergence exceeds the threshold |
| Build battle | Per-player plot bounds in the overlay; theme; voting (1 vote per voter per build, no self-votes, tallied server-side) | Placement preview | Edits outside your plot are denied; vote weights hidden until results |
| Hide and seek | Tag validity (distance + LOS raycast on the voxel grid); hider positions **not sent** to seekers unless within radius/LOS (`visibility`) | Own movement | Per-viewer snapshots stop wallhacks; this is the one game where you build per-client snapshots |
| Floor is lava | Lava level schedule; eliminations by server y; safe-block decay | Lava visuals | Same as spleef |

**Movement validation layer (shared by all modes):** the client sends its position plus input. The server runs the same kinematic step (gravity, max walk/run speed, jump impulse, voxel AABB collision against the island plus overlay). It accepts the position if the error is ≤0.5 block, otherwise it clamps and sends `CORRECTION`. Repeated violations trigger a kick plus a log entry. This is "client-authoritative with server veto": cheap on CPU, instant-feeling, and it stops speed and fly hacks. **[I]**

### 5.6 City sharding (roadmap)

**Model:** many capped *instances* of the same static city (the Habbo, Club Penguin and slither.io pattern), not one seamless world. **[I]**, with precedent [S] in §3.

- **City content** (buildings, NPC placement) is static data in the client bundle or on the CDN. Shards only sync players, emotes, chat, and small dynamic state (events, a fountain coin counter).
- **CityShardDO**: soft cap 60, hard cap 80 players. Spatial hash grid of 16×16-block cells; each client subscribes to the 3×3 (or 5×5) cells around it. Snapshots contain only AOI entities, prioritised by distance (≤16 blocks at 10 Hz, ≤48 blocks at 3 Hz, beyond that not sent; nameplates only). Chat is local (AOI) plus shard-wide "shout" with a rate limit. 80 players × AOI ~20 visible × 10 Hz keeps per-client downstream around 3 KB/s and DO load around 800 msg/s inbound with 10 Hz input. Load test before raising caps. **[I]**
- **CityDirectoryDO per region** (weur, enam, apac via location hints [V](https://developers.cloudflare.com/durable-objects/reference/data-location/)): tracks `{shardId, count, friendsPresent?}`. Shards push counts every 5 s. Assignment rule: (1) the shard with the most of your online friends (from UserDO), if it isn't full; (2) the fullest shard under the soft cap (fill-first keeps towns lively); (3) otherwise spawn a new shard with `newUniqueId({locationHint})`. The API Worker caches directory answers for 1-2 s to protect the directory DO (about 500-1,000 req/s ceiling per object). If a region exceeds about 500 assignments/s, split the directory by city × region. **[I]**
- **Party travel:** a party leader's join reserves N slots atomically in one shard.
- **Seamless large cities (only if ever needed):** zone DOs with border handoff and ghost entities near borders. Significantly more complex; defer.
- **Dungeons:** `DungeonDO` per instance (`newUniqueId` + the leader's location hint), with 20-30 Hz mob AI in TS. If AI/pathfinding CPU outgrows a DO, move dungeon instances to Cloudflare Containers (GA, scale-to-zero, $0.000020/vCPU-s [V](https://developers.cloudflare.com/changelog/post/2026-04-13-containers-sandbox-ga/) / [S](https://bex.co/blog/2026/07/28/cloudflare-containers-ga-per-10ms-billing)) or to Edgegap/Hetzner running the same TS sim behind the `RoomHost` adapter.

### 5.7 Presence and friends (UserDO)

- On app open, the client connects a hibernating WebSocket to `UserDO(uid)`. On first wake the DO loads the friend list (Postgres, cached 10 min) and RPCs each friend's UserDO with `online(uid, where)`. Friends' DOs forward it only if their user is connected.
- At 30 friends × 2 sessions/day × 200k DAU, that is about 12M RPCs/day, about $50/mo at $0.15/M **[I]**. Cap fan-out (top 200 friends) and coalesce updates.
- Invites, "join my party" deep links, and notifications all flow through UserDO. Supabase is never polled.

---

## 6. Reliability under viral spikes

### 6.1 What breaks first (ranked, for this architecture) **[I]** unless tagged

1. **Supabase Auth and Postgres.** Sign-up storms hit Auth rate limits. Any per-request DB call from Workers can exhaust pooler connections. Real incident: Reown's traffic exceeded Supavisor max connections, scaling the pooler didn't raise the limit as expected (later reported as a bug), and they moved to Hyperdrive [S](https://status.reown.com/incidents/v0671bgwlqqm). Supabase also had a Supavisor incident in eu-central-1 in Sep 2025 [V](https://status.supabase.com/incidents/kfrmjq5z9n8x). **Mitigation:** JWT verification at the edge, ticket-based DO admission, cached friend lists, guest play without an account, Hyperdrive or pooling for Worker→Postgres.
2. **Accidental global singletons:** a single global leaderboard, global chat, matchmaking or "online count" DO tops out around 500-1,000 req/s [V](https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/). **Mitigation:** shard every global counter (N sub-objects aggregated by an alarm), and cache reads at the edge.
3. **A single popular island** (an influencer's island visited by thousands): the IslandDO caps at your room limit, and visitors beyond it get the CDN snapshot in **read-only "museum mode"** with a "party full, watch later" message. Never let a DO be the fan-out point for spectators. **[I]**
4. **Moderation and abuse:** chat spam, griefing and bots arrive with virality. Use Turnstile on signup, per-IP/uid rate limits (Rate Limiting binding [V](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/)), a word filter in the DO, report → ban flow, and an emergency switch for emotes-only chat.
5. **Your wallet:** set Cloudflare and Supabase billing alerts. The spend cap on Supabase also hard-caps realtime connections, so keep realtime off Supabase.
6. **Vendor-wide outages:** Cloudflare Jun 2025 (2h28m; SQLite DOs, KV and Turnstile down) [V](https://blog.cloudflare.com/cloudflare-service-outage-june-12-2025/); Cloudflare Nov 18 2025 (about 11:20-17:06 UTC; core proxy 5xx from a bad Bot Management feature file) [S](https://www.ilert.com/postmortems/cloudflare-global-outage-nov-2025). In an outage the static client may also be unreachable. Accept that risk, or put a static fallback copy on a second host for big launches.

### 6.2 Graceful degradation ladder

Server-controlled via a config document (KV or a tiny static `flags.json` with a short TTL), surfaced to clients via `NOTICE` and the API: **[I]**

| Level | Trigger | Behaviour |
|---|---|---|
| L0 Normal | — | Everything on |
| L1 Shed extras | Error rate or cost spike | Disable public island discovery, city, cosmetics shop calls; lower social tick to 5 Hz |
| L2 Protect accounts | Auth or DB stress | **Guest-first:** new users play locally with no account; sign-up queued ("save your island" later); friends list served from cache only |
| L3 Read-only islands | DO storage errors | Edits buffered locally (IndexedDB), visits via CDN snapshots only, parties allowed without building |
| L4 Parties off | Realtime failure | Solo play plus async visits only; banner |
| L5 Static | Full backend outage | Client still boots from CDN, generates its island from a local seed, saves to IndexedDB, syncs later |

The key structural advantage: **the game's core loop (your own procedurally generated island) needs no server at all.** Make that path work offline from day one.

### 6.3 Load testing plan **[I]** + tools

- **Best tool: headless bot clients written in Node/TS that reuse the real client net layer and sim**, with scripted walking, digging, chatting and minigame participation. These test true protocol behaviour, including reconnects.
- Drive scale with **k6** (Go binary; built-in WebSocket module; AGPL) or **Artillery** (strong WebSocket support; the OSS version is single-machine; one team hit FD and port limits around 48k connections on a single box) [S](https://github.com/twine-realtime/loadtesting), [S](https://qaskills.sh/compare/k6-vs-artillery). Run generators from 3+ cloud regions.
- **Test matrix:** (a) 64 bots in one IslandDO at 20 Hz to find the per-DO ceiling (CPU ms, p99 tick jitter, dropped frames); (b) 2,000 rooms × 4 bots to measure fan-out and cost per room-hour; (c) a sign-up storm (1k/min) against Supabase; (d) a deploy mid-test to measure reconnect storm recovery (uWS-style servers can take seconds to recover from reconnect storms [S](https://evilmartians.com/chronicles/choose-your-fighter-benchmarking-5-websocket-servers-for-nodejs); add jitter); (e) a hot-island test (5k visitors to one island → CDN plus museum mode).
- Use your own zone and expect Cloudflare's DDoS heuristics to notice synthetic floods; ramp gradually.

---

## 7. Cost estimates (realtime layer)

### 7.1 Assumptions **[I]**

| Parameter | Value |
|---|---|
| DAU/MAU | 20% |
| Play time per DAU per day | 30 min |
| Share of play time in a live multiplayer room (party, live visit, minigame) | 35% (solo time costs about $0) |
| Avg players per active room | 4 |
| Avg inbound messages per player in a room | 12 msg/s (billed 20:1) |
| Room ticks whenever ≥2 players present (duration billed at 128 MB) | yes (no idle optimisation counted) |
| Peak CCU | 3× average CCU |
| API Worker requests | 50 per DAU per day |
| DO SQLite rows written | 60 per DAU per day (chunk-batched) |
| Presence fan-out | 30 friends, 2 sessions per day |

**Unit prices** (Workers Paid): base $5/mo incl. 10M Worker requests + 30M CPU-ms [S](https://makerkit.dev/pricing-calculator/cloudflare); Worker requests $0.30/M [S]; DO requests 1M incl., then $0.15/M [V]; DO duration 400k GB-s incl., then $12.50/M GB-s [V]; rows written 50M incl., then $1/M [V]; DO storage 5 GB incl., then $0.20/GB-mo [V]. Sources: [DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/).

Derived: 1 room-hour = 0.125 GB × 3,600 s = 450 GB-s ≈ $0.0056. 1 player-hour in a room ≈ 43k msgs ≈ 2,160 billable requests ≈ $0.00032.

### 7.2 Monthly realtime-layer cost

| | 1k MAU | 10k MAU | 100k MAU | 1M MAU |
|---|---|---|---|---|
| DAU | 200 | 2,000 | 20,000 | 200,000 |
| Avg / peak CCU (all) | 4 / ~13 | 42 / ~125 | 420 / ~1,250 | 4,200 / ~12,500 |
| Room player-hours / mo | 1,050 | 10,500 | 105,000 | 1,050,000 |
| Room-hours / mo | 263 | 2,625 | 26,250 | 262,500 |
| DO duration (GB-s) | 118k (free) | 1.18M → **$10** | 11.8M → **$143** | 118M → **$1,471** |
| DO requests (WS msgs ÷20 + RPC) | 2.3M → **$0.20** | 23M → **$3** | 227M → **$34** | 2.27B → **$340** |
| Worker requests + CPU | free | free | ~$7 | ~$100 |
| SQLite rows written | 0.36M (free) | 3.6M (free) | 36M (free) | 360M → **$310** |
| DO storage | free | free | ~2 GB free | ~20 GB → $3 |
| Presence (UserDO fan-out) | ~$0 | ~$0.5 | ~$5 | ~$50 |
| R2 snapshots (writes, storage) | free | free | ~$2 | ~$30 |
| Workers Paid base | $5 | $5 | $5 | $5 |
| **Realtime layer total** | **≈ $5** | **≈ $20** | **≈ $200** | **≈ $2,300** (≈ $1,500 with idle-tick optimisation and 10 Hz input batching) |

**Adjacent costs (not realtime, but they decide the bill)** [S]:

| | 1k | 10k | 100k | 1M |
|---|---|---|---|---|
| Supabase | $25 Pro (free tier pauses inactive projects; use Pro for production) | $25 + compute (~$10-60) | ~$100-200 (compute up-size) | **~$3k+** if all MAU authenticate: $25 + (900k × $0.00325 MAU overage ≈ $2,925) + compute [S](https://schematichq.com/blog/supabase-pricing) |
| Paddle | % of revenue (merchant of record) | | | |

**Plan-B comparison at 1M MAU (self-hosted Colyseus/uWS)** **[I]**: about 12.5k peak CCU at roughly 500-1,000 CCU per vCPU (server-authoritative minigames), so about 15-25 vCPU plus 2× headroom across EU, US and Asia. After the 2026 Hetzner increases, plus Redis, LB, monitoring and on-call, figure roughly €600-1,200/mo in hardware. That's cheaper in raw euros than DO at 1M MAU, but it buys you capacity planning, slower spike response, and a lot of ops time. The crossover where moving makes financial sense is roughly beyond 1M MAU, and only if the founder's time is cheap. **[I]**

**Revenue sanity check** **[I]**: at 1M MAU, a 1% subscription conversion at about €5/mo is about €50k/mo, so a ~€2-5k infrastructure bill is about 5-10% of revenue. Acceptable.

---

## 8. Risks and open questions

### 8.1 Risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| Per-DO throughput insufficient for 64-player 20 Hz minigames | Medium | Paid tier promise broken | Load test before launch of the 64 tier; input batching; launch paid at 32 and raise later **[I]** |
| Deploys drop all live parties | High (by design) | Mild annoyance | Seamless reconnect, phase checkpoints, off-peak deploys, protocol versioning |
| Cloudflare global outage | Low-medium (2 major in 2025) | Total multiplayer outage | Offline-capable client; status page; accept for now |
| DO API lock-in / pricing change | Low-medium | Migration cost | Portable sim core + `RoomHost` adapter; snapshots in an open binary format |
| Supabase Auth MAU cost at scale | High at 1M MAU | ~$3k/mo | Guest-first design (don't create Supabase users for every guest); later evaluate self-hosted auth (e.g., Better Auth on Workers + D1, or self-hosted GoTrue) **[I]** |
| Supabase as a spike choke point | Medium | Sign-ups fail | Edge JWT verify, tickets, caching, Hyperdrive, guest mode |
| WebSocket over TCP on lossy mobile links | Medium | Rubber-banding | Adaptive interpolation buffer, low tick, small frames; WebTransport later (Safari 26.4+ now supports it [V](https://webkit.org/blog/17862/webkit-features-for-safari-26-4/)), but server support on Cloudflare not found |
| Duration cost from long AFK parties | Medium | Bill creep | Idle-tick suspension; AFK kick after 20 min in big rooms |
| Abuse/moderation (kids' audience likely) | High | Reputation, legal (DSA, COPPA-like rules) | Chat filter, emote-only mode, reports, under-16 defaults; see open questions |
| Third-party pricing figures in this report wrong | Medium | Budget error | All [S] prices flagged; re-verify on live pages |

### 8.2 Open questions for the founder

1. **Island dimensions and edit volume.** Max island size (I assumed 128×128×64) and expected edits per session drive chunk size and the rows-written cost.
2. **Account model.** Can people play and visit as guests, with accounts required only for friends and parties? This choice decides Supabase MAU cost and spike resilience.
3. **Audience age.** If under-16 players are expected, chat defaults, GDPR-K/DSA and moderation obligations change. Should free-text chat be opt-in, with emotes and quick-chat by default?
4. **64-player parties.** Is 64 a marketing number or a real use case? 32 is much safer per DO; 64 needs a load-test gate.
5. **GDPR posture.** Confirm with counsel that globally placed DOs holding pseudonymous game state, plus EU-hosted PII in Supabase, plus Cloudflare's DPA is acceptable, versus `jurisdiction("eu")`, which would add ~100 ms+ for US and Asia players. **[I]**
6. **Minigame physics fidelity.** Is simple kinematic AABB movement enough (it is cheap and shareable), or do you want physics objects (TNT, knockback chains)? The latter raises DO CPU per tick.
7. **Cities timing.** If cities come within 6 months, prototype a CityShardDO with 80 bots early to validate AOI cost.
8. **Unverified items to check on live pages before committing:** Workers overage rates ($0.30/M req, $0.02/M CPU-ms); whether a WebSocket upgrade counts as a DO request; deploy-time DO reset behaviour; edge WebSocket idle timeout value; Colyseus Cloud plan specs; Supabase Pro peak-connection overage; Hetzner dedicated prices post-June 2026.

---

## 9. Suggested build order **[I]**

1. **Weeks 1-2:** Workers static assets for the client. API Worker with Supabase JWT (JWKS) verify. IslandDO with SQLite chunk storage, solo editing over HTTP→DO, R2 snapshot export, visitor flow via CDN.
2. **Weeks 3-4:** Binary protocol, WebSocket party rooms (4 players), interpolation, reconnect/resume, chat and emotes, UserDO presence and invites.
3. **Weeks 5-6:** Minigame framework plus 2 games (spleef, parkour). Movement validation. Overlay world.
4. **Week 7:** Load tests (64-bot room, 2k-room fleet, sign-up storm). Kill switches. Billing alerts. Paddle webhooks → `host_plan`.
5. **Later:** Build battle and hide & seek (per-viewer AOI), then the city directory and shards, then dungeons (DO, or Containers if CPU-heavy).

---

## Sources (primary first)

- Cloudflare DO pricing: https://developers.cloudflare.com/durable-objects/platform/pricing/ [V]
- Cloudflare DO limits: https://developers.cloudflare.com/durable-objects/platform/limits [V]
- Rules of Durable Objects (throughput guidance): https://developers.cloudflare.com/durable-objects/best-practices/rules-of-durable-objects/ [V]
- DO lifecycle / hibernation blockers: https://developers.cloudflare.com/durable-objects/concepts/durable-object-lifecycle/ [V]
- DO data location, jurisdictions, location hints: https://developers.cloudflare.com/durable-objects/reference/data-location/ [V]; apac-ne/apac-se hints changelog: https://developers.cloudflare.com/changelog/post/2026-06-19-apac-ne-apac-se-location-hints/ [V]
- DO outbound-connection keepalive changelog (Jun 2026): https://developers.cloudflare.com/changelog/post/2026-06-19-outbound-connections-keep-dos-alive/ [V]
- SQLite in DOs: https://blog.cloudflare.com/sqlite-in-durable-objects/ [V]; DO SQLite write costs: https://lumenize.com/blog/do-sqlite-write-costs/ [S]
- Cloudflare acquires PartyKit: https://blog.cloudflare.com/cloudflare-acquires-partykit [V]; PartyServer README: https://cdn.jsdelivr.net/npm/partyserver@0.5.6/README.md [S]
- Cloudflare Containers GA: https://developers.cloudflare.com/changelog/post/2026-04-13-containers-sandbox-ga/ [V]
- Cloudflare outage Jun 12 2025: https://blog.cloudflare.com/cloudflare-service-outage-june-12-2025/ [V]; Nov 18 2025: https://www.ilert.com/postmortems/cloudflare-global-outage-nov-2025 [S]
- Workers Rate Limiting binding: https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/ [V]
- Workers static assets (migrate from Pages): https://developers.cloudflare.com/workers/static-assets/migrate-from-pages/ [V]
- D1 FAQ/limits: https://developers.cloudflare.com/d1/reference/faq [V]
- R2 pricing (docs mirror): https://60eb615a.previews.developers.cloudflare.com/r2/pricing/index.md [S]
- Cloudflare Realtime SFU pricing: https://developers.cloudflare.com/realtime/sfu/platform/pricing/ [V]
- Supabase Realtime limits: https://supabase.com/docs/guides/realtime/limits [V]; pricing: https://supabase.com/docs/guides/realtime/pricing [V]
- Supabase JWT signing keys: https://supabase.com/changelog/29289-supabase-auth-asymmetric-keys-support-in-2025 [V]
- Supabase MAU pricing: https://schematichq.com/blog/supabase-pricing [S]
- Supabase Supavisor incident (eu-central-1): https://status.supabase.com/incidents/kfrmjq5z9n8x [V]; Reown Supavisor incident: https://status.reown.com/incidents/v0671bgwlqqm [S]
- Colyseus 0.17: https://colyseus.io/blog/colyseus-017-is-here/ [V]; pricing: https://colyseus.io/pricing/ [V]; scalability: https://docs.colyseus.io/scalability [V]; compute plans: https://docs.colyseus.io/cloud/compute-plans [V]
- Nakama/Heroic pricing: https://heroiclabs.com/pricing [S]
- SpacetimeDB 2.0 release: https://github.com/clockworklabs/SpacetimeDB/releases/tag/v2.0.1 [V]; Maincloud: https://spacetimedb.com/maincloud [V]
- Rivet Cloud: https://rivet.dev/cloud/ [V]; self-hosting: https://www.rivet.dev/docs/self-hosting/ [V]
- Edgegap 2025 pricing: https://edgegap.com/blog/announcement-offering-changes-for-2025 [V]
- Photon free 100 CCU: https://blog.photonengine.com/?p=5466 [V]; paid tiers: https://crux.supercraft.host/blog/photon-fusion-pricing-2026/ [S]
- Hathora shutdown: https://insider-gaming.com/stormgate-going-offline-provider-hit-ai-pivot/, https://www.pcworld.com/article/3105695/ai-is-coming-for-your-online-gaming-servers-next.html [S]
- Hetzner 2026 price adjustment: https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/ [V]
- Fly.io pricing: https://fly.io/pricing.md [V]
- WebTransport in Safari 26.4: https://webkit.org/blog/17862/webkit-features-for-safari-26-4/ [V]
- levelsio fly.pieter.com 10 Hz websockets: https://x.com/levelsio/status/1894429987006288259 [V]
- bloxd.io founder interview: https://londonissue.co.uk/2025/06/12/bloxd-founder-arthur-baker-discusses-uk-gaming-industry-with-andy-ross-from-studio-vision-podcast/ [S]
- slither.io dev interview: https://www.pocketgamer.com/articles/070063/interview-the-future-of-slither-io-and-tips-direct-from-the-developer/ [S]
- agar.io capacity anecdote: https://www.freecodecamp.org/news/an-embarrassing-tale-why-my-server-could-only-handle-10-players-3b83b6fa8136/ [S]
- FRVR acquires Krunker: https://www.gamedeveloper.com/press-release/frvr-acquires-popular-free-to-play-shooter-krunkerio [V]
- Node WebSocket server benchmark: https://evilmartians.com/chronicles/choose-your-fighter-benchmarking-5-websocket-servers-for-nodejs [S]
- WebSocket load testing at scale (Artillery): https://github.com/twine-realtime/loadtesting [S]
- Interpolation buffering: https://docs.unity3d.com/Packages/com.unity.netcode@1.8/manual/interpolation.html [S]
