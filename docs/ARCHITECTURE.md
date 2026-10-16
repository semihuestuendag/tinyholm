# Tinyholm architecture

Decision record, October 2026. Detailed reasoning and sources live in `docs/research/`.
Prices and limits there come from search-result extracts; re-check live pages before relying on them.

## Principles

1. **The core loop needs no server.** A player's island is generated client-side from a seed and
   playable offline. Every backend failure degrades features, never the game.
2. **One writer per island.** All edits to an island go through a single authority, so ordering and
   conflicts are trivial.
3. **Hot path stays on the edge.** Postgres is never on the realtime path; rooms trust short-lived
   signed tickets, not per-message database lookups.
4. **Portable simulation.** Movement, voxel collision and minigame rules are plain TypeScript shared
   by client and server, behind a thin `RoomHost` adapter, so rooms can move off Cloudflare if needed.
5. **Safe by default.** Private islands, friends-only visits, preset chat by default, server-only
   writes for anything valuable.

## Components

```mermaid
flowchart LR
  subgraph Client["Browser (Vite + TS + Three.js)"]
    GEN[Seed generator]
    SIM[Shared sim core]
    NET[Net: binary codec, interpolation, reconnect]
    IDB[(IndexedDB: guest save, offline queue)]
  end
  subgraph CF["Cloudflare"]
    STATIC[Static assets]
    API[API Worker: JWT verify, rate limits, room tickets, Paddle webhooks]
    ISL[IslandDO x1 per island: SQLite chunk diffs + party room + minigames]
    USR[UserDO x1 per user: presence, invites]
    R2[(R2: immutable island snapshots)]
    CFG[Kill switches / flags]
  end
  subgraph SB["Supabase (Frankfurt)"]
    AUTH[Auth: Google, email OTP]
    PG[(Postgres: profiles, friends, entitlements, ledger, reports)]
  end
  PADDLE[Paddle]
  Client --> STATIC
  Client --> AUTH
  NET --> API
  NET -- WSS --> ISL
  NET -- WSS --> USR
  Client -- snapshot via CDN --> R2
  API --> ISL
  API --> PG
  ISL --> R2
  PADDLE -- webhook --> API
```

| Concern | Choice | Why |
|---|---|---|
| Static hosting | Cloudflare Workers static assets | Free static requests, global CDN, commercial use allowed |
| Realtime rooms | Durable Objects, one per island, WebSocket hibernation | Scale-to-zero rooms, no capacity planning for viral spikes |
| Island storage | DO SQLite, one row per changed 16³ chunk; zstd snapshots to R2 for visitors | Cheap writes, CDN reads; never voxel rows in Postgres |
| Accounts & relational data | Supabase Postgres + Auth (Frankfurt), reached only via the API Worker | Relational economy and social graph; EU residency |
| Guests | Self-signed guest tokens + IndexedDB, claimed into an account on sign-up | No auth MAU cost, no anonymous-user abuse |
| Payments | Paddle Billing (merchant of record), server-created transactions | Handles EU VAT; entitlements only from verified webhooks |
| Admin panel | Separate app behind Cloudflare Access + server-side role check | Not reachable or visible to the public |
| Plan B | Same rooms on Colyseus/uWebSockets on Hetzner | Escape hatch via `RoomHost` adapter |

## Realtime model

- Social mode 10 Hz, minigames 20 Hz, binary frames, remote avatars interpolated ~100–200 ms behind.
- Own movement is client-predicted; the room re-simulates with the shared kinematics and corrects
  errors above 0.5 block. Minigame outcomes are decided only by the room.
- Minigame destruction happens in a throwaway overlay layer; the real island is never modified.
- Room caps: Free host 8, Tinyholm+ host 32 at launch, 64 only after a 64-bot load test passes.
- Rooms stop ticking when idle; deploys drop sockets, so clients reconnect in under 2 s and
  minigames checkpoint phase and scores.
- Later: cities as capped shards (~60–80 players) with area-of-interest updates and a per-region
  directory; dungeons as per-instance objects.

## Degradation ladder

| Level | Behaviour |
|---|---|
| L0 | Everything on |
| L1 | Discovery and shop off, social tick 5 Hz |
| L2 | Guest-first: sign-ups queued, friends from cache |
| L3 | Islands read-only, edits buffered locally |
| L4 | Parties off, solo + async visits |
| L5 | Backend down: client boots from CDN, plays offline, syncs later |

## Security baseline (before first public launch)

- Explicit `GRANT`s and RLS on every table (deny-all for app tables); RLS tests in CI; only the
  publishable key ever ships to the client; CI greps `dist/` for secrets.
- Currency and inventory change only through one server-side ledger function with idempotency keys
  and a non-negative balance check. No trading or gifting between players at launch.
- Room tickets are single-use, ~60 s, minted after JWT verification; rooms check message size and a
  per-connection token bucket before parsing.
- Turnstile on sign-up, guest creation and ticket minting; WAF rate limits on auth endpoints.
- User text is rendered with `textContent` only; strict CSP.
- Exact dependency pins, `ignore-scripts`, lockfile installs, CI actions pinned to commit SHAs.
- Kill switches: guests, sign-ups, free-text chat, rewards, parties.

## Safety and compliance (summary, not legal advice)

- Age gate on account creation; under-13s get no account at launch (local play only).
- Chat tiers: emotes and preset phrases for everyone; filtered free text with friends for 13+ opt-in;
  public free text 16+ only, later.
- DSA notice-and-action (`/report`, also for non-users), statements of reasons, contact point;
  Impressum reachable from the game menu; `/kuendigen` cancellation page (§312k BGB) and withdrawal
  button; subscriptions 18+ or with parental confirmation; GDPR export/deletion.
