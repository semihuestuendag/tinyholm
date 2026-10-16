# Tinyholm: data, authentication and payments layer

Research date: 2026-10-16. Author role: senior backend engineer. Audience: solo founder, Cologne (EU, GDPR), budget-conscious.

**Evidence tags**
- **[V]** Vendor/primary: the claim appeared on the vendor's own domain (docs, pricing, changelog, legal page) in search results. WebFetch failed with DNS errors in this environment, so I only saw search-result snippets of those pages, not the full pages. Still re-check anything money-critical before you commit.
- **[S]** Secondary: third-party blogs, comparison sites, community threads, GitHub discussions. Often affiliate-driven; several conflict with each other. Treat as a hint.
- **[I]** Inference: my engineering judgment, arithmetic, or recall from before this session. Not verified in this session.

Where sources conflict I say so. Prices are USD unless noted and will drift; section 10 lists what to confirm by email or in the dashboard before launch.

---

## 1. Recommendation in 10 bullets

1. **System of record: Postgres on Supabase Pro, EU region (Frankfurt), reached only through your own Cloudflare Worker API.** The economy (ledger, inventory), friend graph, subscriptions and moderation are relational and integrity-critical, and 1M MAU outgrows a single D1 database (10 GB cap per DB [V]). Cost over the all-Cloudflare option is about $25/month at launch [I]. Runner-up: D1 + Better Auth (section 2.1), which is the right call if you value $0-5/month and a single processor over Postgres headroom.
2. **Treat Supabase as "managed Postgres + managed auth", not as a backend-for-frontend.** Put app tables in a schema that is not exposed through the Data API, enable RLS with no policies on everything (deny-all), and never ship the service_role key or a DB credential to the client. The documented Supabase failure mode is missing RLS plus leaked keys (CVE-2025-48757 class) [S].
3. **Guests are stateless, not Supabase anonymous users.** `POST /api/guest` (Turnstile + nickname) returns a short-lived self-signed guest token. Nothing is written to Postgres. This avoids MAU billing for bot-created anonymous users (whether anonymous users count as MAU is not stated on any Supabase page I saw [S], so do not rely on either answer), avoids the `is_anonymous`-is-`authenticated` RLS trap [V], and removes a mass-account-creation abuse surface.
4. **Guest to account upgrade = "claim", not "link".** Guest progress (seed + block diffs + cosmetics chosen) lives in IndexedDB on the client. After Google or email sign-in, the client calls `POST /api/account/claim-guest` with that blob. The server validates and imports it. Works across auth vendors and costs nothing.
5. **Auth at launch: Supabase Auth with Google (click-initiated redirect) and email OTP code (6 digits) as the primary email method, optional password.** Use custom SMTP (Resend or Postmark); the built-in Supabase mailer is about 2 emails/hour [S]. Plan a swap to Better Auth only if registered MAU passes roughly 150-200k, because Supabase MAU overage is $0.00325/MAU [V] (about $2.9k/month at 1M if everyone counts). Keep `profiles.user_id` = `auth.users.id` (uuid) so a swap is a JWKS/issuer change plus a user import.
6. **Realtime layer never sees long-lived credentials.** Worker verifies the Supabase JWT (JWKS, asymmetric signing keys [V]) or guest token, checks bans, and mints a 30-60 s single-use, ES256/Ed25519-signed **realtime ticket**. The Durable Object verifies the ticket with a public key, binds identity to the WebSocket, and re-auths periodically with fresh tickets. DOs reach Postgres only via Hyperdrive and only off the hot path (load on join, batched flush).
7. **Islands: blobs in R2 + an index row in Postgres.** Store the diff set (packed `x,y,z,blockId` edits, zstd) as an immutable, versioned snapshot in R2 (`islands/{id}/{version}.bin.zst`); Postgres holds seed, `gen_version`, current snapshot pointer, size and edit count. Do not store block edits as rows (10k edits x 1M islands = 10B rows). Pin `gen_version`: the client regenerates terrain from the seed, so any worldgen change silently corrupts diffs unless old generators are kept.
8. **Economy integrity lives in SQL functions, not app code.** Append-only `ledger_entries` with a globally unique `idempotency_key`, a cached `wallets.balance` with `CHECK (balance >= 0)`, a `FOR UPDATE` row lock, and `purchase_item()` doing debit + grant in one transaction. No player-to-player trading in v1 (removes the main duplication vector).
9. **Payments: Paddle Billing as Merchant of Record, with transactions created server-side** (so `custom_data.user_id` cannot be tampered with in the browser). Webhooks: verify HMAC over the raw body, dedupe on `event_id`, order by `occurred_at`, upsert (never insert), derive entitlements from subscription rows, run a reconciliation cron. Biggest open commercial risk: Paddle's 5% + $0.50 on a EUR 2.99 plan is about 19% of the gross and 23% of the ex-VAT price [I, from S rates], and sources say sub-$10 products need bespoke pricing [S]. Ask Paddle sales before launch and push the annual plan. Paddle has no native gifting [S]; build gifts as one-time prices with a recipient in `custom_data`.
10. **Ops and compliance on a solo budget:** local Supabase (Docker) + one staging project + one prod project; SQL-first migrations in CI with expand/contract; nightly encrypted `pg_dump` to an R2 EU-jurisdiction bucket on top of Supabase daily backups, and buy PITR ($100/month for 7 days [V]) once money is flowing; owner-only admin behind Cloudflare Access with a hardware key; never persist raw IPs; GDPR export/delete as queued jobs with a deletion-tombstone list that is re-applied after any restore. Age is the sleeper issue: GDPR Art. 8 default is 16 and Germany does not appear to lower it [S], and a cute game attracts children.

---

## 2. Comparison tables

### 2.1 Database + auth options

Scale reference: 1M MAU. "Guest to account" is evaluated for the stated requirement (nickname-only guest, upgrade keeping progress).

| Option | Guest to account | Google OAuth / email | Latency from Workers/DOs | Cost shape (1k to 1M MAU) | EU residency | Lock-in | Solo ops burden |
|---|---|---|---|---|---|---|---|
| **Supabase** (Postgres + Auth + RLS) | Native: `signInAnonymously`, then `updateUser` (email/phone) or `linkIdentity` (OAuth); user id is preserved [V]. Password can only be set after the email is verified [V]. OTP-conversion issues reported [S]. | Google OAuth built in; email OTP/magic link; default SMTP about 2/hour so custom SMTP is mandatory [S]. | Worker to Postgres about 50 ms round trip measured for both Neon and Supabase [S]; Hyperdrive pools and removes connection setup [V]. Keep DB off the hot path. | Pro $25/month incl. 100k MAU, then $0.00325/MAU [V]; Free 50k MAU [V]; compute Micro/Small/Medium about $10/$15/$60 [V]; PITR add-on $100/month for 7 days [V]; $10 compute credit on paid plans [S]. About $2.9k/month auth overage at 1M if all MAU count [I]. | Choose Frankfurt/EU region; DPA public with SCCs (Decision 2021/914) [V]; Supabase acts as processor for customer data [V]. Contracting entity reportedly Singapore-based [S]. | Low-medium: plain Postgres (portable); Auth portable-ish (bcrypt hashes, uuid ids) [I]. | Low: managed backups, dashboard, branching; security footguns (RLS) are the real burden. |
| **Cloudflare D1 + Workers + Better Auth** | Better Auth `anonymous` plugin with `onLinkAccount` data-migration hook [S]; passkey-registration path had a hook gap in a 1.7 RC [S]. | Google via Better Auth; magic link and email OTP plugins; single-use tokens persisted [S]. You run the auth code. | Best: D1 binding from Worker and DO, no network credentials. Read replicas via Sessions API (beta as of last changelog I saw) [V]. | Workers Paid $5; D1 includes 25B reads and 50M writes/month, then $0.001/M reads and $1/M writes, $0.75/GB-month [V]. No per-MAU fee. About $5-10 at 1k MAU, auth cost $0 at 1M. | `--jurisdiction eu` at DB creation only, cannot be added later [V]; DO supports `eu` jurisdiction [V]. Single processor. | Medium-high: SQLite dialect + D1 APIs; but you are already on Cloudflare for realtime. | Lowest infra ops; highest auth-security ownership. Better Auth had several account-takeover advisories in 2026 (e.g. CVE-2026-53516 OAuth auto-link, CVE-2026-67327 magic-link/OTP) [S]. |
| **Neon + Better Auth** (or Auth.js) | Same as above (Better Auth). Auth.js is now maintained by the Better Auth team and new projects are steered to Better Auth [V, Better Auth blog]. | Same. | Serverless driver over HTTP/WS, Hyperdrive also works [S]; cold starts on scale-to-zero. | Free 100 CU-h + 0.5 GB; Launch about $0.106/CU-h, storage $0.35/GB-month [S, conflicting: others cite $0.14, $19/mo]. PITR 6 h free / 7 d Launch / 30 d Scale [S]. | AWS eu-central-1 exists [I]; Databricks-owned now [S]. | Low (Postgres). | Low DB ops; you still own auth. |
| **Turso (libSQL) + Better Auth** | Same as Better Auth. | Same. | Edge replicas; HTTP. | Free: 100 DBs, 5 GB, 500M rows read [S]; Scaler about $29/month, $0.80/B rows read [S]. | EU region availability unconfirmed in this research. | Medium (libSQL). | Low. Per-user DB model is clever but cross-user queries (friends, gifts) get awkward [I]. |
| **Clerk** | No native anonymous users found; not covered in any source [I]. | Excellent hosted UI. | JWT verify only; no DB. | Free 50k MRU (Feb 2026 change; older pages say 10k); Pro $25/month; $0.02/MRU up to 100k then $0.018 (100k-1M) [S]. About $16-18k/month at 1M [I]. | US-hosted by default [I]. | High. | Lowest auth ops; cost cliff kills the budget. Reject. |
| **Firebase Auth / Identity Platform** | Best-in-class anonymous + link [I]. | Yes. | Fine. | Free to 50k MAU, then $0.0055 down to $0.0025/MAU [S]. | Firestore location chosen at creation [I]. | Very high; Firestore is a poor fit for ledger/friend-graph integrity. | Low. Reject for data; auth alone is cheap but you would split vendors. |
| **Appwrite Cloud** | Anonymous sessions exist [I]. | Yes. | Own API, not Postgres. | Pro $25/month per project (price moved from $15 in Sept 2025), 200k MAU included per one source (others 300k) [S]; about $3/1,000 MAU overage [S]. | Frankfurt region [I, unverified]. | High (document DB). | Low, but weak for relational economy. |
| **Nhost** | Not researched in depth (search returned nothing on 2026 pricing). | Hasura + hasura-auth. | GraphQL layer in the path. | Unverified. | Unverified. | High (Hasura). | Small vendor. Skip. |
| **PocketBase (self-host, e.g. Hetzner)** | No native guest; custom. | OAuth2, email OTP. | One server; no horizontal scaling per official FAQ [S]. | EUR 5-20/month VM; you are the DBA. | Excellent (Hetzner DE) [I]. | Low. | High: backups (ZIP backup puts app read-only [S]), HA, patching, DDoS. Great prototype, wrong for 1M. |

**Decision rule between the top two:** if you expect to stay under about 200k MAU for a year, accept D1 + Better Auth for lowest cost and a single processor; if you expect growth or want money-grade transactions and ad-hoc SQL for support/analytics, take Supabase now. I recommend Supabase because the cost difference at the low end is tens of dollars while a mid-flight D1-to-Postgres migration with a live economy is weeks of risk [I].

Key D1 limits [V]: 10 GB per DB and 50,000 DBs on Paid (500 MB and 10 on Free); Time Travel (PITR) 30 days Paid / 7 days Free; 1,000 queries per Worker invocation on Paid; no interactive transactions (use `batch()` [S]).

### 2.2 Merchant of Record options

| | **Paddle Billing** | **Stripe Managed Payments** | **Lemon Squeezy** |
|---|---|---|---|
| Status (Oct 2026) | Independent MoR, mature, supports games and subscription software [V Paddle help]. | Stripe's MoR layer; dates conflict across sources (public preview Feb 2026 per Stripe changelog [V]; "GA April 2026" per another [S]). Germany is a supported business location; eligibility review; hosted Checkout/Payment Links only; direct integrations only [V Stripe docs]. | Acquired by Stripe July 2024 [S]. Still operating and signups open; CEO acknowledged slower support/updates and a goal of an easy path to Managed Payments (Jan 2026) [S]. |
| Headline fee | 5% + $0.50 per checkout transaction [S], no monthly fee. Sub-$10 products reportedly need custom pricing; one source claims a flat 10% under $10 (unverified) [S]. | +3.5% per successful Managed Payments transaction on top of normal Stripe fees [V Stripe pricing page]; about 6.4% + $0.30 US card all-in [S]; subscriptions add Billing about 0.7% [S]; the 3.5% reportedly applies to the tax-inclusive total [S]. | 5% + $0.50 legacy headline [S]. |
| Fee on EUR 2.99 (DE, VAT 19%) | about EUR 0.58 = 19% of gross, 23% of ex-VAT price [I, assumes $1 = EUR 0.86]. | About EUR 0.42-0.47 (EU card 1.5% + EUR 0.25 assumed, plus 3.5% + 0.7%) [I]. | About EUR 0.58 [I]. |
| Fee on EUR 24.99 annual | about EUR 1.68 = 8% of ex-VAT price [I]. | about EUR 1.4-1.6 [I]. | similar to Paddle [I]. |
| Tax | Paddle is seller of record, collects/remits VAT worldwide [S]; automatic tax-inclusive/exclusive display by buyer location [V changelog 2025-10]. | Handles tax in 80+ countries [V]. | Yes. |
| Chargebacks | Disputes raised against Paddle; its automated Dispute Defense contests them; your balance is debited for amount + fee [V help]. One older support page says $15 fee [S, conflicting]. | MoR liability transfers [S]. | Yes. |
| Payout | Monthly; threshold about $100; SWIFT fee $15/EUR 15 only on currency mismatch; SEPA free [V, Classic-era help pages, may be dated]. | Stripe payouts (daily possible) [I]. | Monthly [I]. |
| Gifting | No native gift feature found; subscription belongs to the paying customer [S]. | Not found. | Not found. |
| Webhooks | Mature, signed, retried, `event_id`, `occurred_at` [V]. | Stripe webhooks (excellent) [I]. | Basic. |
| Verdict | **Recommended** (your stated preference, game-friendly). Negotiate small-ticket pricing. | Credible fallback, possibly cheaper on small tickets, but newer and gated by eligibility review and hosted-only checkout. Re-evaluate in 6 months. | Avoid: acquired, de-prioritised. |

**Games caveat:** Paddle says it serves games [V], but a third-party compliance page lists "virtual currency, stored value, gift cards, or vouchers" as prohibited [S, unverified; official snippet did not include it]. Your soft currency is earned in-game, not sold, which should be fine; gift codes (vouchers) are the risky bit. Get this in writing during Paddle's domain/product review.

### 2.3 Infrastructure facts that drive the numbers

| Fact | Value | Tag | Source |
|---|---|---|---|
| Supabase Pro | $25/month, 100k MAU included, $0.00325/MAU overage; Free 50k MAU | [V] | https://supabase.com/docs/guides/platform/manage-your-usage/monthly-active-users-third-party and https://supabase.com/docs/guides/platform/billing-on-supabase |
| Supabase compute | Micro about $10, Small $15, Medium $60 per month | [V] | https://supabase.com/docs/guides/platform/manage-your-usage/compute |
| Supabase PITR | $100/month for 7 days; daily backups 7 days on Pro | [V]/[S] | https://supabase.com/pricing.md ; Small-compute prerequisite and $200/$400 for 14/28 days only from [S] https://axonbuild.com/blog/supabase-backup/ |
| Supabase egress / DB size | 250 GB egress, then $0.09/GB; 8 GB DB, then $0.125/GB; spend cap on by default | [S] | https://www.jetadmin.io/blog/supabase-pricing-2026-guide-to-plans-limits-and-real-world-costs/ |
| Supabase anonymous users | Use `authenticated` role; check `is_anonymous` claim in RLS; `updateUser`/`linkIdentity` keep the same user id | [V] | https://supabase.com/docs/guides/auth/auth-anonymous |
| Supabase JWT signing keys | Asymmetric keys, JWKS at `/auth/v1/jwks`, local verification | [V] | https://supabase.com/blog/jwt-signing-keys |
| Supabase DPA | Public, SCCs 2021/914, versions up to 2026 | [V] | https://supabase.com/legal/customer-resources/data-processing-addendum |
| Workers Paid | $5/month; 10M req + 30M CPU-ms included; $0.30/M req; $0.02/M CPU-ms | [V] | https://developers.cloudflare.com/workers/platform/pricing/ |
| Hyperdrive | Included on Paid, no per-query price | [V] | https://blog.cloudflare.com/making-full-stack-easier-d1-ga-hyperdrive-queues/ |
| Durable Objects | Paid: 1M req/month then $0.15/M; 400k GB-s then $12.50/M GB-s; SQLite 5 GB-month then $0.20/GB-month; hibernating WebSockets not billed for duration; Free plan: SQLite DOs only, 100k req/day | [V] | https://developers.cloudflare.com/durable-objects/platform/pricing |
| DO WebSocket billing | Incoming WS messages billed at 20:1 per request | [S] | https://flarecalc.com/calculators/durable-objects/ (official snippet only says WS messages count toward requests) |
| DO / D1 EU jurisdiction | `eu` jurisdiction supported; D1 jurisdiction only at creation | [V] | https://developers.cloudflare.com/durable-objects/reference/data-location/ ; https://developers.cloudflare.com/d1/configuration/data-location/ |
| D1 limits/pricing | see 2.1 | [V] | https://developers.cloudflare.com/d1/platform/limits/ |
| R2 | $0.015/GB-month, Class A $4.50/M, Class B $0.36/M, 10 GB free, free egress | [S] | https://filebase.com/blog/cloudflare-r2-pricing-costs-savings-and-alternatives-in-2026/ |
| Resend | Free 3k/month (100/day); Pro $20 for 50k; tiers conflict | [S] | https://automationatlas.io/answers/resend-pricing-explained-2026/ |
| Clerk | 50k MRU free, $0.02 then lower tiers | [S] | https://supertokens.com/blog/clerk-pricing-the-complete-guide |
| Firebase Auth | Free to 50k MAU, $0.0055 above | [S] | https://www.metacto.com/blogs/the-complete-guide-to-firebase-auth-costs-setup-integration-and-maintenance |
| Paddle fee | 5% + $0.50 | [S] | https://dodopayments.com/blogs/paddle-review (competitor blog); https://www.stackscored.com/pricing/saas-billing/paddle/ |
| Paddle fee base | Worked example computes fee on the tax-inclusive total | [V] | https://paddle.com/help/manage/reporting/how-are-my-earnings-calculated |
| Paddle webhooks | HMAC `Paddle-Signature` (`ts`, `h1`), 2xx within 5 s, retries (live: 60 over 3 days per Hookdeck), dedupe on `event_id`, order by `occurred_at`, replay API, per-destination secret, published IP allowlist | [V]/[S] | https://developer.paddle.com/webhooks/about ; https://developer.paddle.com/webhooks/about/how-webhooks-work ; https://developer.paddle.com/webhooks/about/respond-to-webhooks ; retry numbers: https://hookdeck.com/webhooks/platforms/guide-to-paddle-webhooks-features-and-best-practices |
| Paddle adjustments | `refund` (usually `pending_approval` on live), `credit`, `chargeback_warning`, `chargeback_reverse` | [V] | https://developer.paddle.com/build/transactions/create-transaction-adjustments |
| Paddle dunning | Failed renewal sets `past_due`; Retain recovers; at the end pauses or cancels; canceled cannot be reinstated | [V] | https://developer.paddle.com/build/lifecycle/subscription-renewal-dunning ; https://developer.paddle.com/build/retain/configure-payment-recovery-dunning |
| Paddle custom_data | Copied from transaction to subscription and from subscription to later transactions; cannot be updated via custom fields | [V] | https://developer.paddle.com/build/transactions/custom-data/ |
| Paddle EU withdrawal | 14-day statutory right for first subscription payment; digital-content waiver needs express consent; Paddle's terms carry consent language | [V]/[S] | https://paddle.com/legal/refund-policy ; https://www.paddle.com/legal/checkout-buyer-terms-2022 |
| Paddle GDPR role | Paddle contracts with the buyer; passes data to you on legitimate interest/consent; independent controller | [V] | https://paddle.com/gdpr/ |
| German cookie/localStorage law | TDDDG §25: consent unless strictly necessary for a service the user expressly requested; login/session tokens regularly treated as necessary | [S] | https://www.reuschlaw.de/en/news/when-is-a-cookie-strictly-necessary/ |
| GDPR Art. 8 | Default 16; states may lower to 13; Germany listed at 16 | [S] | https://presencis.com/regulations/gdpr/article-8/ |

---

## 3. Recommended stack and schema

### 3.1 Stack

```
Browser (Vite/TS/Three.js, Cloudflare Pages, static)
  |  HTTPS (Bearer JWT)                       |  WSS (single-use ticket)
  v                                           v
Worker "api" (Hono)  ------ RPC/Queue ---->  Durable Objects "rt"
  | JWKS verify, ban check, rate limit        | PartyDO, IslandDO, UserInboxDO (SQLite)
  | mints guest tokens + realtime tickets     | verify ticket with public key only
  | Paddle webhook route (raw body)           |
  v                                           v
Hyperdrive ---> Supabase Postgres (Frankfurt, schema "app", RLS deny-all)
R2 (EU jurisdiction): island snapshots, GDPR exports, DB dumps
Queues: webhook processing, export/delete jobs, chat flush
Cron Triggers: reconciliation, retention, ledger audit
Cloudflare Access: /admin (owner only)    Turnstile: guest + signup
Resend/Postmark: auth email (custom SMTP in Supabase)    Paddle: MoR
```

Design rules:
- **One door to the DB.** Only Workers/DOs hold DB credentials, via roles `app_api` (CRUD + EXECUTE on economy functions), `app_billing` (webhook processor), `app_admin` (admin panel; every write audit-logged). Not `service_role`, which bypasses RLS [I].
- **Keep Postgres off the hot path.** Live island edits, party state and presence live in DOs. Postgres is touched on join/load, on batched flush (every 5-30 s or N edits), and for economy/social writes. Budget at most 3 round trips per HTTP request; fold work into one SQL function or CTE.
- **Hyperdrive connection string:** use Supabase's pooler in session mode, or the direct host with the IPv4 add-on, not transaction-mode pooling with prepared statements [I, verify in Hyperdrive docs].
- **Disable or ignore the Data API.** Expose no schema (`app` is private); revoke `usage` on schema `app` from `anon`/`authenticated`. If you later want client-side Supabase Realtime (e.g. friend-request toasts), add narrow policies then, not now.

### 3.2 Why not store block edits as rows

| Storage | 1 island at 10k edits | 1M islands | Verdict |
|---|---|---|---|
| Rows (island_id, x, y, z, block) | 10k rows, about 1 MB with indexes | 10 billion rows | No |
| One `bytea` per island in Postgres (TOAST, zstd) | about 15-60 KB | 15-60 GB in DB, bloats backups and PITR | Acceptable below roughly 50k islands |
| **R2 immutable snapshot + Postgres pointer** | about 15-60 KB object | 15-60 GB in R2 = about $1/month | **Chosen** |

Write path: IslandDO appends edits to its own SQLite log; flush = pack all diffs vs seed into one blob, upload new immutable key, then `UPDATE islands SET snapshot_version = $v+1, snapshot_key = ... WHERE id = $id AND snapshot_version = $v` (compare-and-swap). Failed CAS means another writer won: reload and merge. Keep the last 5 versions plus one per day for 30 days for rollback and griefing recovery; GC from the `island_snapshots` table. Whole-blob rewrite is cheap (Class A about $4.50/M [S]).

### 3.3 SQL schema sketch (Postgres 15+; adjust for Supabase's version)

```sql
-- ============================================================
-- Schema "app": private, never exposed via PostgREST
-- ============================================================
create schema if not exists app;
revoke all on schema app from anon, authenticated;
create extension if not exists citext;
create extension if not exists pg_cron;      -- available on Supabase [I]

-- ---------- 1. Users / profiles ----------
create table app.profiles (
  user_id        uuid primary key references auth.users(id) on delete cascade,
  handle         citext not null unique check (handle ~ '^[a-z0-9_]{3,20}$'), -- friend code
  display_name   text   not null check (char_length(display_name) between 2 and 24),
  avatar         jsonb  not null default '{}',
  locale         text,
  country_code   char(2),              -- coarse, from CF-IPCountry; never store raw IP
  birth_year     smallint,             -- age gate; year only (data minimisation)
  minor_mode     boolean not null default true,   -- chat restricted until verified adult/16+
  plus_until     timestamptz,          -- cache of entitlements; source of truth = app.entitlements
  created_at     timestamptz not null default now(),
  last_seen_at   timestamptz,
  deleted_at     timestamptz           -- soft delete during 14-day grace window
);

-- ---------- 2. Islands ----------
create table app.islands (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null unique references app.profiles(user_id) on delete cascade,
  seed             bigint   not null,
  gen_version      smallint not null,   -- worldgen algorithm version; NEVER reuse numbers
  snapshot_version int      not null default 0,
  snapshot_key     text,                -- R2 key of current snapshot
  snapshot_sha256  bytea,
  snapshot_bytes   int,
  edit_count       int      not null default 0,
  visibility       smallint not null default 1,   -- 0 private, 1 friends, 2 public
  updated_at       timestamptz not null default now()
);

create table app.island_snapshots (
  island_id  uuid not null references app.islands(id) on delete cascade,
  version    int  not null,
  r2_key     text not null,
  bytes      int  not null,
  sha256     bytea not null,
  created_at timestamptz not null default now(),
  primary key (island_id, version)
);
-- optional hot tail when not using an IslandDO (compact into snapshot hourly)
create table app.island_edit_chunks (
  island_id uuid not null references app.islands(id) on delete cascade,
  seq       bigint not null,
  edits     bytea  not null,            -- packed + zstd
  n         smallint not null,
  author_id uuid,
  created_at timestamptz not null default now(),
  primary key (island_id, seq)
);

-- ---------- 3. Social graph ----------
create table app.friendships (
  user_lo       uuid not null references app.profiles(user_id) on delete cascade,
  user_hi       uuid not null references app.profiles(user_id) on delete cascade,
  status        text not null check (status in ('pending','accepted')),
  requested_by  uuid not null,
  created_at    timestamptz not null default now(),
  responded_at  timestamptz,
  primary key (user_lo, user_hi),
  check (user_lo < user_hi),
  check (requested_by in (user_lo, user_hi))
);
create index on app.friendships (user_hi, status);            -- PK covers (user_lo, ...)
create index on app.friendships (user_lo, status) where status = 'pending';

create table app.blocks (
  blocker uuid not null references app.profiles(user_id) on delete cascade,
  blocked uuid not null references app.profiles(user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked)
);
create index on app.blocks (blocked);

-- Live parties live in a PartyDO. Invites are persisted only so offline friends can see them.
create table app.party_invites (
  id          uuid primary key default gen_random_uuid(),
  party_id    text not null,
  from_user   uuid not null references app.profiles(user_id) on delete cascade,
  to_user     uuid not null references app.profiles(user_id) on delete cascade,
  status      text not null default 'pending' check (status in ('pending','accepted','declined','expired')),
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '10 minutes'
);
create index on app.party_invites (to_user, expires_at) where status = 'pending';
-- pg_cron: delete from app.party_invites where expires_at < now() - interval '1 day';

-- ---------- 4. Chat (short retention) ----------
create table app.chat_messages (
  id           bigint generated always as identity,
  channel_type smallint not null,          -- 1 party, 2 island, 3 dm
  channel_id   text not null,
  sender_id    uuid,                       -- null after account deletion
  body         text not null check (char_length(body) <= 280),
  flagged      boolean not null default false,
  created_at   timestamptz not null default now(),
  primary key (created_at, id)
) partition by range (created_at);
create index on app.chat_messages (channel_type, channel_id, created_at desc);
create index on app.chat_messages (sender_id, created_at desc);   -- export/delete + moderation
-- Daily partitions via pg_partman or a cron-made function; retention = DROP PARTITION after 14 days
-- (instant, no vacuum bloat). Writer: PartyDO flushes in batches of up to 20 msgs / 5 s.
-- Past ~100k MAU, move hot chat into DO SQLite and keep only reported excerpts in Postgres.

-- ---------- 5. Economy: wallet, ledger, inventory ----------
create table app.items (
  sku        text primary key,
  kind       text not null,                -- hat, tile, pet...
  price_soft int  check (price_soft >= 0), -- null = not purchasable
  plus_only  boolean not null default false, -- equip requires entitlement; ownership kept
  active     boolean not null default true,
  meta       jsonb not null default '{}'
);
create table app.wallets (
  user_id  uuid not null references app.profiles(user_id) on delete cascade,
  currency text not null check (currency in ('coins')),
  balance  bigint not null default 0 check (balance >= 0),
  version  bigint not null default 0,
  primary key (user_id, currency)
);
create table app.ledger_entries (            -- append-only
  id              bigint generated always as identity primary key,
  user_id         uuid   not null,         -- no FK: ledger survives for audit; pseudonymised on deletion
  currency        text   not null,
  delta           bigint not null check (delta <> 0),
  balance_after   bigint not null check (balance_after >= 0),
  reason          text   not null,         -- earn_party, purchase, plus_stipend, admin_adjust, refund
  ref             text,                    -- sku / party id / paddle txn id
  idempotency_key text   not null unique,  -- e.g. earn:party:{pid}:{uid}, purchase:{client_uuid}, paddle:{event_id}
  created_at      timestamptz not null default now()
);
create index on app.ledger_entries (user_id, id desc);
revoke update, delete, truncate on app.ledger_entries from public;   -- plus a BEFORE UPDATE/DELETE trigger that raises

create table app.inventory (
  user_id     uuid not null references app.profiles(user_id) on delete cascade,
  sku         text not null references app.items(sku),
  qty         int  not null default 1 check (qty > 0),
  acquired_at timestamptz not null default now(),
  source      text not null,
  primary key (user_id, sku)
);
create table app.earn_daily (                -- server-side earn caps per source
  user_id uuid not null, day date not null, source text not null, amount int not null default 0,
  primary key (user_id, day, source)
);

create or replace function app.ledger_apply(
  p_user uuid, p_currency text, p_delta bigint, p_reason text, p_ref text, p_idem text)
returns table(entry_id bigint, balance bigint, replayed boolean)
language plpgsql security definer set search_path = app, pg_temp as $$
declare v_bal bigint; v_old_id bigint; v_old_bal bigint; v_id bigint;
begin
  select e.id, e.balance_after into v_old_id, v_old_bal
    from app.ledger_entries e where e.idempotency_key = p_idem;
  if found then return query select v_old_id, v_old_bal, true; return; end if;

  insert into app.wallets(user_id, currency) values (p_user, p_currency) on conflict do nothing;
  select w.balance into v_bal from app.wallets w
    where w.user_id = p_user and w.currency = p_currency for update;   -- serialises per wallet

  select e.id, e.balance_after into v_old_id, v_old_bal                -- re-check under the lock
    from app.ledger_entries e where e.idempotency_key = p_idem;
  if found then return query select v_old_id, v_old_bal, true; return; end if;

  if v_bal + p_delta < 0 then raise exception 'insufficient_funds' using errcode = 'P0001'; end if;
  update app.wallets set balance = balance + p_delta, version = version + 1
    where user_id = p_user and currency = p_currency;
  insert into app.ledger_entries(user_id, currency, delta, balance_after, reason, ref, idempotency_key)
    values (p_user, p_currency, p_delta, v_bal + p_delta, p_reason, p_ref, p_idem)
    returning id into v_id;
  return query select v_id, v_bal + p_delta, false;
end $$;

create or replace function app.purchase_item(p_user uuid, p_sku text, p_idem text)
returns jsonb language plpgsql security definer set search_path = app, pg_temp as $$
declare v_price int; v_active boolean; v_res record;
begin
  select price_soft, active into v_price, v_active from app.items where sku = p_sku;
  if v_price is null or not v_active then raise exception 'not_purchasable'; end if;
  if exists (select 1 from app.inventory where user_id = p_user and sku = p_sku)
     and not exists (select 1 from app.ledger_entries where idempotency_key = p_idem)
  then raise exception 'already_owned'; end if;
  select * into v_res from app.ledger_apply(p_user, 'coins', -v_price::bigint, 'purchase', p_sku, p_idem);
  insert into app.inventory(user_id, sku, source) values (p_user, p_sku, 'purchase')
    on conflict do nothing;                  -- debit + grant in ONE transaction
  return jsonb_build_object('balance', v_res.balance, 'replayed', v_res.replayed);
end $$;
-- Nightly audit job: for every wallet, sum(ledger.delta) = balance, else alert.

-- ---------- 6. Subscriptions / entitlements ----------
create table app.paddle_customers (
  user_id uuid primary key references app.profiles(user_id) on delete cascade,
  paddle_customer_id text not null unique
);
create table app.subscriptions (
  paddle_subscription_id text primary key,
  user_id        uuid not null references app.profiles(user_id) on delete cascade,
  status         text not null,            -- active, trialing, past_due, paused, canceled
  price_id       text not null,
  current_period_start timestamptz,
  current_period_end   timestamptz,
  next_billed_at       timestamptz,
  scheduled_change     jsonb,              -- e.g. {"action":"cancel","effective_at":...}
  canceled_at    timestamptz,
  last_event_id  text not null,
  last_event_at  timestamptz not null,     -- occurred_at of last applied event (monotonic guard)
  raw            jsonb
);
create index on app.subscriptions (user_id);
create table app.entitlements (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references app.profiles(user_id) on delete cascade,
  key        text not null,                -- 'plus'
  source     text not null check (source in ('subscription','gift','admin')),
  source_ref text not null,                -- subscription id / gift id / admin note
  starts_at  timestamptz not null,
  expires_at timestamptz not null,
  revoked_at timestamptz, revoked_reason text,
  unique (source, source_ref)
);
create index on app.entitlements (user_id, key) where revoked_at is null;
create table app.gifts (
  id uuid primary key default gen_random_uuid(),
  paddle_transaction_id text not null unique,
  gifter_id uuid not null, recipient_id uuid not null,
  months smallint not null, status text not null default 'paid',  -- paid, delivered, refunded
  created_at timestamptz not null default now()
);
create table app.webhook_events (
  event_id     text primary key,           -- Paddle evt_...; the dedupe key
  event_type   text not null,
  occurred_at  timestamptz not null,
  received_at  timestamptz not null default now(),
  processed_at timestamptz,
  attempts     int not null default 0,
  last_error   text,
  payload      jsonb not null
);
create index on app.webhook_events (processed_at) where processed_at is null;

-- ---------- 7. Moderation, sanctions, audit ----------
create table app.reports (
  id             uuid primary key default gen_random_uuid(),
  reporter_id    uuid references app.profiles(user_id) on delete set null,
  target_user_id uuid references app.profiles(user_id) on delete set null,
  context_type   text not null,            -- chat, island, nickname
  context_ref    text,
  reason         text not null,
  evidence       jsonb,                    -- snapshot of the last N chat lines at report time
  status         text not null default 'open',
  created_at     timestamptz not null default now(),
  handled_by     text, handled_at timestamptz, resolution text
);
create index on app.reports (status, created_at);
create index on app.reports (target_user_id);
create table app.user_sanctions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app.profiles(user_id) on delete cascade,
  kind text not null check (kind in ('mute','chat_ban','ban')),
  reason text, report_id uuid references app.reports(id),
  starts_at timestamptz not null default now(), ends_at timestamptz,
  created_by text not null, revoked_at timestamptz
);
create index on app.user_sanctions (user_id) where revoked_at is null;
create table app.audit_log (                 -- append-only, monthly partitions
  id bigint generated always as identity,
  at timestamptz not null default now(),
  actor_type text not null,                -- admin, system, user
  actor_id text not null,
  action text not null, target_type text, target_id text,
  ip_hash bytea,                           -- HMAC with rotating key, never raw IP
  meta jsonb not null default '{}',
  primary key (at, id)
) partition by range (at);
revoke update, delete, truncate on app.audit_log from public;

-- ---------- 8. Compliance ----------
create table app.data_jobs (                 -- export + deletion jobs
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null, kind text not null check (kind in ('export','delete')),
  status text not null default 'queued', created_at timestamptz not null default now(),
  run_after timestamptz, result_key text, expires_at timestamptz
);
create table app.deletion_tombstones (       -- re-apply after any backup restore
  user_hash bytea primary key,             -- HMAC(user_id)
  deleted_at timestamptz not null default now()
);
```

### 3.4 RLS and exposure matrix

Default for all tables: `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` with **no** policies, in a schema that anon/authenticated cannot use. Server-only means the table is reachable only by the `app_*` roles.

| Table | Exposure | Notes |
|---|---|---|
| profiles | Server-only (public columns served by API) | If you ever expose a view, `security_invoker = true`, and only handle/display_name/avatar. |
| islands, island_snapshots, island_edit_chunks | Server-only | Visibility enforced in the API and IslandDO. |
| friendships, blocks, party_invites | Server-only | Block checks must run in every social path. |
| chat_messages | Server-only | Writer = PartyDO; readers = API (history) and admin. |
| items | Server-only (cached by API) | Catalog is also shipped as static JSON to the client. |
| wallets, ledger_entries, inventory, earn_daily | Server-only, strict | Only `ledger_apply`/`purchase_item` functions mutate; revoke direct INSERT/UPDATE for `app_api`. |
| paddle_customers, subscriptions, entitlements, gifts, webhook_events | Server-only, billing role writes | Admin read-only. |
| reports, user_sanctions, audit_log | Server-only; admin role | `audit_log` insert-only. |
| data_jobs, deletion_tombstones | Server-only | |
| `auth.*` | Supabase-managed | Do not add custom columns or triggers that expose it; purge `auth.audit_log_entries` older than 30 days (stores IPs) [I]. |

Supabase pitfalls to defend against (each is a lint in CI):
1. A table in an exposed schema without RLS (CVE-2025-48757 class, 170 of 1,645 scanned Lovable apps [S]).
2. `service_role` or DB URL in the client bundle (Vite `VITE_*` variables are public) [S].
3. Views run as the view owner and bypass RLS unless `security_invoker` is set; `SECURITY DEFINER` functions in exposed schemas are callable via RPC [I].
4. `to authenticated` policies admit anonymous users because they use the `authenticated` role [V]. Moot for you if guests never exist in `auth.users`; keep it that way.
5. Default mailer: about 2 emails/hour and pre-authorized recipients only [S]. Configure SMTP before any beta.
6. Free projects pause after about a week of inactivity [S]. Fine for staging, never for prod.
7. Spend cap: provisioned items (compute, PITR, custom domains) sit outside it [S]; set a billing alert.

---

## 4. Auth flows

### 4.1 Token model

| Token | Issuer | Lifetime | Carries | Used for |
|---|---|---|---|---|
| Supabase access JWT | Supabase Auth (ES256, JWKS [V]) | 15-60 min (set in dashboard) | `sub`, `email`, `aal`, `session_id` | HTTP API only |
| Supabase refresh token | Supabase Auth | rotating, time-boxed | | supabase-js in localStorage |
| Guest token | your Worker (Ed25519) | 24 h | `sub=g_<ulid>`, `role=guest`, `nick`, `jti` | HTTP API (limited scope) and ticket minting |
| **Realtime ticket** | your Worker (Ed25519, key distinct from guest key) | **30-60 s, single-use** | `sub`, `kind` (user/guest), `nick`, `plus` (bool), `jti`, `exp`, `aud=rt` | WebSocket handshake only |

Why not hand the Supabase JWT to the DO: it is long-lived relative to a handshake, carries more claims than the DO needs, ties the realtime layer to the auth vendor, and cannot reflect bans until it expires. The Worker is the policy point.

### 4.2 Guest

```
Client                         Worker api                         
 | POST /api/guest {nick, turnstile}                              
 |------------------------------>| verify Turnstile; nick filter; rate limit by IP (binding)
 |                               | token = sign(sub=g_ULID, role=guest, nick, exp=24h)
 |<------------------------------| 200 {token}                    (no DB write)
 | store token in memory (+localStorage for refresh convenience)
 | progress saved ONLY locally: IndexedDB {seed, gen_version, edits[], cosmetics[]}
```
Guest rights: play own local island, join parties via invite code/link, preset-phrase or filtered chat (or none if `minor_mode`), no friend requests, no inventory writes, no purchases. Guest earn is optional: a PartyDO can sign a small "earn receipt" (`{guest_ulid, amount, nonce}`) that is claimable once on upgrade, capped (say 100 coins).

### 4.3 Google and email

**Google:** use Supabase's redirect OAuth flow started by a user click. Do not preload Google's One Tap script on page load, because that sends the visitor's IP to Google before any interaction (the Munich Google Fonts ruling is the usual cited precedent [I]). Add a Supabase custom domain (paid add-on, about $10/month [I]) so the consent screen shows your domain rather than `<ref>.supabase.co`.

**Email:** primary = **6-digit OTP code** typed into the game (Supabase `signInWithOtp` with the `{{ .Token }}` template [I]). Reasons: mail-scanner prefetch (Outlook SafeLinks etc.) can consume single-use magic links; a link often opens in a different browser profile than the game tab; the code keeps the user in the game. Offer a magic link as secondary and password as optional. Custom SMTP via Resend/Postmark/SES (SPF, DKIM, DMARC on a dedicated sending subdomain, `eu` region where offered [I]).

### 4.4 Upgrade guest to account

```
1. User taps "Save my island" -> choose Google or email OTP.
2. Sign-in completes; client holds Supabase JWT and still has local progress + guest token.
3. POST /api/account/claim-guest   Authorization: Bearer <supabase JWT>
      body: { guestToken, progress: {seed, gen_version, edits (compressed), cosmetics}, earnReceipts[] }
4. Worker: verify JWT; verify guestToken signature (expiry may be ignored within 7 days);
   validate progress: schema, size <= N KB, edits <= cap, gen_version supported, cosmetics in catalog;
   within ONE SQL transaction: create profile if absent, create island if absent
   (if the account already has an island, return 409 and let the user choose keep-old / replace / new slot),
   upload snapshot to R2, redeem earn receipts via ledger_apply (idempotency key = receipt nonce).
5. Mark claim done (idempotency key = hash(guestToken.jti)); client deletes local guest progress only after 200.
```
Edge cases: user signs in with an email that already has an account (they are signing in, not signing up; offer the conflict choice); two tabs claiming concurrently (idempotency key); OAuth email already registered with password (Supabase auto-link rules: require verified emails on both sides; Better Auth had an account-takeover bug in exactly this area [S], so if you ever switch, disable implicit linking).

**If you insist on server-side anonymous users instead:** Supabase `signInAnonymously` then `linkIdentity({provider:'google'})` or `updateUser({email})`; user id is preserved so progress stays attached [V]. Costs: each guest is an `auth.users` row, likely MAU-billed [S], needs captcha, and all RLS must check `is_anonymous` [V].

### 4.5 Session handling with the realtime layer

```
Client                  Worker api                    PartyDO (Durable Object)
 | POST /api/rt/ticket {party}  Authorization: Bearer <JWT or guest token>
 |-------------------->| verify JWT/guest; load sanctions (KV/DO cache, 30 s TTL);
 |                     | reject if banned; check party membership/invite;
 |                     | mint ticket {sub,kind,nick,plus,jti,aud=rt,exp=now+45s}
 |<--------------------| {ticket, wsUrl}
 | wss://rt.../party/ID   (ticket NOT in the URL: send as first WS message within 5 s,
 |                         or in Sec-WebSocket-Protocol; URLs end up in logs)
 |------------------------------------------------------>| verify sig+exp+aud; jti unseen (DO stores jti for 2 min);
 |                                                         ws.serializeAttachment({sub, nick, plus, tokenExp})
 |<------------------------------------------------------| "welcome"
 | every ~10 min: client sends fresh ticket on same socket -> DO swaps attachment (no reconnect)
 | on ban/unfriend/block: Worker -> DO RPC "revoke(sub)" -> DO closes sockets with code 4401
```
Rules: DO trusts only the signed ticket; no DB call on connect; DO caches `plus` from the ticket and learns of changes at the next refresh; sensitive writes the DO makes (earn claims, chat flush) use idempotency keys derived from DO-local state (`earn:party:{partyId}:{uid}`); rate-limit per socket inside the DO; public keys rotate via `kid` header, two active keys.

**Where tokens live in the browser:** supabase-js defaults to localStorage. For a game with no user-generated HTML (nicknames/chat rendered as text) XSS risk is modest; the alternative is an httpOnly cookie session minted by your Worker on a same-site API subdomain, which adds CSRF handling and a cookie. Under TDDDG §25 a login token needed for the service the user expressly requested is normally exempt from consent [S], so neither forces a banner on its own.

---

## 5. Paddle integration

### 5.1 Setup

- Products: one product "Tinyholm+", prices: monthly EUR 2.99 and annual about EUR 24.99-29.99 (default to annual in the UI; see economics below). Base price in EUR, enable automatic currency conversion for local currencies (Paddle supports 30 currencies [S]); set the account to show tax-inclusive prices for EU buyers automatically [V changelog 2025-10].
- Sandbox environment mirrors staging; live mirrors prod; separate API keys, separate notification destinations and secrets.
- Retain/dunning: choose "pause" or "cancel" at the end of recovery; canceled subscriptions cannot be reinstated, so users must start a new one [V].
- Customer portal link or API cancel/pause in-game so cancellation is one click (German "Kuendigungsbutton" duty for online consumer contracts, §312k BGB [I]; ask counsel whether Paddle's portal satisfies it).
- Product review: ask Paddle in writing about games, virtual-item gifting and sub-$10 pricing.

### 5.2 Checkout flow

```
1. Only signed-in, non-guest users see "Get Tinyholm+" (guests get the upgrade prompt first).
2. Show localised, tax-inclusive price via Paddle.js PricePreview (pass country; "EUR 2.99/month incl. VAT").
3. Show your own pre-checkout notice (see 5.5), then lazy-load Paddle.js only now (no third-party scripts before the click).
4. Client: POST /api/billing/checkout {plan}
   Worker: ensure paddle_customers row (create customer with verified auth email),
           POST https://api.paddle.com/transactions
             { items:[{price_id, quantity:1}], customer_id, custom_data:{user_id:<uuid>, kind:'subscription'} }
           return transaction_id   <- user_id is set server-side, cannot be edited in devtools
5. Client: Paddle.Checkout.open({ transactionId, settings:{ displayMode:'overlay', successUrl:'/plus/thanks' } })
6. Success page polls GET /api/me/entitlements for up to ~30 s (webhook race), then shows Plus.
   Never grant entitlement from the client-side checkout.completed event.
```
(Opening a checkout from a server-created transaction id is my recollection of the Paddle.js API; confirm in current Paddle.js docs [I]. Passing `customData` straight from the browser also works [S] but is attacker-editable.)

### 5.3 Webhook handling

Verification and delivery [V unless noted]: header `Paddle-Signature: ts=<unix>;h1=<hex>`; signed payload is `ts + ":" + rawBody`, HMAC-SHA256 with the destination secret; verify against the exact raw bytes; respond 2xx within 5 seconds; deliveries are at-least-once; events can arrive out of order, so use `occurred_at`; dedupe on `event_id`; failed deliveries can be replayed via API; Paddle publishes source IPs (live and sandbox lists differ) and you can allowlist them; live retries about 60 over 3 days [S]. A third-party report saw `subscription.activated` arrive before `subscription.created` in production [S], so every handler must tolerate being the first event it sees for an entity.

Events to subscribe to: `subscription.created|activated|updated|canceled|past_due|paused|resumed`, `transaction.completed` (and `transaction.paid` if you want the earliest paid signal [S]), `adjustment.created|updated`, optionally `customer.updated`.

```ts
// Worker route: POST /webhooks/paddle
export async function paddleWebhook(req: Request, env: Env, ctx: ExecutionContext) {
  const raw = await req.text();                                   // RAW body, before any JSON.parse
  const sigHeader = req.headers.get('Paddle-Signature') ?? '';
  const parts = Object.fromEntries(sigHeader.split(';').map(kv => kv.split('=') as [string, string]));
  const ts = Number(parts.ts);
  if (!ts || Math.abs(Date.now() / 1000 - ts) > 300) return new Response('stale', { status: 400 });

  const key = await crypto.subtle.importKey('raw', enc(env.PADDLE_WEBHOOK_SECRET),
                { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = hex(await crypto.subtle.sign('HMAC', key, enc(`${ts}:${raw}`)));
  // Support several h1 values / two secrets during rotation; constant-time compare
  if (!allH1(sigHeader).some(h => timingSafeEqual(h, mac))) return new Response('bad sig', { status: 401 });

  const evt = JSON.parse(raw);        // { event_id, event_type, occurred_at, data }
  // 1. durable receipt + dedupe (idempotent)
  const inserted = await sql`
     insert into app.webhook_events(event_id,event_type,occurred_at,payload)
     values (${evt.event_id},${evt.event_type},${evt.occurred_at},${raw}::jsonb)
     on conflict (event_id) do nothing returning 1`;
  if (!inserted.length) return new Response('dup', { status: 200 });     // already received
  // 2. hand off; ack fast (<5 s). Queue consumer retries with backoff on failure.
  await env.PADDLE_QUEUE.send({ event_id: evt.event_id });
  return new Response('ok', { status: 200 });
}

// Queue consumer (at-least-once, so everything below must be idempotent)
async function process(eventId: string) {
  const evt = await loadEvent(eventId);
  if (evt.processed_at) return;
  const d = evt.payload.data;
  await sql.begin(async tx => {
    const userId = await resolveUser(tx, d);   // d.custom_data.user_id, else paddle_customers by d.customer_id,
                                               // else park as needs_review (do not drop)
    switch (evt.event_type) {
      case 'subscription.created': case 'subscription.activated': case 'subscription.updated':
      case 'subscription.past_due': case 'subscription.paused': case 'subscription.resumed':
      case 'subscription.canceled':
        // upsert, never insert; monotonic guard against out-of-order delivery
        await tx`insert into app.subscriptions(paddle_subscription_id,user_id,status,price_id,
                   current_period_start,current_period_end,next_billed_at,scheduled_change,canceled_at,
                   last_event_id,last_event_at,raw)
                 values (${d.id},${userId},${d.status},${d.items[0].price.id},
                   ${d.current_billing_period?.starts_at},${d.current_billing_period?.ends_at},
                   ${d.next_billed_at},${d.scheduled_change},${d.canceled_at},
                   ${evt.event_id},${evt.occurred_at},${d})
                 on conflict (paddle_subscription_id) do update set
                   status=excluded.status, price_id=excluded.price_id,
                   current_period_start=excluded.current_period_start,
                   current_period_end=excluded.current_period_end, next_billed_at=excluded.next_billed_at,
                   scheduled_change=excluded.scheduled_change, canceled_at=excluded.canceled_at,
                   last_event_id=excluded.last_event_id, last_event_at=excluded.last_event_at, raw=excluded.raw
                 where app.subscriptions.last_event_at <= excluded.last_event_at`;
        await recomputePlus(tx, userId);       // derive entitlement from subscription rows
        break;

      case 'transaction.completed':
        if (d.custom_data?.kind === 'gift') await grantGift(tx, d);          // one-time price
        else if (d.subscription_id)                                           // monthly perk, once per period
          await tx`select * from app.ledger_apply(${userId},'coins',${PLUS_STIPEND},'plus_stipend',${d.id},
                                                  ${'plus_stipend:' + d.id})`;
        break;

      case 'adjustment.created': case 'adjustment.updated':
        // d.action: refund | chargeback | chargeback_warning | chargeback_reverse | credit | credit_reverse
        if (d.status === 'approved' &&
            ['refund', 'chargeback', 'chargeback_warning'].includes(d.action)) {
          await revokeForTransaction(tx, d.transaction_id, d.action);        // revoke entitlement, mark gift refunded,
          if (d.action !== 'refund') await flagPayment(tx, userId);          // optional: cancel sub via API, strike count
        } else if (d.action === 'chargeback_reverse') await restoreForTransaction(tx, d.transaction_id);
        break;                                                               // refunds start pending_approval [V]
    }
    await tx`update app.webhook_events set processed_at=now() where event_id=${eventId}`;
  });
}
```

Entitlement derivation (`recomputePlus`):

| Subscription state | Plus until |
|---|---|
| active / trialing | `current_period_end` |
| active with `scheduled_change.action = 'cancel'` | `current_period_end` (they paid for it) |
| past_due | `current_period_end + 7 days` grace, matching Paddle's roughly one-week recovery window [V]; then follows Retain's outcome |
| paused / canceled | `least(now(), current_period_end)` |
| refunded / charged-back transaction covering the latest period | revoke now |

Take the maximum across all of the user's subscriptions and active gift/admin entitlements; write `profiles.plus_until` as a cache. The realtime ticket reads that cache.

**Reconciliation (defence in depth):** a Cron Trigger every 6 h lists subscriptions from the Paddle API for users whose local row is `active/past_due/trialing` and `last_event_at` is stale, and replays any diff through the same upsert; a daily job polls Paddle's `/events` endpoint [S] for events missing from `webhook_events`; alert on any `webhook_events` row unprocessed for more than 15 min or with `attempts > 5`. Rotation: create a second notification destination with a new secret, accept both for a day, delete the old one.

### 5.4 Refunds, cancellations, chargebacks

- **Cancellation:** user-initiated cancel sets `scheduled_change` and the sub stays active until period end; no action beyond recompute.
- **Refund:** adjustments start `pending_approval` on live accounts [V]; act when `status = approved`. Full refund of the latest period revokes Plus immediately. Do not claw back coins already earned or stipends; instead make `plus_only` items equip-gated (ownership kept, equip requires entitlement).
- **Chargeback:** Paddle is liable and contests automatically; your balance is debited for amount + fee [V]. Treat `chargeback_warning` as a refund (dispute is already treated as refunded [V]); on `chargeback_reverse` restore. Repeat offenders: block Plus purchase on that account.
- **Gift chargebacks** are the classic stolen-card laundering path: limit gifts (e.g. 3 per gifter per 30 days), require an account older than 7 days, and revoke the recipient's gift entitlement on dispute.

### 5.5 EU consumer law at checkout

- Right of withdrawal: 14 days for the first subscription payment under EU/UK rules; the right can end once digital delivery has begun only with the buyer's express consent and acknowledgement [S, Paddle refund policy]. Paddle's own checkout terms carry consent language [S], but add your own line next to the button: "Tinyholm+ starts immediately. By subscribing you ask us to start now and acknowledge you lose your withdrawal right once the service has started." Have counsel finalise the wording (BGB §356(5) logic [I]).
- Price display: always show the VAT-inclusive total to EU consumers (Paddle automatic inclusive/exclusive display [V]); state billing period, auto-renewal and how to cancel before the click.
- Minors: subscription terms should require adult status; Paddle's buyer terms apply to the buyer [I].

### 5.6 Economics of EUR 2.99

Assumptions: DE VAT 19%, $0.50 = EUR 0.43, fee on tax-inclusive total [V example], fee 5% + $0.50 [S].

| Plan | Gross | VAT | Paddle fee | Net to you | Fee as % of ex-VAT price |
|---|---|---|---|---|---|
| Monthly EUR 2.99 | 2.99 | 0.48 | 0.58 | **1.93** | 23% |
| Monthly EUR 3.99 | 3.99 | 0.64 | 0.63 | 2.72 | 19% |
| Annual EUR 24.99 | 24.99 | 3.99 | 1.68 | **19.32** (1.61/month) | 8% |
| Annual EUR 29.99 | 29.99 | 4.79 | 1.93 | 23.27 | 8% |

Take-aways: the flat component makes EUR 2.99 monthly noticeably worse than any annual plan; a EUR 3.99 monthly price recovers about EUR 0.80/payer/month for the same cost structure. Default the toggle to annual, show the "per month" equivalent, and ask Paddle about the bespoke sub-$10 terms. Stripe Managed Payments might land at about EUR 0.42-0.47 on the same EUR 2.99 [I] but adds eligibility and maturity risk (2.2).

### 5.7 Gifting a subscription

Paddle Billing has no gift feature that I could find in docs or search [S]; the subscription belongs to the payer's customer record. Workable design:
1. Sell **one-time (non-recurring) prices**: "Tinyholm+ gift, 1 month" / "12 months", with the recipient chosen by handle, not email.
2. Server creates the transaction with `custom_data = { kind:'gift', gifter_id, recipient_id, months }`; the buyer is the gifter, the beneficiary is the recipient.
3. On `transaction.completed`: insert `gifts` and an `entitlements` row (`source='gift'`), `starts_at = greatest(now(), existing expiry)` (stacks), `expires_at = starts_at + months`. Recipient gets an in-game notification. No auto-renew, so no payer/beneficiary lifecycle mismatch.
4. Refund or chargeback: revoke the entitlement and mark the gift refunded.
5. Do **not** issue redeemable gift codes in v1. They look like vouchers/stored value, which one compliance summary lists as prohibited on Paddle [S, unverified], and they are fraud magnets.
6. Checks: friend-only gifting (or accepted friend request) limits abuse; confirm with Paddle that third-party-beneficiary one-time purchases are within AUP and EU withdrawal handling works when the beneficiary is not the buyer.

---

## 6. Costs at 1k / 10k / 100k / 1M MAU

Assumptions [I]: DAU/MAU 20%; 40% of MAU register (guests are free); 2% of MAU pay (60% monthly, 40% annual, blended net about EUR 1.80/payer/month after VAT and Paddle fees); about 600 HTTP API calls per MAU per month; peak concurrency about 2% of MAU. Realtime cost is the least certain line and depends on message rate; batch client updates (about 5-10 Hz position, deltas only).

| Monthly, USD | 1k | 10k | 100k | 1M |
|---|---|---|---|---|
| Supabase plan + compute (Pro $25 includes a $10 credit [S]; Micro to Small to Medium to Large/XL) | 25 | 30 | 85 (Medium) | 135-235 (Large/XL) [I] |
| Supabase Auth overage ($0.00325/MAU over 100k [V]; 40% registered) | 0 | 0 | 0 | about 975 (up to 2,900 if all MAU count) |
| PITR add-on (7 days) [V] | 0 (use dumps) | 100 once revenue exists | 100-200 | 200-400 |
| Supabase DB size/egress overage [S] | 0 | 0 | 0-20 | 50-300 |
| Cloudflare Workers (requests/CPU, $5 base [V]) | 5 | 5-8 | 20-40 | 200-450 |
| Durable Objects (requests, duration, SQLite) [V rates; usage I] | 0-3 | 5-15 | 60-200 | 800-2,500 |
| R2 (islands, exports, dumps) [S] | 0 | 1 | 5 | 20-50 |
| Email (Resend free to Pro to Scale) [S] | 0 | 20 | 35-90 | 300-800 |
| Domain, Turnstile (free), Cloudflare Access (free tier [I]), monitoring | 2 | 5 | 20 | 100 |
| **Infra total (Supabase stack)** | **about 30** | **about 70 (170 with PITR)** | **about 350-600** | **about 2,800-7,500** |
| Paddle fees (already netted in payer revenue) | n/a | n/a | n/a | n/a |
| Net subscription revenue (2% payers x about EUR 1.80) | about 36 | about 360 | about 3,600 | about 36,000 |
| Infra as % of net revenue | about 80% | about 20-45% | about 10-17% | about 8-20% |

Alternative B (D1 + Better Auth, Cloudflare only) [I]: roughly $0-5, $10-30, $150-350, $1,800-5,000 (no Supabase or auth overage; realtime and email dominate). Differences become large only at the extremes: about $25/month saved at launch, about $1-3k/month saved at 1M. At 1M MAU the D1 option additionally needs sharding past the 10 GB per-DB cap [V].

Reading the table: below 10k MAU the bill is trivial in absolute terms but large relative to revenue, so spend nothing optional (no PITR, free Resend tier, staging on the free Supabase project). Above 100k, DO realtime and email overtake the database. At 1M the Supabase Auth overage (about $1-3k) is the first line worth engineering away.

---

## 7. Risks

| # | Risk | Likelihood / impact | Mitigation |
|---|---|---|---|
| 1 | **Minors and chat.** Default Art. 8 age is 16, Germany appears not to lower it [S]; DSA minor-protection duties and German youth-media law may apply [I, not researched]. A cute voxel game will attract under-16s. | High / high | Guest play without personal data; age gate with birth year only; `minor_mode` (preset-phrase chat or friends-only chat) by default; no marketing/analytics profiling; parental-consent path or 16+ accounts only; counsel review before launch. |
| 2 | **Paddle small-ticket economics and policy** (sub-$10 custom pricing, games/vouchers AUP, payout threshold, monthly payouts) [S]. | Medium / high | Ask Paddle sales in writing before building gifting; default to annual; keep a Stripe Managed Payments adapter boundary in code (`entitlements` is vendor-neutral). |
| 3 | **Supabase RLS/key misconfiguration** (section 3.4). | Medium / catastrophic | Private schema, deny-all RLS, no service_role, CI lint (`supabase db lint`, splinter advisors [I]), secret scanning, pen-test your own API with another user's JWT. |
| 4 | **Economy exploits** (double-claim, replay, race on purchase, bot farming of coins). | High / medium | Idempotency keys, row locks, server-side earn caps, no trading, nightly ledger audit, `admin_adjust` entries only through audited path. |
| 5 | **Webhook failure modes**: bad ordering, duplicate delivery, lost events, secret leak. | Medium / high | Section 5.3: dedupe, monotonic guard, reconcile cron, alerts, rotation runbook, IP allowlist as a secondary check. |
| 6 | **Auth vendor cost cliff** ($0.00325/MAU [V]) or self-hosted auth CVEs if you switch (Better Auth had multiple account-takeover advisories in 2026 [S]). | Medium / medium | Thin auth port; switch trigger at about 150-200k registered MAU; pin and auto-update patch versions, subscribe to advisories, disable implicit account linking, require verified emails. |
| 7 | **Island data corruption** after worldgen changes or concurrent writers. | Medium / high (users lose creations) | `gen_version` pinned forever, CAS snapshot updates, immutable keys, 30-day snapshot history, per-version checksum. |
| 8 | **Realtime cost explosion** (WebSocket messages at 20:1 [S], long-lived DOs). | Medium / high at scale | Hibernation API, delta batching, per-socket rate limits, shard parties, budget alarm on DO requests. |
| 9 | **Backup gaps / restore resurrecting deleted users.** | Low / high | Dumps to R2 + Supabase daily; `deletion_tombstones` re-applied after restore; quarterly restore drill. |
| 10 | **Cross-vendor transfers and DPAs**: Supabase contracting entity reportedly Singapore [S]; Cloudflare, Google, Resend, Paddle all US-linked [I]. | Medium / medium | EU regions everywhere, SCCs/DPF in each DPA, a record of processing activities (RoPA), privacy policy lists processors. |
| 11 | **Solo bus factor / account takeover of your own vendors.** | Low / catastrophic | Hardware keys on Cloudflare, Supabase, Paddle, GitHub, registrar; recovery codes offline; second admin identity in escrow. |
| 12 | **Supabase region/outage and Worker-to-DB latency.** | Low / medium | Frankfurt co-located with Smart Placement; game keeps playing from DO state when DB is down (degrade social/economy only). |
| 13 | **Email deliverability** (OTP code not arriving). | Medium / medium | Dedicated sending subdomain, DMARC, Resend/Postmark, resend cooldown, Google sign-in as alternative, bounce handling. |
| 14 | **Paddle EU consent wording / German consumer-law specifics** (withdrawal, cancellation button). | Medium / medium | Legal review of the checkout notice and cancellation path. |

---

## 8. Operations: backups, migrations, environments, secrets

### 8.1 Backups and recovery

| Data | Primary protection | Extra | RPO / RTO |
|---|---|---|---|
| Postgres | Supabase daily backups, 7-day retention on Pro [V]; **PITR $100/month for 7 days** [V], reportedly needs at least Small compute [S] | Nightly `pg_dump --format=custom` by GitHub Actions to an R2 bucket (EU jurisdiction), encrypted with `age`, 30-day lifecycle; run `pg_restore` into a scratch DB monthly | Without PITR: RPO about 24 h; with PITR: seconds-minutes |
| R2 island blobs | Immutable keys + Postgres index; 5 versions + daily for 30 days | Weekly `rclone sync` to a second bucket/provider; R2 has no first-class versioning that I verified [I] | RPO 0 for committed versions |
| DO SQLite (live islands, inbox) | Flush to R2/Postgres every 5-30 s; DO storage has its own point-in-time bookmarks [I] | | RPO equals flush interval |
| D1 (if chosen) | Time Travel 30 days on Paid [V] | `wrangler d1 export` nightly to R2 | |

Turn PITR on when: monthly net revenue passes about EUR 500, or the ledger holds balances people would complain about losing, whichever first. Document the restore runbook (who/what/how long) and rehearse it once before launch.

### 8.2 Migrations

- SQL-first, in `supabase/migrations/*.sql` (or Atlas/drizzle-kit if you prefer TypeScript schemas; do not mix tools). Never edit an applied migration. Name by timestamp.
- Expand/contract: add nullable column, deploy code that writes both, backfill in batches, switch reads, drop later. Never `ALTER TABLE ... ADD COLUMN ... DEFAULT <volatile>` on large tables without checking your Postgres version [I].
- CI: spin Postgres (or `supabase start`), apply all migrations from zero, run pgTAP tests (RLS deny-all assertions, `ledger_apply` replay and concurrency, `purchase_item`), run `supabase db lint`, then on merge apply to staging, run a smoke test, then prod via manual approval (GitHub Environment with required reviewer).
- Take an on-demand backup/dump immediately before each prod migration.

### 8.3 Environments

| Env | Supabase | Cloudflare | Paddle | Cost |
|---|---|---|---|---|
| local | `supabase start` (Docker) | `wrangler dev` with local D1/R2/DO | sandbox + webhook tunnel (`cloudflared`) | $0 |
| staging | free project (pauses after about a week idle [S]) or Pro branch (hourly billing [I]) | `[env.staging]` Workers, separate R2/KV/Queues, Pages preview | sandbox | $0-10 |
| prod | Pro, Frankfurt | `[env.production]`, separate namespaces, R2 EU jurisdiction | live | per section 6 |

### 8.4 Seeding

`supabase/seed.sql` for fixtures, a TypeScript script (`pnpm seed`) that creates test users through the Auth admin API, and the **item catalog as versioned SQL** (`insert ... on conflict (sku) do update`) deployed by CI so catalog changes are reviewed. Ship the same catalog as static JSON to the client for display; the server is authoritative for prices.

### 8.5 Secrets

- Cloudflare: `wrangler secret put` per environment (or Secrets Store [I]); Hyperdrive config holds the DB credential; Worker never logs secrets.
- GitHub: Environments (`staging`, `production`) with required reviewer on production; only CI holds the DB migration role.
- Local: `.dev.vars` encrypted with `sops` + `age`, or `1Password` CLI; never commit; secret-scan pre-commit and in CI.
- Client bundle: only public values (Paddle client-side token, Turnstile site key, Supabase URL + publishable key). Anything prefixed `VITE_` is public.
- Rotation runbook (write it before you need it): Postgres roles, Supabase JWT signing key (staged rotation: standby then active [V]), your Ed25519 ticket keys (`kid`, two active keys), Paddle API key and webhook destinations, Resend key.
- Admin panel: separate Worker route behind Cloudflare Access (Google IdP, allow only your email, hardware key, short session; free tier covers small teams [I]), plus an application check against `ADMIN_USER_ID` and the `app_admin` DB role; every admin write goes to `audit_log`.

---

## 9. GDPR mechanics

### 9.1 Roles and DPAs

| Vendor | Role | DPA / transfer basis | Notes |
|---|---|---|---|
| Supabase | Processor for customer data; controller for its own usage data [V] | Public DPA with SCCs 2021/914, multiple versions through 2026 [V]; sign/accept in dashboard [I] | Pick Frankfurt. Contracting entity reportedly Singapore-based [S]. Auth stores IPs in `auth.audit_log_entries`/sessions [I]: purge on a schedule. |
| Cloudflare (Workers, DO, D1, R2, Pages, Access, Turnstile) | Processor | DPA incorporated into its self-serve agreement, SCCs + DPF [I, not verified in this session] | Use `eu` jurisdiction for DO, D1 and R2; note a DO ID may be logged outside the jurisdiction for billing/debugging [V]. Jurisdiction controls storage/compute, not who can respond to requests; use Regional Services if you need that [V]. |
| Paddle | **Independent controller** for buyer/payment data; passes buyer data to you on legitimate interest/consent [V Paddle GDPR page] | Its own privacy policy and terms; no processor DPA needed for standard MoR sales [S] (a processor-style DPA exists for ProfitWell/Paddle Forward products [S], not for Billing checkout) | Link Paddle's privacy policy; do not store card data; store only ids, status, price, period. Data-subject requests about payments go to Paddle. |
| Google (Sign-In) | Independent controller for the sign-in | | Disclose; click-initiated redirect only. |
| Resend / Postmark / SES | Processor | DPA available [I] | EU sending region where offered [I]. |

### 9.2 Export

`POST /api/account/export` (requires recent re-auth, 1/day): inserts a `data_jobs` row and queues it. Worker job collects `profiles`, island snapshot (copy from R2), friendships/blocks (handles only), inventory, ledger entries, chat messages the user authored within retention, subscriptions/gifts (ids and dates), reports the user filed, sanctions applied; writes a JSON + island-binary zip to R2 with a 24 h expiry; emails a link (or serves via an authenticated signed URL). Data held by Paddle is exported by Paddle.

### 9.3 Deletion

`DELETE /api/account` (re-auth + typed confirmation):
1. Immediately: `profiles.deleted_at = now()`, revoke sessions (`auth.admin.signOut`), disconnect sockets, hide from friend lists, cancel any Paddle subscription via API (tell the user refund rules).
2. After a 14-day undo window: queue hard-delete: delete `auth.users` (cascades to profile, wallets, inventory, friendships, islands, entitlements), delete R2 snapshots, clear their DO storage/inbox, null `sender_id` on chat messages (or delete outright), keep `ledger_entries.user_id` only as a one-way pseudonym (or delete if no accounting need; as MoR, Paddle holds the invoices [I]).
3. Insert `deletion_tombstones(HMAC(user_id))`. **After any restore from backup or PITR, replay tombstones** so deleted users do not resurrect.
4. Retention exceptions to document in the privacy policy: minimal ban-evasion record (pseudonymised sanction + reason) under legitimate interest [I]; backups roll off within 30 days.

### 9.4 Retention schedule (publish it)

| Data | Retention |
|---|---|
| Chat messages | 14 days (drop partitions); reported excerpts kept with the report until resolved + 90 days |
| Raw IP addresses | Not persisted by the app. Use `CF-Connecting-IP` transiently for rate limiting; store `HMAC(truncated_ip, rotating_key)` for 30 days at most. Cloudflare and Supabase keep their own logs; set the shortest practical log retention (including Supabase `auth.audit_log_entries` purge) [I]. |
| Webhook payloads | 90 days after processing, then keep only ids/status |
| Audit log | 12-24 months (admin actions; no player content) |
| Guest tokens | Stateless; nothing stored |
| Auth/sessions | Supabase-managed; time-box sessions |
| Export files | 24 hours |
| Backups | 30 days |

### 9.5 Cookies, localStorage and consent

- Auth session (supabase-js localStorage, or a session cookie) and user-initiated preferences (volume, language) are storage "strictly necessary for a service the user expressly requested" under TDDDG §25(2) and normally consent-free; the test is purpose, not technology [S]. Do not reuse the same storage for analytics.
- No analytics SDKs by default. If you want metrics, use cookieless, EU-hosted, IP-truncating analytics or server-side counts, and revisit the banner question when you add them.
- Third-party scripts only on user action: Paddle.js loads when the user clicks "Get Tinyholm+" (Paddle sets its own storage in its checkout frame); Google sign-in is a redirect, not a preloaded script; use self-hosted fonts.
- Privacy policy and imprint (Impressum) are mandatory in Germany [I]; list all processors above.
- Children: see risk 1. Collect nothing beyond nickname for guests; birth year only for accounts.

---

## 10. Verify before launch (cheap emails and dashboard checks)

1. **Paddle sales/support:** price for products under $10 (is there a flat rate or minimum?); whether fee is on gross or net of tax in your plan; AUP position on games, in-game cosmetics, gifting a one-time subscription period to another user; payout threshold and currency (EUR SEPA); EU withdrawal consent handled in-checkout vs your page; Paddle.js `transactionId` checkout and customer-portal/cancel API for your account.
2. **Supabase support/docs:** do anonymous (or any) sessions count toward MAU and how are idle refreshes counted; PITR prerequisites (compute size); DPA signing steps and contracting entity; Frankfurt exact region; whether Data API can be fully disabled.
3. **Stripe:** current status of Managed Payments (GA vs preview) for German sellers and for subscription games/virtual goods; real fee at EUR 2.99 in EUR with EU cards.
4. **Cloudflare:** Hyperdrive limits on your plan; DO WebSocket billing ratio (20:1 vs docs); D1 read replication GA status; Access free-tier user cap; DPA text.
5. **Resend/Postmark:** EU sending region, DPA, price at your projected volume.
6. **Counsel (one session):** age policy and minor chat, Impressum/privacy policy, withdrawal wording, cancellation button, retention schedule, RoPA.
7. **Test plan to run in sandbox:** replay the same `event_id` twice; deliver `subscription.updated` before `subscription.created`; deliver `canceled` then an older `updated`; send a refund while `pending_approval`; flip the webhook secret and verify rotation; run a concurrent double `purchase_item` with the same idempotency key and with different keys at a balance that covers one; restore a dump and replay tombstones.
