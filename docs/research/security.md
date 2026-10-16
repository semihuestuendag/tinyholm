# Tinyholm: Threat Model and Security, Abuse and Compliance Plan

*Prepared 2026-10-16 for the solo founder (Cologne, DE). This is defensive planning for our own product. The legal sections summarise the law; they are not legal advice. Have a German IT/media lawyer review section 5 before the first public launch and again before payments go live.*

**Evidence tags**
- **[V]**: confirmed by a primary or official source (statute text, regulator, or vendor's own docs) as it appeared in search results. WebFetch was not used, so a [V] claim was confirmed from a primary-source snippet, not a full read of the page.
- **[S]**: secondary sources (law-firm or vendor blogs, press), or a single source. These are probably right; check before relying on them.
- **[I]**: my own inference or engineering judgment, based on experience in game security.

---

## 0. Big picture

### 0.1 What we are protecting, ranked by how bad its loss would be
1. **Children and teens who use the product**: grooming, harassment, exposure of personal data (PII). This is the worst outcome on every axis: human, legal, and reputational. [I]
2. **The user database**: emails, auth identities, chat logs, friend graphs, and payment linkage. [I]
3. **Availability during a viral spike**: a cozy game that crashes or turns toxic on day 2 does not get a second chance. [I]
4. **Economy integrity**: soft currency, cosmetics, and subscription entitlements. [I]
5. **Founder accounts and secrets**: GitHub, npm, Cloudflare, Supabase, Paddle, Google, the domain registrar. One stolen session here means a full compromise. [I]
6. **Legal standing**: in Germany, Abmahnungen (paid cease-and-desist letters from competitors or consumer bodies) over the Impressum, the cancellation button, and cookie consent are a high-frequency, low-severity risk. [I]

### 0.2 Target architecture (trust boundaries)

```
 Browser (UNTRUSTED: everything here can be read, modified, replayed, botted)
   │  static assets                    │ auth + limited reads          │ game API + WebSocket
   ▼                                   ▼                               ▼
 Cloudflare Pages (static, CSP)   Supabase Auth / Data API        Cloudflare Worker "gateway"
                                   (publishable key, RLS,           ├─ verifies Supabase JWT (JWKS)
                                    explicit GRANTs only)           ├─ Turnstile siteverify
                                                                    ├─ mints short-lived room tickets
                                                                    ├─ economy/purchase/report endpoints
                                                                    └─ Paddle webhooks (signature-verified)
                                                                            │ secret key (server only)
                                                                            ▼
                                       Durable Objects: Room (<=64), Island, Matchmaker shards
                                       (authoritative sim, rate limits, schema validation, chat filter)
                                                                            │
                                                                            ▼
                                       Supabase Postgres (source of truth for accounts, islands, ledger)

 Admin: admin.<domain> (separate Pages project) + /admin/* Worker routes, both behind Cloudflare Access
```

**Design principles** [I]
- **The client is a renderer and an input device, nothing more.** Every rule that matters (movement, block edits, minigame results, currency, entitlements, chat visibility) is enforced in a Worker, a Durable Object (DO), or Postgres.
- **Default-deny everywhere.** That means explicit Postgres GRANTs, RLS on every table, an empty-by-default CSP, chat off or preset-only by default, and islands private by default.
- **One write path for valuable state.** Currency and inventory change only through one server-side function, backed by a ledger and idempotency keys.
- **Kill switches before features.** Every risky feature (guest signup, free-text chat, public rooms, visits, economy grants) gets a server-side flag that can be flipped from a phone in under 60 seconds.
- **Automate first, because there is one founder.** Moderation, alerts, and abuse handling must work while the founder sleeps.

### 0.3 Things I noticed in the current repo
- The prototype is client-only today (`three`, `vite`, `typescript`). That makes this the cheapest moment to set security foundations. [V: repo]
- `package.json` uses caret ranges (`^0.186.1`, `^8.3.4`). A lockfile (`package-lock.json` v3) exists. Pin exact versions and use `npm ci`; see section 3. [V: repo]
- `src/ui/hud.ts` uses `innerHTML` with internal constants. That is safe today. **It becomes an XSS hole as soon as any nickname, island name, or chat string goes through it.** Add a lint rule (`no-unsanitized` or a custom ESLint rule) now and render all user-generated content (UGC) with `textContent`. [V: repo, I]
- `src/main.ts` exposes `window.game` only behind `import.meta.env.DEV`. That is correct. Keep every debug or cheat hook behind compile-time `DEV` flags so it is stripped from production builds. [V: repo]
- The most recent commit mentions "sandboxed frames", which suggests a plan to embed on game portals. That changes `frame-ancestors`, cookie/storage behaviour, and age-rating needs; see open questions. [I]
- `.claude/skills/` contains vendored third-party agent skills. Treat these as supply-chain inputs: review diffs before updating, as the existing `SOURCES.md` already implies. [I]

### 0.4 Time-critical external changes
- **2026-10-30, two weeks from now:** Supabase stops auto-exposing new `public` tables to the Data API in existing projects. New tables will need an explicit `GRANT`. Existing tables keep their grants. Write migrations with explicit GRANTs from day one. [V] (Supabase changelog)
- **End of 2026:** Supabase legacy `anon`/`service_role` JWT keys are to be deprecated. Start on the new `sb_publishable_…` / `sb_secret_…` keys and asymmetric JWT signing keys. [V]
- **2026-12-31:** Google Jigsaw's Perspective API shuts down. Do not build on it. [V]
- **Since 2026-06-19:** the EU online "withdrawal function" (Directive 2023/2673, new CRD Art. 11a) applies to online distance contracts that carry a withdrawal right. [S]
- **Since 2026-09-11:** reporting obligations under the Cyber Resilience Act (CRA) apply to in-scope products. A browser game backed by SaaS is probably out of scope, but this is unconfirmed; see open questions. [S]

---

## 1. Top 12 risks (likelihood × impact, each scored 1–5)

| # | Risk | L | I | Score | Why it is likely or impactful | Primary control |
|---|---|---|---|---|---|---|
| 1 | **Database exposure through RLS or GRANT misconfiguration.** Covers tables readable or writable with the publishable key; `to authenticated using (true)` policies that anonymous users also satisfy; SECURITY DEFINER views or functions callable through RPC. | 4 | 5 | **20** | UpGuard found 16,326 Supabase databases with at least one world-readable table, over half containing PII [S]. In the Lovable case (CVE-2025-48757), 170 apps were exposed by missing RLS [V/S]. Anonymous sign-in users get the `authenticated` role [V]. | Explicit GRANTs and RLS on every table. Gate on `is_anonymous`. Keep valuable writes server-only. Run pgTAP RLS tests plus a black-box publishable-key scan in CI. Run Security Advisor/Splinter lints in CI. |
| 2 | **Child-safety harm**: grooming, PII exchange, or sexual or harassing content through chat, friend requests, island visits, or gifting. | 4 | 5 | **20** | Teens and likely under-13s will show up. Roblox faces at least 35 lawsuits over grooming [S]. The FTC fined Epic $275M under COPPA, in part for voice and text chat being on by default for kids [V/S]. | Age bands. Preset-only chat by default for guests and under-16s. Friends-only free text as an opt-in. No adult-to-minor contact with strangers. No gifting or trading. One-tap report, block, and mute, with server-side evidence capture. A global "preset-only" kill switch. |
| 3 | **Bot and flood abuse during a viral spike**: mass guest accounts, WebSocket message floods, room-join storms, a hot single DO, and runaway bills. | 4 | 4 | **16** | Gaming is a top DDoS target [S]. A DO is single-threaded with a soft limit of about 1,000 requests/s [V]. Anonymous users count toward auth MAU and DB rows [I]. | Turnstile on guest creation and ticket minting. Defer guest-account creation until it is needed. A per-connection token bucket checked before parsing. Size caps. Sharded matchmaker. WAF rule on auth and ticket endpoints. Billing alerts. Kill switches. |
| 4 | **Economy forgery or duplication**: client-trusted rewards, race conditions on spend/grant, replayed minigame results, refund or chargeback abuse. | 4 | 4 | **16** | Duping has repeatedly damaged live economies (Diablo IV suspended trading; Arc Raiders had a dupe up to 22×) [S]. | A single SECURITY DEFINER ledger function, with `UNIQUE(idempotency_key)`, `CHECK (balance >= 0)`, and atomic `UPDATE … WHERE balance + delta >= 0`. Rewards computed only in DOs. Daily caps. No trading at launch. Nightly reconciliation. |
| 5 | **Offensive UGC visible to others**: slurs spelled in blocks, swastikas (a crime to display in DE, §86a StGB), sexual shapes, hateful names or island names. | 5 | 3 | **15** | Any building game gets these within hours. LEGO Universe ran a "penis sweep" before strangers could see builds, and human moderation was its biggest cost centre [S]. | Islands private by default, visits by friends only. Generated names for minors and guests. A filter plus review queue for custom names. A report button that snapshots the build version. Build review before anything goes into public or shared spaces. |
| 6 | **Secret or key exposure**: secret key in the Vite bundle via `VITE_` or `define`, committed `.dev.vars`, keys in logs or CI output. | 3 | 5 | **15** | This is a recurring pattern in AI-generated Supabase apps [S]. `VITE_*` values are inlined into the bundle [V]. | Only the publishable key is allowed client-side. A CI grep of `dist/` for `sb_secret_`, `service_role`, `pdl_`, and private keys. Gitleaks before commit. Wrangler secrets. Scoped tokens. |
| 7 | **Supply-chain compromise** (npm or GitHub Actions) that steals deploy tokens or injects code into the bundle. | 3 | 5 | **15** | 2025 brought the chalk/debug compromise and the Shai-Hulud worm; March 2026 brought axios 1.14.1/0.30.4 with a RAT dropped from a postinstall script [S]. tj-actions/changed-files leaked CI secrets [S]. | Exact pins plus a lockfile and `npm ci`. `ignore-scripts`. A release-age cooldown. Actions pinned to commit SHAs. Minimal `permissions:`. Deploy tokens confined to a protected environment. Phishing-resistant 2FA on every account. |
| 8 | **German/EU compliance gaps that trigger Abmahnungen or regulator action**: Impressum, DSA notice-and-action, Kündigungsbutton, TDDDG consent, GDPR for minors. | 4 | 3 | **12** | German courts actively enforce §312k BGB [S]. The DSA's notice-and-action duties apply even to micro and small enterprises [S]. | The legal checklist in section 5. Build the cancellation button, notice form, and statement-of-reasons templates before launch. |
| 9 | **Account takeover**: XSS in chat or names stealing the session from localStorage; credential stuffing; OAuth redirect misconfiguration; infostealer cookie theft. | 3 | 4 | **12** | Roblox account-theft rings rely on stolen session cookies and infostealers disguised as "game boosters" [S]. | `textContent` only, plus a strict CSP. Turnstile on login and signup. Leaked-password protection if the plan allows it. Exact-match redirect URLs. Session revocation in admin. Re-auth before linking identities. |
| 10 | **Payment entitlement fraud**: forged or replayed Paddle webhooks, missing or empty secret, `custom_data` tampering, out-of-order events, minors' subscriptions refunded under §§106–110 BGB. | 3 | 4 | **12** | CVE-2026-41432 (empty Stripe webhook secret let attackers credit quota) [S]. CVE-2026-21894 (n8n never checked the stored secret) [S]. | HMAC verification over the raw body with a timestamp tolerance. Refuse to run with an empty secret. Idempotency by event id. Server-created transactions. Entitlements derived only from verified events or the Paddle API. 18+ (or parental confirmation) for subscriptions. |
| 11 | **Admin panel exposure or admin takeover**: admin code in the public bundle, admin routes reachable from the internet, unprotected `*.pages.dev` previews. | 2 | 5 | **10** | MITRE CAPEC-121 covers debug and admin interfaces left exposed; ClubWPT Gold had admin source exposed through `.git` [S]. | A separate admin project behind Cloudflare Access (free for 50 users or fewer) [V/S]. Workers validate `Cf-Access-Jwt-Assertion` and also check the Supabase role. Previews protected by Access. An append-only audit log. |
| 12 | **Gameplay cheating**: speed or teleport hacks, packet forging, minigame auto-win, AFK reward bots, a malicious client crashing a room with malformed messages. | 5 | 2 | **10** | Browser clients are trivially modifiable, and userscripts are common in io-games [S]. The impact is lower in a cozy game *unless* rewards carry value. | An authoritative DO simulation for anything with rewards. Plausibility checks on movement. Schema validation. Strike counters. Rewards capped per day. |

**How to read the table** [I]: risks 1–4 must be closed before any public launch with accounts. Risk 5 must be closed before any player can see another player's build. Risks 10 and 11 must be closed before payments or before the admin panel goes online, whichever comes first.

---

## 2. Threat model (STRIDE by component)

S = Spoofing, T = Tampering, R = Repudiation, I = Information disclosure, D = Denial of service, E = Elevation of privilege.

| Component | STRIDE | Threat (concrete example) | Control | Phase |
|---|---|---|---|---|
| **Client (Vite/TS/Three.js)** | T | Modified client sends forged positions, block edits, or minigame scores | Server-authoritative validation (3.2); never trust client values | Launch |
| | I | Secrets inlined through `VITE_*` or `define`; production source maps reveal internals | Only the publishable key in the client; `build.sourcemap: false` (or upload maps privately to the error tracker); CI grep of `dist/` [V/S] | Launch |
| | E | XSS through nickname, chat, or island name rendered with `innerHTML` steals the Supabase session from localStorage | `textContent` only; lint rule; strict CSP without `unsafe-inline` scripts; optional Trusted Types | Launch |
| | T | Debug/cheat hooks shipped to production (`window.game`) | `import.meta.env.DEV` gating (already done); a CI check that `window.game` is absent from `dist/` | Launch |
| **Static hosting (Cloudflare Pages)** | T/S | DNS or registrar hijack; dangling CNAME subdomain takeover; malicious preview deployment | Registrar 2FA plus lock; DNSSEC; CAA records; remove unused DNS records; Access on preview deployments [I] | Launch |
| | I | `*.pages.dev` preview URLs expose unreleased features or admin builds | Protect previews with Access; keep admin as a separate Pages project with its own Access app [I] | Launch |
| | T | Clickjacking or hostile embedding | `frame-ancestors` (`'none'`, or a portal allowlist) [V] | Launch |
| **Auth (Supabase Auth: Google, email, anonymous)** | S | Mass guest or email signups by bots; email-bomb abuse of magic links and resets | Supabase CAPTCHA with Turnstile on signup, sign-in, and reset [V]; built-in auth rate limits [V]; defer creating anonymous users | Launch |
| | S | Credential stuffing against email/password | Turnstile; prefer Google or magic link; leaked-password protection (reportedly a paid-plan feature; verify) [S]; lockout alerts | Launch |
| | E | Anonymous user satisfies `to authenticated` policies [V] | Every write or sensitive read policy checks `(auth.jwt()->>'is_anonymous')::boolean is false` where needed [V] | Launch |
| | E | Authorisation based on `user_metadata`, which the user can edit | Roles only in `app_metadata` or a server-side table [I/S] | Launch |
| | S | Open redirect or token leak through wildcard redirect URLs | Exact redirect URLs in production; no broad wildcards; keep preview wildcards in a separate staging project [V/I] | Launch |
| | S | Taking over a guest account when linking it to Google, or linking an identity to a victim's account | Allow linking only from an active session; re-auth for sensitive linking; notify by email on identity link [I] | Launch |
| **Database / RLS / Data API** | I/T | Table without RLS, `USING (true)`, SECURITY DEFINER view, or exposed RPC leaks or modifies other users' rows [V/S] | Explicit GRANTs (Supabase default changes 2026-10-30 [V]); RLS on all tables; `security_invoker` views; functions in a non-exposed schema; `REVOKE EXECUTE … FROM PUBLIC, anon, authenticated` [I]; Splinter lints; pgTAP plus a black-box scan | Launch |
| | T | Client writes its own balance or inventory through the Data API | No INSERT/UPDATE grants on economy tables for `anon` or `authenticated`; the ledger function is callable only by `service_role` | Launch |
| | D | Expensive unindexed RLS queries under load | `(select auth.uid())` initPlan pattern [V]; indexes on policy columns; `statement_timeout` for the API roles [I] | Launch |
| | R/I | No backups on Free; no restore drill | Pro daily backups (7 days) [V] plus nightly encrypted off-site `pg_dump` to R2; quarterly restore test | Launch |
| **Realtime rooms (Workers + DOs)** | S | Joining a room without authorisation; replaying a room ticket; cross-site WebSocket hijacking | Short-lived (60 s), single-use (`jti`) signed tickets minted after JWT verification; Origin allowlist on the upgrade [S/V-OWASP] | Launch |
| | T | Forged movement, teleport, block edits on islands the player has no rights to, minigame wins | Authoritative checks in the DO (3.2) | Launch |
| | D | Message floods, oversized frames, JSON bombs, many sockets per user or IP, join storms on one hot DO | Byte cap checked before parsing; per-connection token bucket; strike, then close with code 1008; one socket per account; per-IP caps; sharded matchmaker; DO soft limit about 1,000 req/s [V] | Launch |
| | I | Room broadcast leaks other players' private data (account ids, age band, friend lists) | Broadcast only an ephemeral session id, display name, and cosmetics; never the email, auth uid, or age | Launch |
| | R | No evidence for reports | DO keeps a ring buffer of the last N chat messages and events per room (24–72 h) and attaches it to reports | Launch |
| **Payments (Paddle Billing, MoR)** | S | Forged webhook grants a subscription | HMAC-SHA256 over `ts:rawBody` against the `h1` value in `Paddle-Signature`; timing-safe compare; timestamp tolerance (SDK default 5 s) [V/S]; refuse to start with an empty secret [S] | Payments |
| | T | Replayed or out-of-order events (cancel arrives before activate) | Unique `event_id`; store `occurred_at` per subscription and apply only newer state; re-fetch the subscription from the Paddle API on doubt [I] | Payments |
| | S | `custom_data.userId` tampered in client-side checkout | Create the transaction server-side with `custom_data`, then open checkout with the transaction id [I] | Payments |
| | R | Minors' purchases reversed (§110 BGB does not cover subscriptions) [S] | Subscription only for verified 18+ or with parental confirmation; refund-handling policy; revoke stipend currency on refund | Payments |
| **Admin / dev panel** | E/S | Admin UI or API reachable on the public internet; stolen founder session | Cloudflare Access (free for 50 users or fewer) with Google plus a hardware key or passkey; the Worker validates the Access JWT (`aud`, `iss`, signature via JWKS, matching `kid`) [V]; plus a Supabase `app_metadata.role = 'admin'` check | Launch (before any admin endpoint exists) |
| | R | Untraceable admin actions | Append-only `admin_audit` table (insert-only grant; no update/delete); every action logs who, what, when, why, and the before/after state | Launch |
| | T | Proc-gen tuning push breaks all islands | Versioned, signed config; staged rollout; one-click rollback | Launch |
| **UGC (builds, nicknames, chat, island names)** | I | PII in chat (phone numbers, Snapchat or Discord handles) | PII regex and lexical filter; preset-only for minors | Launch |
| | T | Slur or symbol builds; filter evasion with leetspeak, homoglyphs, zero-width characters | Normalisation pipeline (NFKC, confusables, leet, zero-width removal) followed by a blocklist; reports; review before public display | Launch / Cities |
| | E | Stored XSS through names | `textContent`; server-side character allowlist for names | Launch |
| **Supply chain (npm, vendored skills)** | T | Malicious package version runs a postinstall script or ships malicious code in the bundle [S] | Exact pins; `npm ci`; `ignore-scripts=true`; `min-release-age` cooldown [S]; Dependabot/Renovate with grouping and delay; Socket or similar alerts; `npm audit signatures` [I] | Launch |
| **Secrets** | I | Secret key leaked, or legacy `service_role` JWT impossible to rotate quickly | New `sb_secret_` keys (individually revocable; return 401 when used from a browser) [V]; asymmetric JWT signing keys [V]; inventory and rotation runbook | Launch |
| **CI/CD (GitHub Actions)** | T/E | Compromised action exfiltrates the Cloudflare API token [S] | Pin actions to full SHAs [S/V-GitHub guidance]; `permissions: contents: read` by default; deploy job in a protected `production` environment with a required reviewer; OIDC where possible; scoped Cloudflare tokens | Launch |
| **Founder accounts** | S | Phishing or infostealer takes over GitHub, npm, Cloudflare, Supabase, Paddle, Google, or registrar | Passkeys or FIDO2 hardware keys on all of them; a separate browser profile for admin consoles; no cracked software or "game tools" on the dev machine [I] | Now |

---

## 3. Control checklist

### 3.1 Before the first public launch (accounts, parties, chat, friends, visits; no payments yet)

**A. Data layer (Supabase)**
- [ ] Use the new **publishable key** in the client and **secret keys** only in Workers. Never put a legacy `service_role` key anywhere. Enable **asymmetric JWT signing keys** so Workers verify tokens through JWKS and no shared secret is needed. [V]
- [ ] Choose the project region in the EU (Frankfurt) for GDPR simplicity. [I]
- [ ] **Migration template**: every `create table` is followed by `enable row level security`, explicit `revoke all`, minimal `grant`, and policies. Pre-empt the 2026-10-30 default change now. [V/I]

```sql
-- Template: player-owned row
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (display_name ~ '^[A-Za-z0-9 _-]{3,16}$'),
  chat_mode text not null default 'preset' check (chat_mode in ('off','preset','friends_text')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (chat_mode) on public.profiles to authenticated;     -- column-level: display_name changes go via server moderation
create policy profiles_select_own on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy profiles_update_own on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id and (select (auth.jwt()->>'is_anonymous')::boolean) is false);
```

- [ ] **Economy: a single write path.** Use a ledger plus a wallet, with a function callable only by `service_role` from the Worker. Functions are `EXECUTE`-able by `PUBLIC` by default in Postgres, so revoke that explicitly. [I]

```sql
create table public.wallet_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id),
  delta integer not null,
  reason text not null check (reason in ('minigame','daily','sub_stipend','purchase','refund','admin')),
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  unique (user_id, idempotency_key)
);
create table public.wallets (user_id uuid primary key references auth.users(id),
  balance integer not null default 0 check (balance >= 0));
alter table public.wallet_ledger enable row level security;
alter table public.wallets enable row level security;
revoke all on public.wallet_ledger, public.wallets from anon, authenticated;
grant select on public.wallets to authenticated;
create policy wallets_read_own on public.wallets for select to authenticated using ((select auth.uid()) = user_id);

create or replace function public.apply_wallet_delta(p_user uuid, p_delta int, p_reason text, p_key text)
returns integer language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  insert into public.wallet_ledger(user_id, delta, reason, idempotency_key) values (p_user, p_delta, p_reason, p_key);
  update public.wallets set balance = balance + p_delta
   where user_id = p_user and balance + p_delta >= 0 returning balance into v;
  if v is null then raise exception 'insufficient_funds'; end if;   -- rolls back the ledger insert too
  return v;
end $$;
revoke execute on function public.apply_wallet_delta(uuid,int,text,text) from public, anon, authenticated;
grant execute on function public.apply_wallet_delta(uuid,int,text,text) to service_role;
```
  On `unique_violation`, return "already applied". That one rule kills double-submit and replay dupes. Purchases of cosmetics follow the same pattern in one transaction: debit, then insert into inventory with `unique(user_id, item_id)` for non-stackables. [I]
- [ ] **Islands**: store block diffs keyed by `(island_id, version)`. Only the Island DO, through the Worker, writes them. Clients get read-only access to their own islands and to islands they have been invited to. Cap diff size and edit count per island. [I]
- [ ] **Anonymous users**: CAPTCHA (Turnstile) on anonymous sign-in [V]. A scheduled cleanup of anonymous users inactive for 30 days or more [V]. Create the anonymous user lazily: play offline first, and create the account only on the first party join or save. This saves MAU cost and is data minimisation. [I]
- [ ] **RLS tests in CI**:
  - pgTAP with the Basejump `supabase_test_helpers`: `tests.rls_enabled('public')`, `tests.authenticate_as()`, and cross-user read and write attempts for every table. [V/S]
  - **Black-box scan**: against staging, enumerate exposed tables and RPCs, then for each one assert that the publishable key alone and an anonymous user each get 0 rows or permission denied, and that a second user cannot read the first user's rows. [I]
  - Run the Splinter lints (Security Advisor) and fail the build on `rls_disabled_in_public`, `security_definer_view`, `policy_exists_rls_disabled`, `rls_enabled_no_policy`, and the SECURITY DEFINER-function-executable lints. [S]
- [ ] Set `statement_timeout` (e.g. 3–5 s) on the `anon` and `authenticated` roles. Index every column referenced in a policy. [I]
- [ ] **Backups**: Supabase Pro daily backups (7 days) [V]. A nightly GitHub Action runs `supabase db dump`, encrypts it with `age`, and uploads it to a private R2 bucket with lifecycle retention of 30 days. Run a quarterly restore drill into a scratch project. Note that Storage objects are not in the DB dump. [V/I]

**B. Gateway Worker and room tickets**
- [ ] Verify Supabase access tokens with `jose.createRemoteJWKSet(<project>/auth/v1/.well-known/jwks.json)`. Check `iss`, `aud`, and `exp`. Reject `is_anonymous` for actions that need a permanent account. [V/I]
- [ ] **Room ticket**: `POST /rooms/:id/ticket` takes the JWT and an optional Turnstile token. The server loads the ban state, age band, chat permissions, and friend/party membership **from the DB, never from the client**, then signs a ticket of about 60 s with these claims: `{sub_session, uid, room, role, ageBand, chat, exp, jti}`. Sign with HMAC-SHA256 or Ed25519 using a Worker secret. The DO verifies the ticket on upgrade, stores `jti` to stop reuse, checks `Origin` against an allowlist [V-OWASP], and enforces one socket per uid. Because the ticket is single-use and short-lived, passing it as a query parameter is acceptable. Otherwise use the `Sec-WebSocket-Protocol` header to carry it. [I]
- [ ] **Turnstile**: use Supabase's built-in CAPTCHA integration for signup, sign-in, anonymous sign-in, and reset. Use the invisible or managed widget plus server-side `siteverify` on ticket minting for guests. Tokens are single-use and valid for 300 s [V]. Siteverify is mandatory; without it there is no protection. [V]
- [ ] **Rate limiting in layers**:
  1. Cloudflare WAF. The Free plan reportedly allows one rule with a fixed 10 s window, per IP [S]. Spend it on `/rooms/*/ticket` plus the auth-proxy paths, or upgrade to Pro for more rules.
  2. The Workers `ratelimit` binding (GA September 2025; periods of 10 or 60 s; eventually consistent, so not exact accounting) keyed by uid and by IP for each API route. [V]
  3. Exact per-connection token buckets inside DOs (below).
- [ ] **Kill switches**: a `flags` object in KV or a Config DO, read on each ticket mint and each DO tick. Flags: `signups`, `guests`, `chat_mode_global ∈ {off, preset, filtered}`, `public_rooms`, `visits`, `economy_grants`, `minigames`, `maintenance`, `max_rooms`. Flip them from the admin panel and from a CLI script. [I]

**C. Durable Objects: authoritative rooms**
- [ ] Use the **Hibernation API** (`ctx.acceptWebSocket`). It allows up to 32,768 sockets per DO [V], far above 64. Attachments per socket are capped at 2 KB [V]. Answer pings with `setWebSocketAutoResponse` (not billed) [V].
- [ ] **Order of the message pipeline** (cheapest checks first) [I]:
  1. Check `byteLength` against the cap (e.g. 512 B for input, 2 KB for any message); oversize means a strike.
  2. Token bucket per connection and message class.
  3. Parse (prefer a compact binary or array encoding).
  4. Validate against the schema with valibot (smaller bundle) or zod; unknown fields mean reject.
  5. Run game-rule validation.
  6. Apply the change and broadcast.

```ts
// Per-connection token bucket (DO memory; recreate from attachment after hibernation wake)
class Bucket { constructor(public cap: number, public perSec: number, public tokens = cap, public t = Date.now()) {}
  take(n = 1) { const now = Date.now(); this.tokens = Math.min(this.cap, this.tokens + (now - this.t) / 1000 * this.perSec);
    this.t = now; if (this.tokens < n) return false; this.tokens -= n; return true; } }
// Suggested starting budgets: input 15/s burst 30; block edit 8/s burst 16; chat 1 per 1.5 s burst 3;
// emote 2/s burst 4; join/leave 1/s. 10 strikes in 10 s → ws.close(1008, 'policy') + temp ban on uid/IP for that room.
```

- [ ] **Movement**: the server stores the last accepted `(pos, t_server)`. For each update, the allowed distance is `maxSpeed × Δt × 1.25 + ε`, with a vertical limit from jump height and gravity. The target cell must not be solid in the server's copy of the voxel world, and the move must not skip through walls. On violation, clamp and send a correction. Repeated violations add strikes and flag the account. Use server time, never client timestamps. [S/I]
- [ ] **Block edits**: check the editor has rights on the island (owner, or co-builder granted by the owner); reach distance to the player's server position at most N; block id from the allowed palette (and in inventory, if blocks are scarce); world bounds; edit-rate bucket; island diff size cap. The DO is authoritative and batches persistence (e.g. every 10 s or 200 edits, plus on empty room) to Postgres through the Worker with an idempotent version number. [I]
- [ ] **Minigames**: the DO runs the timer, spawns, scoring, and win conditions. The client only sends inputs. Results become `apply_wallet_delta(uid, reward, 'minigame', 'mg:'||matchId||':'||uid)`. Apply daily reward caps per account. Do not reward rounds with fewer than K real (non-guest, non-AFK) players. [I]
- [ ] **Capacity planning for 64 players** [I, needs load testing]: at 10 Hz input, 64 players produce about 640 incoming messages per second, which is close to the per-DO soft limit of about 1,000 req/s [V]. Mitigations:
  - send input only on change, at 5–10 Hz, and use client interpolation;
  - broadcast batched snapshots at 10 Hz, one message per client per tick;
  - send nothing for idle players.

  Cost is not the concern (1M incoming WebSocket messages bill as 50k requests [V]); CPU time inside one DO is.
- [ ] **Matchmaker/lobby**: shard it (for example by region or a hash of the party id) so no single global DO is hot. [V-pattern/I]
- [ ] **Broadcast hygiene**: send an ephemeral `sid`, display name, cosmetics, and position. Never send the auth uid, email, age band, or IP. [I]

**D. Client and static hosting**
- [ ] **`public/_headers`** on Cloudflare Pages. Format confirmed [V]; values are [I] and must be tested against the console. Each directive must sit on a single line in the actual `_headers` file; it is wrapped below only for readability.

```
/*
  Content-Security-Policy: default-src 'self'; script-src 'self' https://challenges.cloudflare.com;
    worker-src 'self' blob:; connect-src 'self' https://<project>.supabase.co wss://<project>.supabase.co https://api.<domain> wss://rooms.<domain>;
    img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; font-src 'self';
    frame-src https://challenges.cloudflare.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none';
    upgrade-insecure-requests
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
  Cross-Origin-Opener-Policy: same-origin-allow-popups
/assets/*
  Cache-Control: public, max-age=31536000, immutable
```
  Notes [I]:
  - Three.js does not need `unsafe-eval`. Add `'wasm-unsafe-eval'` only if you adopt WASM loaders (Draco, Basis, Rapier) [S].
  - Add Paddle's script and frame origins only on the pages that contain checkout.
  - If you embed on portals, replace `frame-ancestors 'none'` with an explicit allowlist.
  - Start in `Content-Security-Policy-Report-Only` with a report endpoint for one week.
- [ ] `build.sourcemap: false`, or upload maps to Sentry and delete them from `dist/`. A CI step greps `dist/` for `sb_secret_`, `service_role`, `-----BEGIN`, `pdl_`, and `whsec`. [S/I]
- [ ] All UGC rendered through `textContent` or a tiny `el(tag, text)` helper; an ESLint rule bans `innerHTML` and `insertAdjacentHTML` outside `src/ui/icons.ts`. [I]
- [ ] Protect Pages preview deployments with Access, or turn off previews for the production project. [I]
- [ ] Domain: registrar lock plus hardware-key 2FA; DNSSEC; a CAA record restricting issuance to Cloudflare's CAs; no dangling records. [I]

**E. Supply chain, secrets, CI/CD**
- [ ] `package.json`: **exact versions** (remove `^`), commit `package-lock.json`, and use `npm ci` in CI only. [I]
- [ ] `.npmrc` in the repo:
  ```
  ignore-scripts=true
  min-release-age=3        # npm >= 11.10 (days); pnpm uses minimumReleaseAge in minutes
  audit-level=high
  ```
  The cooldown is off by default in npm, on by default (1 day) in pnpm 11 [S]. Cooldowns do not catch long-dwell compromises [S]. If esbuild or a Vite native binary needs its install script, allowlist it explicitly; with pnpm that means `onlyBuiltDependencies`. [S]
- [ ] Dependabot or Renovate with a 3–7 day delay, grouped weekly PRs, and lockfile-diff review. Add the Socket GitHub app (or similar) to flag install scripts, new maintainers, and obfuscated code. [I]
- [ ] GitHub Actions:
  - pin every action to a full commit SHA [S];
  - top-level `permissions: contents: read`;
  - run the deploy job in an environment `production` that has a required reviewer (the founder) and holds `CLOUDFLARE_API_TOKEN`;
  - scope that token to Pages and Workers edits on a single account;
  - never run `pull_request_target` against untrusted code.
- [ ] Secrets: put Worker secrets in `wrangler secret put` (or Cloudflare Secrets Store); gitignore `.dev.vars`; install gitleaks as a pre-commit hook and in CI; enable GitHub secret scanning and push protection where your plan allows it. [I]
- [ ] Keep a **secrets inventory** in a private note: each secret's name, where it lives, who can read it, its rotation steps, and when it was last rotated. Include Supabase secret keys, the JWT signing key, the Turnstile secret, the ticket-signing key, the Paddle API key and webhook secret, the Cloudflare tokens, the OpenAI/Azure moderation key, and the backup encryption key. [I]
- [ ] **Founder account hardening** (do this now): passkeys or FIDO2 hardware keys (two keys, one stored offsite) on GitHub, npm, Cloudflare, Supabase, Google, the registrar, and the email account. Use a separate browser profile for consoles. Supabase organisation-level MFA enforcement [V]. [I]

**F. Admin panel**
- [ ] A separate Pages project on `admin.<domain>`, and Worker routes on `/admin/*`, both inside one **Cloudflare Access** application. Policy: your Google identity plus a passkey or hardware key requirement. The Zero Trust Free plan covers teams of 50 or fewer [V/S]. Also cover or disable the admin project's `*.pages.dev` hostname. [I]
- [ ] The admin Worker validates `Cf-Access-Jwt-Assertion`: signature against `https://<team>.cloudflareaccess.com/cdn-cgi/access/certs` using the matching `kid`, plus `aud` and `iss`. Keys rotate about every 6 weeks [V]. *Additionally*, check that the Supabase user has `app_metadata.role = 'admin'`. [I]
- [ ] No admin code in the player bundle (separate Vite entry or repo). Dangerous actions (bulk ban, currency grant, flag flips, data export, account deletion) require a typed confirmation and are written to `admin_audit`. [I]
- [ ] Proc-gen tuning: store configs as versioned rows `(version, json, author, created_at, active)`. Clients fetch an immutable version hash. Rollback is a flag flip. [I]

**G. Observability, abuse detection, incident readiness**
- [ ] Send Sentry (or similar) errors from the client and Workers, with PII scrubbing, source maps uploaded privately, and default PII collection off. [I]
- [ ] Write security events to a table or Workers Analytics Engine: auth failures, Turnstile failures, rate-limit hits, schema rejects, strikes and kicks, movement violations, ledger anomalies (grants per user per hour above threshold), report volume, ticket mint rate, DO overloaded errors. [I]
- [ ] Alerts go to the phone (email plus a push channel) for: a 5× spike in signups, rate-limit hits, or reports over baseline; any ledger grant above N; any `admin_audit` entry not made by you; Paddle webhook signature failures; Supabase or Cloudflare usage over 50/80/100% of budget. Cloudflare has usage notifications rather than hard caps [I]; set the Supabase spend cap deliberately. [I]
- [ ] **Log retention**: raw IP and security logs 14–30 days; aggregated metrics longer. Document this in the privacy policy (GDPR minimisation). [I]
- [ ] Write the incident runbook (section 6) and do a dry run of one scenario before launch. [I]

**H. Moderation and legal (detail in sections 4 and 5)**
- [ ] Age gate, chat tiers, preset phrases, report/block/mute, statement-of-reasons templates, a notice form for non-users, Impressum, privacy policy, ToS (including a child-friendly summary), a single point of contact, account deletion and export.

### 3.2 Before payments (Paddle subscription, purchasable cosmetics or currency)
- [ ] **Webhook endpoint** (Worker):
  - reject the request if the secret is empty, by failing startup or the request [S, CVE-2026-41432 lesson];
  - read the **raw body**, parse `Paddle-Signature: ts=…;h1=…` (accept any of several `h1` values during secret rotation), compute `HMAC-SHA256(secret, ts + ":" + rawBody)`, and compare in constant time;
  - reject if `|now − ts|` exceeds the tolerance (the SDK default is 5 s; a small, documented allowance for clock skew is acceptable) [V/S];
  - deduplicate on the event id (unique column), then apply.

```ts
async function verifyPaddle(raw: string, header: string, secret: string, tolSec = 5) {
  if (!secret) throw new Error('webhook secret missing');               // fail closed
  const parts = Object.fromEntries(header.split(';').map(p => p.split('=') as [string, string]));
  const ts = Number(parts.ts); if (!ts || Math.abs(Date.now()/1000 - ts) > tolSec) return false;
  const h1s = header.split(';').filter(p => p.startsWith('h1=')).map(p => p.slice(3));
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${ts}:${raw}`)));
  const hex = [...mac].map(b => b.toString(16).padStart(2, '0')).join('');
  return h1s.some(h => timingSafeEqualHex(h, hex));
}
```
- [ ] **Entitlements**: a `subscriptions(user_id, paddle_subscription_id, status, current_period_end, last_event_occurred_at)` table. Apply an event only if its `occurred_at` is newer than the stored one. Reconcile nightly against the Paddle API. The client reads entitlement only from our DB. [I]
- [ ] **Checkout**: create transactions server-side with `custom_data: { uid }`, then open Paddle.js checkout with the transaction id. Never trust a uid supplied by the client. [I]
- [ ] **Refunds and chargebacks**: on refund or adjustment events, revoke the stipend currency through the ledger (allow the debt to clamp at 0 and flag the account) and decide whether cosmetics stay. Write this policy in the ToS. [I]
- [ ] **Minors**: since §110 BGB does not cover recurring payments [S], require **18+ self-declaration plus a parental-confirmation path** (email to a parent) for under-18s, or restrict subscriptions to 18+. Provide a parents' refund contact. [I]
- [ ] **Virtual currency pricing**: follow the CPC Network principles (non-binding but enforced in practice): show the real-money equivalent wherever the currency is spent, avoid bundle sizes that force leftover currency, no pressure UX, no loot boxes [S]. Simplest model: do not sell soft currency directly. Sell the subscription plus direct-price cosmetics in euros. [I]
- [ ] **§312k BGB Kündigungsbutton plus the EU withdrawal function**: build both before the first paid subscription (section 5). [S]
- [ ] CSP: add Paddle's script and checkout frame origins only on the pages that need them; test the overlay with `COOP: same-origin-allow-popups`. [I]
- [ ] Payment-specific alerting: signature failures, event-processing errors, a mismatch between reconciliation and the DB.

### 3.3 Before shared cities, dungeons, or large rooms
- [ ] **Interest management**: shard a city into cells, one DO per cell, with handoff at boundaries. Each DO stays well below the ~1,000 req/s soft limit [V]. Load-test with headless bots at 2× the expected peak. [I]
- [ ] **Public UGC pipeline**: anything that becomes visible to strangers (plots in cities, showcases) goes through:
  1. automatic checks (top-down per-layer projection, then OCR for words, then the text filter; a symmetry/shape heuristic for swastika-like patterns; optionally an image-moderation model on rendered snapshots);
  2. a review queue;
  3. versioned approval, where edits after approval re-enter review or limit visibility to friends.

  For a solo founder, cap how many public builds exist (by invite or curation) rather than promising open publishing. [S/I]
- [ ] **Age-band separation in public spaces**: separate instances, or at least separate chat channels, for under-16 and 16+. No free text with strangers for under-16s. [I]
- [ ] **Bot farming detection** for dungeons: input entropy, path repetition, 24/7 sessions, reward-rate outliers. Caps per account and per IP or device cluster. [I]
- [ ] **Player trading (if ever)**: escrowed two-phase trades in one DB transaction, cooldowns, value limits, trade logs, no trading for under-16s, and no trading of subscriber-only items. Real-money trading is also a grooming and fraud vector; keep it off unless there is a strong reason. [I]
- [ ] **DSA scale check**: re-assess micro/small status (fewer than 10 staff and €2M or less turnover = micro; fewer than 50 and €10M or less = small), VLOP thresholds, and whether the internal complaint system (Art. 20) and Art. 28 minors' measures become mandatory. [S/I]
- [ ] Consider an outsourced moderation vendor, or contract moderators, and a third-party penetration test.

---

## 4. Moderation and child-safety design

### 4.1 Principles
- **Safe by default; opt-in to risk; age decides what can be opted into.** This mirrors the FTC–Epic order (no voice or text for kids and teens without affirmative opt-in) [V/S], the EU Art. 28 DSA guidelines ("safety by design", risky features off by default) [S], and USK practice, where the absence of precautionary measures for chat or purchases can raise the age rating [S].
- **Contact is the main risk; content is second.** Grooming needs a channel and repeated contact, so the design limits who can reach a minor. [I]

### 4.2 Age gate and age bands
- At first permanent-account creation, ask for date of birth on a neutral screen: no default, no hint about the "right" answer. Store only the **age band** and the year of birth: `<13`, `13–15`, `16–17`, `18+`. [I]
- Do not let users change the age band after the fact without support review (reduces lying-up). Signals that an account is younger than declared (self-statements in chat, reports) move it to a younger band. [I]
- **Under-13 decision (open question 1).** Pick one of two options:
  - (a) Block under-13s from permanent accounts and allow only local, offline single-player. This is simplest for COPPA and GDPR.
  - (b) A "Kids mode": no free text, preset phrases and emotes only, no friend requests from non-friends, generated names, no purchases, no analytics, and no third-party disclosure. Under COPPA, persistent identifiers used purely for "support for internal operations" can be collected without consent, but this needs counsel review [I].
  
  The amended COPPA rule has applied since 2026-04-22: a written retention policy is required, and biometrics are now personal information [V/S].
- Guests (anonymous) are treated as `<13` for communication purposes. [I]
- Later: integrate the EU age-verification app or a facial age-estimation vendor *only* for unlocking 16+ public free-text chat. The Commission wants an app available in each Member State by 2026-12-31 [S]. Roblox now requires facial age estimation for chat [S].

### 4.3 Communication tiers

| Tier | What it is | Who | Default |
|---|---|---|---|
| 0 | Emotes, stickers, preset quick-chat phrases (curated, localised; e.g. "Nice build!", "Follow me", "Want to play again?") | Everyone, including guests | **On** |
| 1 | Filtered free text, **friends-only parties** | 13+ permanent accounts | Off for 13–15 (opt-in with parent notice recommended); off for 16+ until the user toggles it |
| 2 | Filtered free text in **public** rooms | 16+ (later: verified 16+) | Off; opt-in |
| 3 | DMs | Friends only, 16+ | Off; opt-in |
| — | Voice | Not planned. Avoid it. | — |

- **Friend requests**: allowed only between users in the same party within the last N minutes, or by a friend code that is exchanged deliberately. Adults (18+) cannot send friend requests to `<16` accounts. Under-16s cannot receive requests from strangers. [I]
- **Island visits**: friends only. Visitors cannot edit unless the owner grants co-builder rights per session. Kick/ban buttons for the owner. [I]
- **No gifting or trading** between accounts at launch. In grooming cases, gifting is a classic way to build trust. [I]

### 4.4 Text filtering pipeline (latency-sensitive; runs in the DO)
1. **Normalise**: NFKC, lower-case, strip zero-width and control characters, map confusables and homoglyphs, decode leetspeak, collapse repeated characters, and detect spacing obfuscation ("s n a p"). [I]
2. **Lexical blocklist**: the `obscenity` npm library (MIT; transformers for leetspeak and confusables; configurable) [S] plus custom EN/DE/TR/ES lists (start from LDNOOBW plus your own). Include German-specific Nazi terms and codes (88, 18, HH, etc.), applied contextually to avoid false positives. [I]
3. **PII and off-platform detection**: phone numbers (including spelled-out digits), emails, URLs, social handles, and keywords such as "snap", "insta", "discord", "whatsapp", "tiktok", "telegram", "how old are you", "where do you live", "send pic". For `<16` accounts these are blocked outright. For 16+ they are masked and logged as risk signals. [I]
4. **Shadow handling**: the sender sees their message, recipients see it masked or not at all. Repeat hits escalate: warn, then a temporary mute (e.g. 10 min, then 1 h, then 24 h).
5. **Async ML scoring** (not in the hot path) on reported content and a sample of free text:
   - The **OpenAI `omni-moderation-latest`** endpoint is free for API users and rate-limited [S]. Sending text to OpenAI requires a DPA, privacy-notice disclosure, and minimisation (strip ids) [I].
   - **Azure AI Content Safety** has a free 5,000 text records per month; the paid tier is metered per 1,000 records, and the price was not confirmed (check the Azure page) [V].
   - **Perspective API**: do not adopt; it shuts down at end-2026 [V].
   - Game-specialist vendors (Microsoft Community Sift, GGWP, Hive) are priced by quote [S]. Revisit them at scale.
6. **Names and island names**: guests and `<16` accounts get generated `Adjective + Animal + 2 digits` names. 16+ custom names go through a character allowlist, then the pipeline, then a human review queue before strangers can see them. Until approval, others see a generated alias. [I]

### 4.5 Build/structure UGC
- **Islands are private.** Only friends can visit (friends-only covers most of the risk). [I]
- **Report from the build**: the report captures `island_id`, `diff_version`, the reporter's camera pose, and a client-rendered thumbnail; the server re-renders from the stored version for the evidence record. [I]
- **Heuristics** (cheap, offline, run on reported or public builds) [I]:
  - project each horizontal layer and the top-down height map to a bitmap, run OCR (e.g. tesseract.js in a batch Worker or offline script), and pass the result through the text filter;
  - match swastika and other symbol templates against rotations and reflections on 2D layer slices;
  - flag large single-material vertical phallic shapes for review.

  Expect false positives. These only queue items for review.
- Before cities: no build is visible to strangers without passing review (see 3.3). [I]
- Legal hook: under the DSA, liability as a host attaches once you have knowledge, so act "expeditiously" after a notice (Art. 6, Art. 16) [S/I]. Displaying anti-constitutional symbols is criminal in Germany (§86a StGB). Remove first, ask questions later. [I]

### 4.6 Report, block, mute
- **Entry points**: one tap from the player card (in-world click), the chat line, the island visit screen, and the friends list. [I]
- **Report categories** (map to DSA reasons and internal policy): sexual content or behaviour toward minors; asking for personal info or to move off-platform; harassment or bullying; hate or extremist symbols; spam or scam; cheating; self-harm risk; other. [I]
- **Evidence**: the DO attaches the last 50 chat lines in the room (from a ring buffer kept 72 h), recent events between the two players, and the build snapshot. Reporter identity is never revealed to the reported user. [I]
- **Automation**:
  - N distinct reporters (non-guest, account older than 24 h) within T minutes trigger an automatic temporary mute in public spaces pending review;
  - any "sexual/minor" or "self-harm" report jumps the queue and alerts the founder's phone;
  - repeated off-platform-contact attempts toward `<16` accounts trigger an automatic suspension pending review. [I]
- **Block**: enforced on the server. Blocked pairs never share a room instance where possible, cannot chat or visit, and do not see each other's friend activity. **Mute**: client-side plus a server-side per-viewer filter. [I]
- **Feedback to reporters**: "Thanks, we took action" or "No violation found". The DSA requires informing notifiers of decisions on Art. 16 notices [S/I].

### 4.7 Enforcement ladder and DSA paperwork
- **Ladder**: warning, then chat mute (1 h, then 24 h, then 7 d), then feature restriction (no public rooms or visits), then temporary suspension, then permanent ban. Severe violations (sexual content toward minors, credible threats) go straight to a permanent ban and preservation of evidence. [I]
- **Statement of reasons (Art. 17)** for every restriction of content or account visibility, suspension, or termination. Auto-generate it from a template containing: the decision, scope and duration, the ground (law or ToS clause), the facts, whether automated means were used, and redress options (reply-to-appeal, out-of-court dispute settlement bodies, courts) [S]. This only works for accounts with contact details; guests get the in-game notice. [I]
- **Appeals**: an email or form, reviewed by a human. Art. 20 internal complaint handling is not mandatory for micro or small online platforms [S], but offering it is cheap and builds trust. [I]
- **Art. 18**: on information suggesting a criminal offence involving a threat to someone's life or safety, promptly inform law enforcement in the member state concerned. In Germany, contact the police/BKA; confirm the designated contact point with counsel. [I]
- **CSAM**: never re-share it, minimise access, preserve per legal advice, report to the police. In Germany, the hotlines are jugendschutz.net and the Internet-Beschwerdestelle. The NCMEC duty applies to US providers; non-US providers may report voluntarily. [I]

### 4.8 Solo-founder operations
- Daily 15-minute moderation pass. SLA: urgent child-safety items within 1 h while awake, everything else within 48 h. [I]
- A **"panic switch"**: `chat_mode_global = preset` turns the whole game into preset-only chat with one click. Use it whenever the queue exceeds capacity (viral spike, raid). [I]
- A weekly sample review of filter misses; update the blocklists. [I]

---

## 5. Legal obligations (summary, not legal advice)

Assumptions: a sole proprietor in Germany, micro-enterprise (fewer than 10 staff, €2M or less turnover), players worldwide. Under the DSA, a game with persistent UGC (islands visitable by others, names, chat in public rooms) is likely a **hosting service** and probably an **online platform** where content is disseminated to the public (public rooms or cities). Friends-only, ephemeral chat sits in a grey zone [S]. Plan for "online platform, micro-enterprise".

| Area | Obligation | Applies to us? | What to build | Source / tag |
|---|---|---|---|---|
| **DSA Art. 11–12** | Single point of contact for authorities (Art. 11) and for users (Art. 12): electronic, easy to find, kept up to date; state the languages; users must be able to reach a human. | Yes (all intermediaries) | `legal@` plus a contact form, linked from the Impressum and the game menu; languages DE/EN | [S] CTU summary; Regulation (EU) 2022/2065 |
| **DSA Art. 14** | ToS describing restrictions, moderation policies and tools (including algorithmic and human review) and complaint handling, in clear language. Art. 14(3): if the service is primarily aimed at or mostly used by minors, explain it in terms minors understand. | Yes | ToS plus Community Guidelines plus a kid-readable summary | [S]/[I] for 14(3) |
| **DSA Art. 15** | Annual transparency report (harmonised templates since 2025-07-01) | **Exempt** for micro/small enterprises that are not VLOPs | Still keep internal moderation stats | [S] (templates [V] EC) |
| **DSA Art. 16** | Notice-and-action: an electronic mechanism accessible to anyone (including non-users) collecting the reasons, exact location, name and email (not required for CSAM notices), and a good-faith statement; confirm receipt; decide diligently; inform the notifier. | **Yes**, regardless of size | In-game report plus a public web form at `/report` (works for non-users), with island/room/user id as the "location" | [S] (Art. 19 does not exempt Art. 16–18) |
| **DSA Art. 17** | Statement of reasons for every restriction (removal, demotion, account suspension or termination, etc.), with redress information | **Yes** | Templated statements (4.7) | [S] |
| **DSA Art. 18** | Notify authorities of suspected offences that threaten life or safety | Yes | Runbook entry | [I]/legal text |
| **DSA Art. 20–28 (Section 3)** | Complaint system, out-of-court dispute settlement, trusted flaggers, dark patterns (Art. 25), ad transparency, **Art. 28 minors' protection**, Art. 24 reporting | **Exempt** for micro/small enterprises, *except* Art. 24(3) (provide user numbers to the DSC or Commission on request). The exemption no longer applies once you become a VLOP. | Follow the Art. 28 guidelines anyway as best practice; they shape USK/BzKJ expectations, and Art. 25-style dark-pattern bans also come from consumer law | [S] DSA Library Art. 19; EC Art. 28 guidelines (14 July 2025) [S] |
| **DDG (Germany)** | Germany's DSA implementation. The Bundesnetzagentur is the coordinating Digital Services Coordinator; the BzKJ enforces Art. 28(1) for minors. | Yes | — | [S]/[V] (buzer consolidated JuSchG) |
| **Impressum, §5 DDG** | Provider identification: easily recognisable, directly reachable, permanently available. Name, a serviceable postal address (no PO box), email plus a second fast contact channel, and VAT ID if you have one. | **Yes** (commercial service; subscriptions make it clearly commercial) | Impressum linked in the site footer *and* the in-game menu. Consider a business address (not your home) if available. | [S] IHK guide; check the text at gesetze-im-internet.de |
| **GDPR**: lawful basis, minors | Art. 6(1)(b) contract for running the game; consent only where needed (analytics, marketing). **Art. 8**: where consent is the basis, children under 16 in Germany need parental consent. Germany has not lowered the age. | Yes | No consent-based processing for under-16s (no analytics or marketing). Contract basis for core gameplay. Child-friendly privacy notice (Art. 12). | [S] (Art. 8 text [V]) |
| **GDPR**: core duties | Privacy notice (Art. 13), records of processing (Art. 30), security (Art. 32), DPAs with processors (Supabase, Cloudflare, Sentry, OpenAI/Azure), transfer mechanisms (DPF/SCCs), data subject rights (export, delete), **breach notification to the LDI NRW within 72 h** (Art. 33) and to users if high risk (Art. 34). | Yes | Self-service account deletion (cascading islands, ledger anonymisation), JSON export, breach template | [S] KVWL leaflet on LDI NRW |
| **GDPR**: DPIA / DPO | A DPIA is likely advisable: minors, chat monitoring, large-scale profiling for abuse detection. In Germany a DPO is mandatory at 20+ persons regularly processing data (§38 BDSG) or for large-scale monitoring as a core activity. | Probably a DPIA; DPO unclear | Write a light DPIA before launch | [I] |
| **TDDDG §25** | Device storage or access needs consent unless strictly necessary for a service the user requested. This covers localStorage too. | Yes | Auth session, save data, and settings count as strictly necessary (no banner). Analytics: cookieless server-side aggregates (no device storage), or a consent banner. No ad SDKs. | [S] CMS, Datenschutz commentary |
| **JuSchG / USK / IARC** | §14a JuSchG labelling duty applies to "film and game *platforms*" (bundled offerings, for profit), with an exemption below 1M domestic users. A single own game on its own site is probably not a "platform" [I]. IARC has been recognised in Germany since 2025-04-01 [S]. §24a precautionary measures (reporting, parental tools, safe defaults) are now tied to Art. 28 DSA and enforced by the BzKJ [S]. USK descriptors include "In-Game-Käufe" and chat [S]. | Labelling probably not mandatory on our own site; **portals or stores may require IARC** | Get an IARC rating when distributing via portals or stores. Implement §24a-style measures anyway (they are the same as section 4). | [S] lxgesetze §14a; USK; NRW ministry |
| **Kündigungsbutton, §312k BGB** | For consumer subscriptions concluded online:<br>• A clearly labelled button ("Verträge hier kündigen") that is permanently reachable (the KG Berlin required it from the home page and every subpage).<br>• It leads to a confirmation page asking only for the data needed to identify the customer, with a "jetzt kündigen" button.<br>• Retention offers or pause alternatives on that page are not allowed (BGH I ZR 200/25, reported 2026-07-16).<br>• Requiring a login before the confirmation page is risky (OLG Düsseldorf 2024; KG pending).<br>• Immediate confirmation in text form.<br>• Sanction: the customer may cancel at any time without notice. | **Yes**, very likely. It is unclear whether Paddle (as MoR and contracting party) or we bear the duty; build it anyway. | Public `/kuendigen` page with an email-plus-subscription-identifier form that calls the Paddle cancel API from the Worker; link in footer and account menu; send a confirmation email | [S] Händlerbund, itmr, ra-kotz, Bird & Bird |
| **EU withdrawal function** (Dir. 2023/2673, CRD Art. 11a; since 2026-06-19) | Online contracts that carry a withdrawal right need an electronic withdrawal button plus a confirmation step, available throughout the withdrawal period. | Yes, unless withdrawal was validly waived for immediately supplied digital content (§356(5) BGB). Check how Paddle's checkout handles the waiver. | A "Vertrag widerrufen" flow next to the cancellation button | [S] Iubenda, Hogan Lovells |
| **Minors' contracts, §§106–110 BGB** | The pocket-money rule does not cover subscriptions with recurring payments; parents can reclaim payments they did not approve. | Yes | 18+ or parental confirmation for subscriptions; a refund path | [S] EVZ, WBS |
| **Virtual currency (CPC principles 2025)** | Show the real-money price; no hidden costs; no forced surplus currency; respect vulnerable consumers (minors). Not binding, but used in enforcement (Star Stable). | Yes, if currency is purchasable | Avoid selling currency, or show the € equivalent everywhere | [S] Linklaters, Bird & Bird |
| **Digital Fairness Act (pending)** | Expected proposal in Q4 2026: dark patterns, subscriptions, possibly virtual currencies and minors | Future | Monitor | [S] |
| **COPPA (US)** | If the game is directed to children or you have actual knowledge of under-13 users: verifiable parental consent before collecting personal information; the amended rule took effect 2025-06-23 with compliance due 2026-04-22 (written retention policy, expanded definition of personal information). Lessons from enforcement: Epic ($275M; chat on by default), HoYoverse ($20M; under-16 purchases need parental consent; loot-box odds). | Likely yes: cute voxel art plus a teen audience makes "mixed audience" plausible | Age gate; under-13 decision (4.2); no third-party ad trackers | [V] Federal Register; [S] FTC/press |
| **UK Online Safety Act** | User-to-user services with UK users: illegal-harms risk assessment, children's access assessment and (if children are likely to use the service) a children's risk assessment, regardless of size; Ofcom's games guidance (Oct 2025) names in-game chat and UGC. | Yes, if UK players are allowed | Write both risk assessments (the section 4 design satisfies most measures) or geo-restrict the UK | [S] |
| **Cyber Resilience Act** | Reporting of actively exploited vulnerabilities and severe incidents since 2026-09-11 for products with digital elements; full application from 2027-12-11. Pure SaaS likely out of scope. | Unclear (a browser client tied to our own backend) | Ask counsel; meanwhile keep a vulnerability-disclosure contact (`/.well-known/security.txt`) | [S] |
| **Accessibility (BFSG/EAA)** | E-commerce services to consumers must be accessible since 2025-06-28; **microenterprises providing services are exempt**. | Probably exempt now | Basic accessibility anyway (checkout, cancellation flow) | [I] |
| **Criminal law hooks** | §86a/§130 StGB (Nazi symbols, incitement); hosting liability starts on knowledge (DSA Art. 6) | Yes | Fast takedown after a notice | [I] |

---

## 6. Incident-response runbook (solo-dev outline)

### 6.1 Preparation (do before launch)
- **Contact sheet** (offline copy): Cloudflare and Supabase support (plan-level), Paddle support, LDI NRW breach form (ldi.nrw.de), local police/BKA cybercrime contact, jugendschutz.net, a lawyer (IT/media), a trusted technical friend as backup.
- **Access**: two hardware keys; recovery codes printed and stored in a safe; a break-glass admin path (Supabase dashboard plus Cloudflare dashboard) tested.
- **Tools ready**: kill-switch CLI, key-rotation scripts, status page (a simple static page on a separate domain or provider), pre-written notification templates (users DE/EN, regulator, Paddle).
- **Severity levels**:
  - **SEV1**: data breach, child-safety emergency, payment fraud, total outage.
  - **SEV2**: economy exploit, ongoing abuse raid, partial outage.
  - **SEV3**: isolated cheating or abuse.

### 6.2 Generic flow
1. **Detect**: an alert, a user report, a researcher email (`security.txt`), or a bill spike.
2. **Triage (15 min)**: what is affected, whether it is still happening, whether personal data or minors are involved. Open an incident log (timestamped notes); this becomes the GDPR Art. 33(5) documentation.
3. **Contain**: flip kill switches, revoke keys or sessions, block IPs or ASNs in the WAF, enable Under Attack mode, put the game in maintenance.
4. **Preserve evidence**: export logs, DB snapshot, DO ring buffers, `admin_audit`.
5. **Eradicate**: fix the root cause, rotate every credential that might be affected.
6. **Recover**: restore from backup if needed, reconcile the ledger, re-enable features gradually.
7. **Notify**: see the matrix below.
8. **Post-mortem within 7 days**: timeline, root cause, which controls failed, an action list. Publish a short public version for user-facing incidents.

### 6.3 Scenario playbooks (condensed)

| Scenario | Contain | Eradicate/recover | Notify |
|---|---|---|---|
| **Secret key leaked** (repo, bundle, log) | Revoke that `sb_secret_` key at once (individually revocable) [V]; rotate Paddle, Turnstile, and ticket keys if they were co-located | Redeploy; search logs for misuse during the exposure window; check for DB changes | If data was accessed: LDI NRW within 72 h; users if high risk |
| **RLS or GRANT leak found** | `revoke` the grant or `enable rls` immediately; flip `maintenance` if writes were exposed | Determine the exposure window and the rows affected (PostgREST logs); add a regression test | GDPR Art. 33/34 assessment |
| **DDoS or bot flood** | Under Attack mode; WAF rule; `guests=false`, `signups=false`; lower `max_rooms`; Turnstile on all tickets | Tune rate limits; block ASNs; review the bill | Status page |
| **Economy exploit or dupe** | `economy_grants=false`, `minigames=false` | Patch; replay the ledger to find exploit transactions; reverse them with compensating entries (never delete); ban the worst abusers, warn minor cases | Players (short notice), optional |
| **Webhook or payment fraud** | Pause the webhook processing queue; freeze affected entitlements | Verify every subscription against the Paddle API; fix verification | Paddle |
| **Account-takeover wave** | Turnstile at maximum; force sign-out (revoke refresh tokens) for affected users; disable password login temporarily | Reset flows; check for XSS | Affected users |
| **Child-safety emergency** (grooming, threat, CSAM) | Suspend the offending account immediately; preserve evidence (do not distribute CSAM); `chat_mode_global=preset` if systemic | Review linked accounts or IP clusters | Police (Art. 18 DSA if a threat to life or safety); jugendschutz.net or the Internet-Beschwerdestelle for CSAM; parents, if contact details are known and counsel agrees |
| **Admin or founder account compromise** | Revoke Access sessions; rotate the Cloudflare token and GitHub PATs; check `admin_audit`; restore DNS | Re-image the dev machine if malware is suspected | Depends on impact |
| **Supply-chain compromise** (malicious dependency installed) | Assume the dev machine or CI is compromised; rotate npm, GitHub, Cloudflare, and Supabase credentials | Pin a known-good version; rebuild from a clean runner; diff `dist/` against the previous release | Users, if malicious code was shipped in the bundle |
| **Viral overload** (legit traffic) | Queue page ("islands are full, you're #123"); raise `max_rooms` gradually; disable expensive features (cities, visits) | Post-spike capacity review | Status page plus social media |

### 6.4 Notification matrix
- **Personal data breach** (any risk): LDI NRW **within 72 h** of becoming aware (Art. 33); document even non-notifiable breaches internally. If the risk to users is high: notify users without undue delay (Art. 34). [S]
- **Threat to life or safety**: law enforcement, promptly (DSA Art. 18). [I]
- **Payment issues**: Paddle (contractual). [I]
- **CRA** (if in scope): ENISA's single reporting platform, early warning within 24 h for actively exploited vulnerabilities. [S]

---

## 7. Open questions (decisions needed)

1. **Under-13s**: block them from accounts, or run a COPPA-grade Kids mode? This drives age-gate copy, chat tiers, analytics, and the legal review. (Recommendation: block for launch, revisit later.)
2. **Distribution on game portals** (the commit mentions sandboxed frames): which portals? Each affects `frame-ancestors`, third-party SDKs (ads mean consent obligations), cookie partitioning of Supabase sessions inside iframes, and IARC or portal age requirements.
3. **Can soft currency be bought directly**, or is it only earned plus a subscription stipend? (Recommendation: do not sell it; sell cosmetics in € and the subscription.)
4. **Will there ever be player-to-player gifting or trading?** (Recommendation: no, at least until there is a moderation team.)
5. **§312k and the withdrawal button under Paddle MoR**: who is legally obligated? How does Paddle's checkout capture the waiver of the withdrawal right for digital content? Does Paddle restrict purchases to 18+ in its buyer terms?
6. **Public showcases or discovery of islands**, and when? This determines when the build-review pipeline (3.3) must exist.
7. **Data residency**: Supabase EU region; whether to use Durable Objects EU jurisdiction restrictions (my understanding is these exist; unverified); where Sentry and moderation APIs process data.
8. **Business form and address**: sole proprietor vs UG (liability), the Impressum address (home vs business address service), VAT registration (Paddle as MoR handles sales VAT, but you still have income/VAT accounting with Paddle payouts).
9. **DPIA and DPO**: a lawyer or DPO consultant to confirm.
10. **UK**: comply with the Online Safety Act (risk assessments) or geo-block? Same question for US states with child-privacy or design-code laws.
11. **CRA applicability** for a browser game with a mandatory backend.
12. **Chat log retention**: how long to keep evidence (e.g. 72 h ring buffer; 90 days for reported items; 1 year for enforcement records) vs minimisation. Needs a documented balancing.
13. **Age assurance roadmap**: self-declaration only, or estimation or verification for 16+ public chat once the EU app is available?
14. **Moderation budget at scale**: at what DAU threshold to buy a vendor (Community Sift, GGWP, Hive) or contract moderators?
15. **Minigame rewards**: leaderboards? Valuable rewards? This decides how much anti-cheat investment is justified.
16. **Account deletion semantics**: what happens to islands friends have co-built, the ledger (anonymise rather than delete for accounting), and chat evidence under legal hold.
17. **Supabase plan**: Free (no reliable backups, auth limits) vs Pro (daily backups, spend cap, leaked-password protection reportedly). For a public launch, Pro is the realistic minimum. [I]

---

## Sources (accessed via web search, 2026-10-16)

**Supabase and RLS incidents**
- UpGuard study coverage: https://cybernews.com/news/16000-supabase-databases-exposed/ ; https://byteiota.com/16326-supabase-databases-leaked-check-your-rls-now/
- CVE-2025-48757 (Lovable): https://cvemon.intruder.io/cves/CVE-2025-48757 ; https://blog.pluto.security/p/cve-202548757-what-happened-why-it-b22
- Supabase anonymous sign-ins: https://supabase.com/docs/guides/auth/auth-anonymous ; https://supabase.com/blog/anonymous-sign-ins
- API keys / new keys / JWT signing keys: https://supabase.com/docs/guides/getting-started/api-keys ; https://supabase.com/docs/guides/getting-started/migrating-to-new-api-keys
- Breaking change, tables not auto-exposed: https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically
- pgTAP and test helpers: https://supabase.com/docs/guides/local-development/testing/pgtap-extended ; https://database.dev/basejump/supabase_test_helpers
- Splinter lints: https://github.com/xyzeva/supabase_splinter ; https://www.guardlayer.io/blog/supabase-security-definer-view
- RLS performance: https://supabase.com/docs/guides/ai-tools/ai-prompts/database-rls-policies ; https://github.com/orgs/supabase/discussions/14576
- Auth rate limits, production checklist: https://supabase.com/docs/guides/auth/rate-limits ; https://supabase.com/docs/guides/deployment/going-into-prod
- Redirect URLs: https://supabase.com/docs/guides/auth/redirect-urls
- Backups: https://supabase.com/docs/guides/platform/backups
- Tea app breach lessons: https://theserverside.com/blog/Coffee-Talk-Java-News-Stories-and-Opinions/How-not-to-spill-the-Tea-A-real-world-app-security-lesson/

**Cloudflare**
- DO limits: https://developers.cloudflare.com/durable-objects/platform/limits
- DO pricing (20:1 WebSocket ratio): https://developers.cloudflare.com/durable-objects/platform/pricing
- DO WebSockets: https://developers.cloudflare.com/durable-objects/api/websockets
- Workers rate limit GA: https://developers.cloudflare.com/changelog/2025-09-19-ratelimit-workers-ga/ ; https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- WAF rate limiting rules: https://developers.cloudflare.com/waf/rate-limiting-rules/
- Turnstile server-side validation: https://developers.cloudflare.com/turnstile/get-started/server-side-validation/
- Access JWT validation: https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/
- Zero Trust pricing: https://www.cloudflare.com/plans/zero-trust-services/ (via costbench/cloudtweaks summaries)
- Pages headers: https://developers.cloudflare.com/pages/configuration/headers/
- Workers pricing: https://developers.cloudflare.com/workers/about/pricing

**Payments**
- Paddle signature verification: https://developer.paddle.com/webhooks/signature-verification
- Paddle cancellation and customer portal: https://developer.paddle.com/build/subscriptions/cancel-subscriptions ; https://developer.paddle.com/concepts/customer-portal
- CVE-2026-41432: https://advisories.gitlab.com/golang/github.com/quantumnous/new-api/CVE-2026-41432/
- CVE-2026-21894 (n8n): https://advisories.gitlab.com/npm/n8n/CVE-2026-21894/

**Supply chain and CI**
- chalk/debug and Shai-Hulud: https://aws.amazon.com/blogs/security/defending-against-supply-chain-attacks-like-chalk-debug-and-the-shai-hulud-worm
- axios March 2026: https://infoq.com/news/2026/04/axios-supply-chain ; https://security.docs.wso2.com/en/latest/security-announcements/incident-clarifications/2026/axios-npm-supply-chain-compromise/
- Package-manager cooldowns: https://arrangeactassert.com/posts/the-package-manager-settings-that-would-have-blocked-the-axios-attack/ ; https://lilting.ch/en/articles/pnpm-11-minimum-release-age-default-shai-hulud-defense
- tj-actions: https://semgrep.dev/blog/2025/popular-github-action-tjactionschanged-files-is-compromised ; https://www.theregister.com/2025/03/17/supply_chain_attack_github/
- Vite env: https://v4.vite.dev/guide/env-and-mode

**Games, cheating, abuse**
- Server-authoritative anti-speedhack: https://bugnet.io/blog/how-to-fix-cheaters-modifying-game-speed ; https://hakin9.org/exploiting-client-server-communication-in-online-games/
- Dupes: https://shacknews.com/article/136657/diablo-4-player-trading-suspended-duplicate-exploit ; https://www.gfinityesports.com/article/embark-confirms-crackdown-on-arc-raiders-dupe-exploit-but-was-it-too-late
- Gaming DDoS (vendor): https://mineguard.pro/en/blog/why-gaming-servers-ddos-target
- Roblox ATO ring: https://therecord.media/ukraine-roblox-hacker-arrested
- OWASP WebSocket cheat sheet: https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html
- Build moderation: https://devforum.roblox.com/t/detecting-inappropriate-builds-and-ugc-by-players-in-game/3930427 ; https://siliconangle.com/2015/06/01/how-fear-of-penis-towers-held-back-progress-on-lego-universe/
- CAPEC-121: https://cve.cert.hr/capec/CAPEC-121 ; ClubWPT: https://samcurry.net/hacking-clubwpt-gold

**Moderation tooling**
- Perspective API sunset: https://perspectiveapi.com/
- OpenAI moderation (secondary): https://www.eesel.ai/blog/openai-moderation-api
- Azure Content Safety pricing: https://azure.microsoft.com/en-us/pricing/details/content-safety/
- obscenity: https://classic.yarnpkg.com/en/package/obscenity
- Community Sift: https://developer.microsoft.com/en-us/games/products/community-sift/
- Whitelist chat research: https://lanayarosh.com/category/child-computer-interaction/page/3

**Child safety and enforcement precedents**
- Roblox lawsuits and age estimation: https://abcnews.go.com/family/story/roblox-announces-new-safety-measure-amid-spate-lawsuits-127626071
- FTC–Epic: https://www.cyberscoop.com/ftc-fortnite-privacy-settlement/ ; https://www.polsinelli.com/publications/fortnite-creator-agrees-to-pay-a-record-penalty-for-violating-childrens-privacy-laws
- FTC–HoYoverse: https://ftc.gov/business-guidance/blog/2025/01/level-tips-businesses-ftcs-settlement-genshin-impact-developer-hoyoverse
- COPPA amended rule: https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule ; https://www.davispolk.com/insights/client-update/ftc-prioritizes-coppa-enforcement-new-compliance-obligations-take-effect
- EU age verification app: https://commission.europa.eu/news-and-media/news/commission-urges-fast-rollout-age-verification-app-2026-04-29_en
- Art. 28 DSA guidelines: https://www.taylorwessing.com/en/insights-and-events/insights/2025/07/rd-european-commission-guidelines-on-protection-of-minors-under-the-digital-services-act ; https://dsa-observatory.eu/2025/07/30/do-the-dsa-guidelines-on-protecting-minors-online-strike-the-right-balance/

**EU/German law**
- DSA Art. 19 exemption: https://dsa-library.com/article/19/ ; Art. 16: https://www.cms-digitallaws.com/en/dsa/article-16/ ; Art. 17: https://www.springlex.eu/en/packages/dsa/dsa-regulation/article-17/
- DSA and games: https://blog.promise.legal/eu-digital-services-act-game-studios/ ; https://techinsights.linklaters.com/post/102ig9a/gaming-series-2-online-safety-and-games-eu-and-uk-approaches-to-regulation ; https://www.game.de/en/topics/legal-framework/toxic-behaviour-hate-speech/
- DSA transparency templates: https://digital-strategy.ec.europa.eu/en/news/harmonised-transparency-reporting-rules-under-digital-services-act-now-effect
- Points of contact: https://ctu.gov.cz/en/obligations-service-providers
- DDG / Impressum: https://ihk.de/blueprint/servlet/resource/blob/5920660/7ac3f343cfb9265c99a8df85a7b57eb4/impressum-data.pdf ; https://administrator.de/report/netzdg-dsa-digitale-dienste-gesetz-675865.html
- JuSchG §14a: https://lxgesetze.de/juschg/14a ; §24a: https://rewis.io/gesetze/juschg/p/24a-juschg/ ; consolidated JuSchG: https://www.buzer.de/gesetz/16051/v302492.htm ; IARC recognition: https://www.mkjfgfi.nrw/landesregierung-ebnet-bundesweit-weg-fuer-starken-digitalen-kinder-und-jugendschutz-erstes ; USK interaction risks: https://www.lobbyregister.bundestag.de/media/59/17/695748/Stellungnahme-Gutachten-SG2602170003.pdf
- §312k BGB: https://www.haendlerbund.de/de/ratgeber/recht/kuendigungsbutton-nach-312k-bgb ; https://itmr-legal.de/blog/anforderungen-kuendigungsbutton ; https://www.ra-kotz.de/online-kuendigung-bgh-verbietet-ablenkungsangebote-auf-der-bestaetigungsseite.htm ; https://cm.twobirds.com/en/insights/2025/germany/germany-the-obligation-to-provide-consumers-with-an-online-cancellation-button--update-on-recent-rul
- Withdrawal function: https://www.iubenda.com/en/blog/online-withdrawal-function-eu-directive-2023-2673/ ; https://www.hoganlovells.com/en/publications/eu-consumer-protection-law-update-new-mandatory-withdrawal-button-what-online-traders-need-to-know
- Minors' contracts: https://www.evz.de/en/internet-shopping/contracts-minors ; https://www.wbs.legal/it-und-internet-recht/in-game-kaeufe-durch-kinder-wann-haften-die-eltern-23848/
- CPC virtual currency principles: https://techinsights.linklaters.com/post/102k6t4/game-changer-eu-introduces-consumer-protection-guidance-for-in-game-virtual-curr
- Digital Fairness Act: https://www.taylorwessing.com/de/interface/2025/predictions-2026/digital-fairness-act-and-digital-omnibus
- GDPR Art. 8: https://childreninthedigitalworld.twobirds.com/home/germany
- TDDDG §25: https://cms.law/en/deu/insight/e-privacy/tracking-according-to-the-eprivacy-directive-and-german-law
- Breach notification (LDI NRW): https://www.kvwl.de/fileadmin/user_upload/pdf/Mitglieder/Rechtsquellen_und_Vertraege/Rechtshinweise_der_KVWL/DSGVO/11_datenpanne.pdf
- UK OSA games: https://digitalpolicyalert.org/event/34389-office-of-communications-released-guidance-on-online-gaming-compliance-under-the-online-safety-act
- CRA: https://www.crowell.com/en/insights/client-alerts/eu-cyber-resilience-act-countdown-11-september-2026-incidentvulnerability-reporting-deadline-is-less-than-100-days-away ; https://www.dlapiper.com/en/insights/publications/2026/02/cyber-resilience-act-the-fine-line-between-saas-and-digital-products
