# Monetization and Infrastructure Cost Research: Isometric Voxel Browser Game

Prepared 2026-10-15 for a sole founder (Cologne, Germany). All money in USD unless marked EUR. Not legal or tax advice.

## 0. How to read this report (verification method and honesty note)

Direct fetching of vendor pricing pages was blocked in this environment (WebFetch DNS failure; direct HTTPS to vercel.com, supabase.com and others returned proxy 403). Every number below therefore comes from web-search result summaries, not from me reading the page. Re-check anything you will budget against before committing money.

Evidence tags used throughout:

| Tag | Meaning |
|---|---|
| **[V-off]** | Search summary quoted an official vendor domain (docs, pricing, help or support page). Strongest evidence available this session. |
| **[V-multi]** | Several independent 2026 third-party sources agree; no official page seen. |
| **[CONFLICT]** | Sources disagree; range shown, treat as unverified. |
| **[EST]** | My estimate or assumption (including anything marked "from memory"). |

Biggest uncertainties found: Vercel's CDN billing changed on 2026-09-08 (Flat Rate CDN) and sources conflict on what Pro includes; there is no reliable public CrazyGames or Poki revenue-per-1,000-plays figure; there is no solid web-game payer-conversion benchmark (only mobile); fly.pieter.com revenue is self-reported and its current status is disputed.

## 1. Executive summary

1. Hobby is non-commercial, so budget **Vercel Pro ($20/month per deploying seat) and Supabase Pro ($25/month) from the first paid transaction**. Fixed floor is roughly $46/month for hosting plus about $60/month of bookkeeping, bank, X Premium and domain, giving roughly **$105/month** total at 1,000 MAU.
2. Infra is cheap relative to revenue at every scale in the base case (6% to 11% of gross from 10k MAU upward in the base case, including bookkeeping). The one cost that grows linearly and bites is **Supabase Auth MAU overage** ($0.00325 per MAU above 100,000 on Pro; about $2.4k/month at 1M MAU in the base case). Vercel CDN overage is the second one at 1M MAU, but Cloudflare Workers/R2 would cut hosting from about $2,000 to about $50/month at that scale.
3. **Paddle's 5% + $0.50 is the main revenue drag for a cosmetics shop.** On a $6 average transaction that is about 13% all-in, versus about 6% to 8% with Stripe (EEA cards 1.5% + EUR 0.25). Paddle reportedly negotiates custom pricing for products under $10, so ask before launch. Minimum bundle sizes of $5 to $10 help either way.
4. **Ad plots are the highest-variance line.** Reported benchmarks: fly.pieter.com reached $87k MRR in 17 days but was driven by a 600k-follower founder audience and Elon Musk's attention; Claim Avenue shows only $56.5k cumulative sales; a small imitator (Vibe Sail) reportedly reached $2.7k/month. Base case assumes $75 to $7,500 per month depending on tier.
5. **Portal (CrazyGames/Poki) revenue is small unless you have a hit.** No public RPM exists; the only datapoint is an old EUR 1.20 per 1,000 plays (about 2018). Model uses $1.50 / $4 / $8 per 1,000 plays [EST].
6. Base-case operating result per month (before income tax): about **$44 at 1k MAU, $1.1k at 10k, $10.7k at 100k, $95k at 1M**. The conservative case at 1k MAU is slightly negative (about -$67/month).
7. Germany: Kleinunternehmer limits are EUR 25,000 net prior year / EUR 100,000 current year (since 2025). The base case at 100k MAU breaches both. Selling digital services to EU consumers above a EUR 10,000 EU-wide threshold moves VAT to the customer's country, and the Kleinunternehmer exemption does not cover foreign VAT; a Merchant of Record such as Paddle largely sidesteps this. Confirm with a Steuerberater.

## 2. Infrastructure pricing (2026)

### 2.1 Hosting and backend

| Service | Plan / item | Price and limits | Source | Tag |
|---|---|---|---|---|
| Vercel | Hobby | Free; 100 GB Fast Data Transfer; for eligible personal, non-commercial projects only. A paid game or ad-plot sales is commercial, so Hobby is not allowed. | [Vercel pricing docs](https://vercel.com/docs/pricing), [pandacodegen](https://www.pandacodegen.com/blog/nextjs-hosting-zero-cost) | V-off (commercial restriction wording from search summary) |
| Vercel | Pro | $20 per deploying seat per month incl. $20 usage credit; viewer seats free. | [Vercel pricing docs](https://vercel.com/docs/pricing), [costbench](https://costbench.com/software/developer-tools/vercel/) | V-off / V-multi |
| Vercel | Flat Rate CDN (GA 2026-09-08) | Pro includes lowest tier: 1M CDN requests + 1 TB transfer. Paid tiers: $20/mo = 10M requests; $100/mo = 50M requests; $300/mo = 150M requests (each up to 50 TB transfer). Over top tier falls back to on-demand. Covers only CDN requests and data transfer. | [Flat Rate CDN docs](https://vercel.com/docs/pricing/flat-rate-cdn), [usagepricing](https://www.usagepricing.com/blueprint/activity/vercel-2026-09-11-flat-rate-cdn-launch) | V-off |
| Vercel | On-demand overage (older model) | Edge Requests 10M included then about $2/1M; Fast Data Transfer 1 TB included then $0.15/GB (one source: $0.15 to $0.35/GB by region); function invocations about $0.60/1M; Active CPU about $0.128/h. | [Vercel pricing docs](https://vercel.com/docs/pricing), [makerkit](https://makerkit.dev/blog/saas/vercel-cost) | CONFLICT on included compute allowances |
| Supabase | Free | $0; 50,000 MAU; 500 MB DB; 2 projects; 200 realtime connections; egress reported as 5 GB (+5 GB cached) or 10 GB; projects pause after inactivity. Not suitable for a live product. | [uibakery](https://uibakery.io/blog/supabase-pricing), [nocode.mba](https://www.nocode.mba/articles/supabase-pricing) | V-multi / CONFLICT on egress |
| Supabase | Pro | $25/org/month; 100,000 MAU then $0.00325 per extra MAU; 8 GB disk then $0.125/GB; 100 GB storage then about $0.0213/GB; 250 GB egress + 250 GB cached egress (overage $0.09/GB uncached, $0.03/GB cached); $10 compute credit (covers one Micro). | [makerkit](https://makerkit.dev/blog/saas/supabase-pricing), [jetadmin](https://www.jetadmin.io/blog/supabase-pricing-2026-guide-to-plans-limits-and-real-world-costs/), [Supabase billing docs](https://supabase.com/docs/guides/platform/billing-on-supabase) | V-multi (one source says 500 GB egress: CONFLICT) |
| Supabase | Realtime (Pro) | 500 peak connections and 5M messages included; overage $10 per 1,000 peak connections and $2.50 per 1M messages. | [Supabase Realtime pricing](https://supabase.com/docs/guides/realtime/pricing) | V-off |
| Supabase | Compute add-ons | Micro about $10, Small $15, Medium $60, Large $110, XL $210, 2XL $410 per month (hourly billing). Dedicated CPU starts at Large. | [Supabase compute add-ons](https://supabase.com/docs/guides/platform/compute-add-ons) | V-off (approximate monthly figures) |
| Cloudflare R2 | Storage | $0.015/GB-month; Class A $4.50/1M; Class B $0.36/1M; egress free; free tier 10 GB, 1M Class A, 10M Class B per month. | [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/platform/pricing/), [Filebase](https://filebase.com/blog/cloudflare-r2-pricing-costs-savings-and-alternatives-in-2026/) | V-off |
| Cloudflare Workers | Paid | $5/month minimum; 10M requests included then $0.30/1M; 30M CPU-ms included; static asset requests free and unlimited; no egress charge. | [Cloudflare Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/) | V-off |
| Cloudflare Durable Objects | Paid | 1M requests then $0.15/1M; 400k GB-s then $12.50/1M GB-s; WebSocket incoming messages billed 20:1, outgoing free; hibernating objects not billed for duration. Relevant for a future presence layer. | [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing) | V-off |
| Upstash Redis | Free / PAYG / fixed | Free: 256 MB, 500k commands/month. PAYG $0.20 per 100k commands, $0.25/GB storage beyond 1 GB, bandwidth free to 200 GB then $0.03/GB. Fixed plans $10 to $1,500/month. | [Upstash blog 2026](https://upstash.com/blog/redis-pricing-comparison-every-major-provider-in-2026-with-numbers) | V-off (vendor's own blog) |

### 2.2 Monitoring, analytics, email, domains, social

| Service | Price | Source | Tag |
|---|---|---|---|
| Sentry | Developer free (5k errors, 1 user); Team $26/month (50k errors, unlimited users). One aggregator says $29; treat as outlier. | [Capterra](https://www.capterra.com/p/165426/Sentry/pricing/), [costbench](https://costbench.com/software/developer-tools/sentry/free-plan/) | V-multi |
| PostHog | Free allowance 1M product-analytics events/month (one source claims the Hobby plan was removed 2026-05-30), then about $0.00005/event for 1 to 2M, declining with volume. Volume tier rates beyond that are from memory. | [Schematic](https://schematichq.com/blog/posthog-pricing), [usercall](https://www.usercall.co/post/posthog-pricing) | CONFLICT (free plan status) / EST (volume tiers) |
| Plausible | No free tier (30-day trial); Starter $9/month for 10k pageviews; Growth $14/month (one source $19, likely a different tier). Pageview analytics only, not game events. | [seline](https://seline.com/blog/plausible-analytics-pricing), [comparedge](https://comparedge.com/tools/plausible-analytics/pricing) | V-multi / CONFLICT |
| Resend | Free 3,000 emails/month (100/day cap, 1 domain); Pro $20 for 50,000/month; overage about $0.90/1,000; $90 tier for 100k in some sources. | [automationatlas](https://automationatlas.io/answers/resend-pricing-explained-2026/), [usecarly](https://www.usecarly.com/blog/resend-pricing/) | V-multi |
| Domain .com | About $10.4 to $11/year at Cloudflare Registrar (at cost) or Porkbun ($11.06 to $11.08). Verisign wholesale rise to $10.97 reported for 2026-11-01 (single source). | [best-domain-registrars](https://www.best-domain-registrars.com/compare/porkbun-vs-cloudflare/), [elvisonunwa](https://elvisonunwa.com/vs/cloudflare-vs-porkbun-vs-namecheap) | V-multi / single-source for the rise |
| Domain .io | About $28 first year, about $30 to $52 renewal. | [domainee](https://domainee.dev/blog/how-much-does-a-domain-cost), [RenewTracker](https://www.renewtracker.net/domains/domain-renewal-price-comparison/) | V-multi |
| Domain .gg | Porkbun $50.80 first year (promo), $51.80 renewal. | [domainoffer.net](https://domainoffer.net/tld/gg) | V-multi (single aggregator) |
| Domain .game | No price found. (.games at Porkbun: $7.24 first year promo, $27.29 renewal, a different TLD.) | [domainoffer.net](https://domainoffer.net/tld/games) | Not found |
| X Premium | Basic about $3, Premium about $8, Premium+ about $16 per month (annual billing) per one tracker; X's help page shows higher US Premium+ ($40). Germany app-store price tracked at about $12.5 to $13 for Premium. No official EUR price found. | [Subger](https://subger.com/en/service/x-premium), [X help](https://help.x.com/en/premium-plus-price-update) | CONFLICT |

### 2.3 Payment providers

| Provider | Fee | Notes | Source | Tag |
|---|---|---|---|---|
| Paddle (Merchant of Record) | 5% + $0.50 per checkout transaction, no monthly fee, includes tax/VAT remittance, fraud, billing. Reported FX margin about 2% to 3% on cross-currency sales (disputed). Custom pricing reportedly required for products under $10. | On a $6 sale the fee is about 13%; on $2 it is 33%. Paddle is built for SaaS, not in-game delivery (competitor claim). Freeze/review risk is reported for new accounts. | [Cut The SaaS](https://cut-the-saas.com/guides/stripe-vs-paddle), [adlega](https://adlega.com/compare/paddle-pricing/), [PayNow](https://paynow.gg/compare/paddle) | V-multi; sub-$10 terms unverified |
| Stripe Germany | 1.5% + EUR 0.25 standard EEA cards; 2.8% + EUR 0.25 premium EEA cards. Non-EEA cards: 2.5% to 3.25% + EUR 0.25 depending on source. FX +1% to +2%. | You are the seller of record: VAT/OSS and invoices are your job. Stripe Tax about 0.5% per transaction (single source). | [Stripe DE local payment methods](https://stripe.com/en-de/pricing/local-payment-methods), [Profitvana](https://www.profitvana.com/guides/stripe-fees-in-germany) | V-off (EEA rate) / CONFLICT (non-EEA) |
| Stripe Managed Payments (MoR) | 3.5% on top of standard Stripe processing, charged on the full amount including taxes (about 6.4% + 30c on a US card). | Successor to Lemon Squeezy; public preview since Feb 2026. | [Stripe support](https://support.stripe.com/questions/managed-payments-pricing), [Framekit](https://framekit.ai/blog/lemon-squeezy-vs-stripe-2026) | V-off |
| Lemon Squeezy | 5% + $0.50 headline; surcharges reported (+1.5% non-US, +1.5% PayPal). Acquired by Stripe July 2024; merchants being migrated to Managed Payments. | Do not start a new integration on it without checking migration status. | [Paritydeals](https://www.paritydeals.com/stripe-managed-payments-vs-lemon-squeezy-fees/), [Dodo Payments](https://dodopayments.com/blogs/lemonsqueezy-review) | V-multi |

## 3. Revenue benchmarks

### 3.1 ARPDAU, conversion, transaction size

| Metric | Benchmark | Source | Tag |
|---|---|---|---|
| ARPDAU hypercasual (ads) | $0.03 to $0.08 | [Playio](https://blog.playio.co/arpdau-benchmarks-mobile-games) | V-multi, mobile |
| ARPDAU hybrid casual (IAP + ads) | $0.15 to $0.50 | [Playio](https://blog.playio.co/arpdau-benchmarks-mobile-games) | V-multi, mobile |
| Web/HTML5-specific ARPDAU | No credible published benchmark found. | n/a | Not found |
| Roblox ABPDAU | $12.34 (Q1 2025), $12.86 (Q2 2025), about $12.68 (Q3 2025). This is reported per quarter: $12.34 x 97.8M DAU = about $1.2B Q1 bookings, so about $0.14 per DAU per day (my calculation). | [Roblox Q1 2025 release](https://ir.roblox.com/news/news-details/2025/Roblox-Reports-First-Quarter-2025-Financial-Results/default.aspx), [Q2 2025 release](https://ir.roblox.com/news/news-details/2025/Roblox-Reports-Second-Quarter-2025-Financial-Results/default.aspx) | V-off (figures); per-day conversion EST |
| Roblox bookings per monthly unique payer | $19.92 (Q1 2025), $20.48 (Q2 2025) | same releases | V-off |
| Roblox payers / DAU | Roughly 21% by simple division, but monthly payers vs daily actives are different windows; do not use as a conversion rate. | my calculation | EST |
| F2P payer conversion (mobile) | 1.9% pay in a given month (AppsFlyer 2025 via secondary); typical range 1.5% to 5%; top mid-core 8% to 12% | [appfollow](https://appfollow.io/blog/mobile-game-kpis), [Konvoy](https://www.konvoy.vc/newsletters/freemium-conversion-2-4-in-gaming) | V-multi, mobile |
| F2P payer conversion (web / PC) | No rigorous benchmark found. Unsourced 1% to 5% rule of thumb. One vendor claims PC F2P earns $2 to $8 per MAU per month vs $0.50 to $2 mobile (not credible for a small cosmetic game; treat as upper bound). | [Medium](https://medium.com/@recep.zengin908/the-economics-of-free-to-play-games-why-giving-away-games-is-a-billion-dollar-business-3458a064323c), [culta.ai](https://culta.ai/benchmarks/gaming-benchmarks) | CONFLICT |
| ARPPU (mobile casual, monthly) | $10 to $30 (one source); Day-90 IAP ARPPU $7.26 casual | [appfollow](https://appfollow.io/blog/mobile-game-kpis) | V-multi |
| Average transaction size | No sourced web figure. Model assumes $4.50 / $6 / $8. | n/a | EST |

### 3.2 Portals and ads

| Item | Finding | Source | Tag |
|---|---|---|---|
| CrazyGames revenue share | Not published in the main developer docs. 2026 GameMaker web-jam terms list developers keeping 60% of ad revenue and 70% of in-game purchase revenue; may not apply to normal developers. Pay is calculated monthly from plays and ad performance. Payout threshold EUR 100 via Tipalti. Basic Launch earns nothing; Full Launch requires the SDK. | [Cinevva CrazyGames guide](https://app.cinevva.com/guides/publish-game-crazygames), [CrazyGames ad guide](https://docs.crazygames.com/resources/ad-monetization-guide/), [PortalReady](https://portalready.world/portals/crazygames/) | CONFLICT |
| CrazyGames RPM | CrazyGames calls revenue per 1,000 plays its primary metric but publishes no value. Only datapoint: 451,327 plays earned EUR 556.92 (about EUR 1.20 per 1,000), games launched about 2018. | [DonislawDev](https://donislawdev.com/earnings-and-statistics-from-my-8-games-android-ios-webgl/) | Dated, single developer |
| CrazyGames scale | 35M users (GamesBeat). | [GamesBeat](https://gamesbeat.com/crazygames-hits-35m-users-for-browser-games-and-launches-social-multiplayer-features/) | V-multi |
| Poki revenue share | Reported as 50/50 on Poki-sourced traffic and 100% to developer on traffic you bring yourself; revenue-share deals are web-exclusive (5-year default per one guide); terms are agreement-specific. Poki claims 1B monthly plays and top performers up to EUR 1M/year. | [Cinevva Poki guide](https://app.cinevva.com/guides/publish-game-poki), [Bounty Board](https://www.bountyboard.gg/blog/how-to-monetize-an-html5-game), [Dealroom](https://app.dealroom.co/news/feed/poki-hits-1b-monthly-plays-as-developer-first-model-boosts-top-studio-revenues-tenfold-1) | CONFLICT |
| Typical portal earnings | Anecdotal: $200 to $2,000/month for a decent casual game; $500 to $3,000/month for a first web game on Poki (Cinevva estimate). | [impulsemediahub](https://www.impulsemediahub.com/blog/html5-game-monetization-2026/), [Cinevva](https://app.cinevva.com/guides/publish-game-poki) | Anecdotal |
| Rewarded video eCPM (web) | Blended $4 to $15 (Applixir); US $15 to $28, EU $8 to $15, tier-3 $1 to $3 (Playgama via Cinevva). Take-home after geo, consent, fill, portal share: about $4 to $8 per 1,000 rewarded impressions. Rewarded pays roughly 2x interstitial (vendor claim). | [Applixir benchmark](https://www.applixir.com/blog/how-to-benchmark-your-rewarded-video-ad-revenue-for-your-web-game-2026/), [Cinevva](https://app.cinevva.com/guides/web-game-monetization) | Vendor data |

Portal fit risk [EST, not researched]: portals normally control the ad SDK, may restrict external links, outside login and outside payments, which could conflict with advertiser ad plots that link out and with Paddle checkout. Check each portal's current policy before planning a port.

### 3.3 Retention (no browser-specific benchmark found; mobile proxies)

| Segment | D1 | D7 | D30 | Source |
|---|---|---|---|---|
| Mobile games median | about 26% | about 10% | about 3% to 4% | [Playio](https://blog.playio.co/d1-d7-d30-retention-benchmarks-2026) |
| Casual puzzle | 30% to 40% | 10% to 20% | 3% to 7% | [Playio](https://blog.playio.co/retention-by-game-genre) |
| Hypercasual | 20% to 30% | 5% to 10% | under 2% | [Playio](https://blog.playio.co/retention-by-game-genre) |
| "Good" realistic target | 30% to 35% | about 15% | about 5% | [Segwise](https://segwise.ai/blog/mobile-gaming-app-user-retention-strategies) |
| Top 10% puzzle | 48% | 22% | 12% | [GameInsights](https://www.gameinsights.ai/tools/retention-benchmarks) |

All tagged V-multi but mobile only. A persistent island with ownership and social visits should retain better than hypercasual, hence the DAU/MAU assumption of 8% / 12% / 18% [EST].

## 4. Ad-plot and virtual-economy case studies

| Case | What was reported | Source | Tag |
|---|---|---|---|
| fly.pieter.com (Pieter Levels) | Launched early 2025. Day 10: 19 blimps sold "at various prices" = $38,000/month plus 12 F-16 upgrades at $29.99. Ad price then $5,000/month with plans to keep doubling. Day 17: $87,000 MRR ($1M ARR), 320,000 players, "only 3 ads left". Early blimp sold for $1,000. Peak 26,000 concurrent planes. Sponsors named: bolt.new, Synthflow, CodeRabbit, SideShift. Audience: 600k+ X followers plus Elon Musk attention. | [@levelsio day 10](https://twitter.com/levelsio/status/1896690611257844116), [@levelsio day 17](https://x.com/levelsio/status/1899596115210891751), [@levelsio blimp $1000](https://x.com/levelsio/status/1895126942233350340), [dev.ua](https://dev.ua/en/news/kalichna-shi-hra-zarobyla-vzhe-87k-baksiv-na-reklami-1741866359) | Self-reported |
| fly.pieter.com later | May 2025 snapshot $15K/month; May 2026 article says about $70k to $90k MRR; one blog says mid-2026 bio reads "$0/m". Sources conflict; one analysis argues revenue reflected audience and luck, not a repeatable model. 404 Media (early 2025): $50,000+/month. | [Promptway](https://promptway.com/blog/pieter-levels-flight-sim-to-zero), [KODiQ](https://kodiq.ai/article/ai-news-2026-05-19-pieter-levels-flight-sim-1m-arr-17-days/), [404 Media](https://404media.co/this-game-created-by-ai-vibe-coding-makes-50-000-a-month-yours-probably-wont), [builtwithagents](https://www.builtwithagents.ai/strategy/vibe-coded-flight-sim-1m-arr-17-days) | CONFLICT |
| Vibe Sail (imitator) | About $2,700/month in ad subscriptions after tagging levelsio. | [nichesitegrowth](https://nichesitegrowth.com/67k-mo-from-an-ai-coded-game/) | Secondary |
| Claim Avenue | Plots priced roughly $5 to $500 base; any building can be acquired from its owner for 1.25x value (resale mechanic); top entries $500 to $978; homepage "total sales" $56,534 (undated snapshot); individual plots show visit counts (example 7,269 visits). No founder, launch date or monthly revenue found. | [claimavenue.com](https://claimavenue.com/), [rankings](https://claimavenue.com/rankings) | Observed snapshot |
| Million Dollar Homepage (2005) | $1,037,100 total. No 2024 to 2026 clone reported verifiable revenue (Milliboard exists, no figures). | [Wikipedia](https://en.wikipedia.org/wiki/The_Million_Dollar_Homepage), [Medium](https://medium.com/startup-insider-edge/is-this-the-new-million-dollar-homepage-d98dd7b3d486) | Verified for 2005; none for clones |
| Roblox | Bookings per DAU about $0.14/day; about $20 bookings per monthly payer; "substantially all" bookings come from virtual currency. | Roblox releases (see 3.1) | V-off |
| Sanalika | No current revenue or ARPU found. 2010 data: 9.5M users, 753k island owners, 1,355 items, about 825,000 items sold per month. | [Webrazzi 2010](https://webrazzi.com/2010/12/10/infografik-sanalika/) | Dated |

Read-across: the only large ad-plot result came from a distribution advantage (founder audience). Without one, treat the $5 to $500 plot market as roughly Claim Avenue-scale (low tens of thousands of dollars cumulative) to Vibe Sail-scale (low thousands per month) unless you build your own audience.

## 5. Germany specifics (brief; not legal or tax advice)

| Topic | Finding | Source | Tag |
|---|---|---|---|
| Gewerbeanmeldung Köln | Fee EUR 26 (one guide EUR 26 to 40); online registration possible; deregistration free. Confirm on stadt-koeln.de. | [sevdesk](https://sevdesk.de/ratgeber/gruenden/selbstaendigkeit-anmelden/gewerbe/gewerbe-anmelden-in-koeln/), [Stadt Köln](https://www.stadt-koeln.de/service/produkt/ab-und-ummeldung-eines-gewerbebetriebes-1) | V-multi |
| Gewerbesteuer | Köln Hebesatz 475% (third-party, 2026); Freibetrag EUR 24,500 for sole proprietors, so little or no trade tax at small profit. | [finanz-rechner-hub](https://finanz-rechner-hub.de/steuer/gewerbesteuer/koeln/), [nexvyra](https://nexvyra.de/fakten/gewerbesteuer-hebesatz.html) | V-multi |
| IHK Köln membership | Not researched (a Gewerbe normally triggers mandatory IHK membership; fee exemptions at low profit exist from memory). Verify with IHK Köln. | n/a | EST |
| Kleinunternehmer (§ 19 UStG) | Since 2025: EUR 25,000 net prior-year turnover and EUR 100,000 net in the current year (previously 22,000 / 50,000). Exceeding EUR 100,000 ends the status immediately for the turnover that crosses it. Opting out binds for 5 years. Founding-year treatment has conflicting commentary. | [IHK München](https://www.ihk-muenchen.de/ratgeber/steuern/steuerarten/umsatzsteuer/kleinunternehmerregelung/), [finanz.de](https://www.finanz.de/business/kleinunternehmerregelung/), [ETL ADVISION](https://www.etl-advision.de/aktuelles/neue-kleinunternehmerregelung-seit-2025-2/) | V-multi |
| EU digital sales (OSS) | Since 2021 an EU-wide EUR 10,000 threshold applies to cross-border B2C digital services; above it VAT is due in the customer's country and the Kleinunternehmer exemption does not cover foreign VAT; Kleinunternehmer are excluded from OSS unless they opt into regular taxation. A Merchant of Record (Paddle) is the seller to consumers and handles this, but how your own supply to the MoR is treated needs a Steuerberater. | [sevdesk OSS](https://sevdesk.de/ratgeber/buchhaltung-finanzen/oss/), [hellotax](https://hellotax.com/blog/de/one-stop-shop-kleinunternehmer/) | V-multi |
| Impressum / DSGVO | Impressum duty now in § 5 DDG (TMG replaced 2024-05-14), required for commercial offerings; privacy policy per Art. 13/14 DSGVO; consent before non-essential cookies/tracking (§ 25 TDDDG); essential session/login cookies exempt. Supabase and analytics need processing agreements (Art. 28) and region choice (EU). Fine for missing Impressum reportedly up to EUR 50,000 (section unverified). | [mth-partner](https://www.mth-partner.de/wettbewerbsrecht-anwalt/impressumspflicht-das-telemediengesetz-wurde-durch-das-digitale-dienste-gesetz-ersetzt-dies-muss-beachtet-werden/), [datenschutz-notizen](https://www.datenschutz-notizen.de/websitebetreiber-aufgepasst-abloesung-des-tmg-und-ttdsg-4648163/) | V-multi; processor/Google-login details not verified |
| JuSchG / in-game purchases | 2021 reform added "Interaktionsrisiken" (purchase functions, gambling-like mechanics, chat/contact) to age-rating criteria; tools are descriptors (e.g. increased purchase incentives), default protective settings and parental controls. USK 12 for loot-box titles reported. Loot boxes are not banned outright. Your no-loot-box design lowers risk, but a chat/presence layer and purchase prompts still count. Use IARC (free) rating for web. | [heise](https://www.heise.de/hintergrund/Lootboxen-und-Co-Was-das-neue-Jugendschutzgesetz-fuer-Videospiele-bedeutet-6011613.html), [GamesWirtschaft](https://www.gameswirtschaft.de/politik/jugendschutzgesetz-bundestag-lootboxen/) | V-multi |
| Right of withdrawal (digital content) | 14-day withdrawal applies to distance contracts. For paid digital content the right expires early only if the consumer expressly consents to immediate performance, confirms knowing they lose withdrawal, and you confirm on a durable medium (email) (§ 356 Abs. 5 BGB, tightened 2022). Without this, a full refund can be claimed. Not researched: how this applies specifically to virtual currency. A MoR checkout normally implements this flow. | [it-recht-kanzlei](https://www.it-recht-kanzlei.de/widerrufsrecht-digitale-inhalte-dienstleistungen-2022.html), [Heuking](https://www.heuking.de/de/news-events/newsletter-fachbeitraege/artikel/vorsicht-bei-widerrufsbelehrungen-bei-digitalen-inhalten-und-dienstleistungen.html) | V-multi |

## 6. Scenario model

All scenario numbers are my model outputs [EST] built on the inputs below. The Python model is at `/tmp/claude-0/-home-user/9e5f7ee4-4200-5fce-9b77-0d839c6cfd29/scratchpad/model.py` (outputs in `model.json`). Currency: USD; EUR items converted at 1.15 USD/EUR [EST].

### 6.1 Assumptions (all [EST] unless a source tag is given)

**Player and shop**

| Assumption | Conservative | Base | Optimistic | Basis |
|---|---:|---:|---:|---|
| DAU / MAU | 8% | 12% | 18% | Casual stickiness; retention proxies in 3.3 |
| Paying share of MAU (monthly) | 0.5% | 1.0% | 2.0% | Mobile 1.9% monthly payers; web has no benchmark; cosmetic-only with no pay-to-win is conservative |
| Average transaction | $4.50 | $6.00 | $8.00 | Soft/premium currency bundles |
| Transactions per payer per month | 1.3 | 1.5 | 1.8 | |
| Implied ARPPU (monthly) | $5.85 | $9.00 | $14.40 | Below Roblox $20/payer/month [V-off] because the shop is small |
| Implied ARPDAU, shop + plots at 10k MAU | $0.016 | $0.035 | $0.081 | Roblox about $0.14; hypercasual $0.03 to $0.08 |

**Ad plots** (one-off purchases, no renewals modelled, B2B sales)

| MAU | Conservative | Base | Optimistic |
|---|---|---|---|
| 1,000 | 1 plot x $15 | 3 x $25 | 8 x $40 |
| 10,000 | 4 x $20 | 12 x $30 | 30 x $50 |
| 100,000 | 15 x $25 | 50 x $40 | 150 x $60 |
| 1,000,000 | 40 x $30 | 150 x $50 | 500 x $75 |

Calibration: base at 100k MAU gives $2,000/month, close to the Vibe Sail datapoint ($2.7k/month). Optimistic at 1M MAU gives $37.5k/month, well below fly.pieter.com's $87k peak. Plot count per month is the key unknown; recurring "rent" pricing or resale royalty (Claim Avenue 1.25x model) would raise it and is not modelled.

**Portal and ads**

| Assumption | Conservative | Base | Optimistic |
|---|---:|---:|---:|
| Developer take per 1,000 portal plays | $1.50 | $4.00 | $8.00 |
| Portal plays per month at 1k / 10k / 100k / 1M MAU tier | 0 / 0 / 100k / 1M | 0 / 30k / 400k / 4M | 10k / 150k / 2M / 20M |
| Rewarded-ad opt-in (share of DAU, 1.5 ads/day on own site) | 5% | 10% | 20% |
| Net rewarded eCPM | $3 | $5 | $8 |

Portal plays are extra to MAU (portal players mostly never register). Rewarded ads on your own site are a minor line (under 3% of gross in every case); it is included only to show that ads do not carry this game.

**Payments and tax**

| Assumption | Value |
|---|---|
| Base processor | Paddle 5% + $0.50 per transaction (shop and plot sales). Memo line shows Stripe at an assumed blended 2.8% + $0.29. |
| VAT | Revenue is treated as net of VAT. If you display VAT-inclusive prices, about 15% to 19% of gross leaves as VAT (EU average, [EST]). |
| Income tax, Gewerbesteuer, social insurance | Excluded. Gewerbesteuer is likely EUR 0 below EUR 24,500 profit. |
| Marketing / user acquisition | Excluded (organic growth assumed). |

**Infrastructure drivers** (same formulas in all cases, driven by DAU)

| Driver | Assumption |
|---|---|
| Backend-touching portal share | 10% of portal plays add to DAU and MAU for infra purposes |
| CDN transfer | 6 MB per MAU per month (initial and updated loads) + 1.5 MB per DAU-day |
| CDN requests | 40 per DAU-day |
| Functions | 10 invocations per DAU-day, 30 ms CPU each; $0.60/1M invocations + $0.128/CPU-hour |
| Vercel CDN cost | Cheaper of on-demand ($2/1M requests above 10M; $0.15/GB above 1 TB) and Flat Rate tier ($20/$100/$300) |
| Accounts | 60% of MAU sign in (Supabase Auth MAU); rest play as guest |
| Supabase compute | Micro (credit-covered) below 2k MAU; Small ($5 net) below 20k; Large ($100 net) below 200k; 2XL ($400 net) above |
| Supabase egress | 0.3 MB per DAU-day through Supabase (diffs mostly CDN-served); 250 GB included |
| DB size | 30 KB per registered user, registered = 3x active accounts; 8 GB included |
| Upstash | 20 commands per DAU-day, PAYG capped at $50 (assumed fixed-plan equivalent) |
| Sentry | $0 / $26 / $80 / $250 per tier |
| Analytics | 10 events per DAU-day; PostHog 1M free then $0.00005 falling to $0.0000343, $0.0000295, $0.0000218 at higher volumes (volume tiers from memory) |
| Email (Resend) | Emails = 30% of accounts per month; free under 2,500, Pro $20 to 50k, then $0.90/1,000 |
| Fixed | Domain .com $1/month; X Premium $10; bank $10; bookkeeping/Steuerberater $40 / $60 / $250 / $1,200; moderation/support tooling $0 / $0 / $100 / $500 |

Excluded from scenario costs: a real-time presence layer (see 6.4), image moderation APIs, legal reserves, insurance, paid acquisition.

### 6.2 Scenario tables (USD per month)

### Scenario (a): 1,000 MAU

| Line item (per month, USD) | Conservative | Base | Optimistic |
|---|---:|---:|---:|
| DAU (MAU x DAU/MAU) | 80 | 120 | 180 |
| Paying users (monthly) | 5 | 10 | 20 |
| Cosmetic transactions | 6 | 15 | 36 |
| **Cosmetic shop sales** | $29 | $90 | $288 |
| Ad plots sold (count x avg price) | 1 x $15 | 3 x $25 | 8 x $40 |
| **Ad-plot sales** | $15 | $75 | $320 |
| Portal plays (CrazyGames/Poki, extra to MAU) | 0 | 0 | 10,000 |
| **Portal revenue (developer share)** | $0 | $0 | $80 |
| **Own-site rewarded ads** | $1 | $3 | $13 |
| **Gross revenue (net of VAT)** | $45 | $168 | $701 |
| Blended ARPDAU, shop + plots only (USD/DAU/day) | 0.018 | 0.046 | 0.113 |
| Payment fees, Paddle 5% + $0.50 (base) | -$6 | -$17 | -$52 |
| **Net revenue after Paddle** | $39 | $150 | $649 |
| *Memo: net revenue if Stripe instead (est. blended 2.8% + $0.29; VAT/OSS not included)* | $41 | $158 | $671 |
| Vercel Pro (seat + CDN overage/flat tier + functions) | -$20 | -$20 | -$20 |
| Supabase Pro (+compute, Auth MAU overage, egress, disk) | -$25 | -$25 | -$30 |
| Upstash Redis | $0 | $0 | $0 |
| Sentry | $0 | $0 | $0 |
| Product analytics (PostHog-style, usage-based) | $0 | $0 | $0 |
| Transactional email (Resend) | $0 | $0 | $0 |
| Domain (.com) | -$1 | -$1 | -$1 |
| X Premium (founder marketing) | -$10 | -$10 | -$10 |
| Bookkeeping / Steuerberater | -$40 | -$40 | -$40 |
| Business bank account | -$10 | -$10 | -$10 |
| Moderation / support tooling | $0 | $0 | $0 |
| **Total monthly costs** | -$106 | -$106 | -$111 |
| **Operating result per month (pre income tax)** | -$67 | $44 | $537 |
| Operating result per year | -$807 | $533 | $6,449 |
| Memo: Supabase Auth MAU overage included above | $0 | $0 | $0 |
| Memo: hosting if Cloudflare Workers/Pages instead of Vercel | $5 | $5 | $5 |
| Memo: Vercel CDN on-demand vs flat tier | $0 | $0 | $0 |

### Scenario (b): 10,000 MAU

| Line item (per month, USD) | Conservative | Base | Optimistic |
|---|---:|---:|---:|
| DAU (MAU x DAU/MAU) | 800 | 1,200 | 1,800 |
| Paying users (monthly) | 50 | 100 | 200 |
| Cosmetic transactions | 65 | 150 | 360 |
| **Cosmetic shop sales** | $292 | $900 | $2,880 |
| Ad plots sold (count x avg price) | 4 x $20 | 12 x $30 | 30 x $50 |
| **Ad-plot sales** | $80 | $360 | $1,500 |
| Portal plays (CrazyGames/Poki, extra to MAU) | 0 | 30,000 | 150,000 |
| **Portal revenue (developer share)** | $0 | $120 | $1,200 |
| **Own-site rewarded ads** | $5 | $27 | $130 |
| **Gross revenue (net of VAT)** | $378 | $1,407 | $5,710 |
| Blended ARPDAU, shop + plots only (USD/DAU/day) | 0.016 | 0.035 | 0.081 |
| Payment fees, Paddle 5% + $0.50 (base) | -$53 | -$144 | -$414 |
| **Net revenue after Paddle** | $325 | $1,263 | $5,296 |
| *Memo: net revenue if Stripe instead (est. blended 2.8% + $0.29; VAT/OSS not included)* | $347 | $1,325 | $5,474 |
| Vercel Pro (seat + CDN overage/flat tier + functions) | -$20 | -$21 | -$21 |
| Supabase Pro (+compute, Auth MAU overage, egress, disk) | -$30 | -$30 | -$125 |
| Upstash Redis | $0 | -$1 | -$2 |
| Sentry | -$26 | -$26 | -$26 |
| Product analytics (PostHog-style, usage-based) | $0 | $0 | $0 |
| Transactional email (Resend) | $0 | $0 | -$20 |
| Domain (.com) | -$1 | -$1 | -$1 |
| X Premium (founder marketing) | -$10 | -$10 | -$10 |
| Bookkeeping / Steuerberater | -$60 | -$60 | -$60 |
| Business bank account | -$10 | -$10 | -$10 |
| Moderation / support tooling | $0 | $0 | $0 |
| **Total monthly costs** | -$157 | -$158 | -$275 |
| **Operating result per month (pre income tax)** | $167 | $1,105 | $5,021 |
| Operating result per year | $2,008 | $13,257 | $60,248 |
| Memo: Supabase Auth MAU overage included above | $0 | $0 | $0 |
| Memo: hosting if Cloudflare Workers/Pages instead of Vercel | $5 | $5 | $5 |
| Memo: Vercel CDN on-demand vs flat tier | $0 | $0 | $0 |

### Scenario (c): 100,000 MAU

| Line item (per month, USD) | Conservative | Base | Optimistic |
|---|---:|---:|---:|
| DAU (MAU x DAU/MAU) | 8,000 | 12,000 | 18,000 |
| Paying users (monthly) | 500 | 1,000 | 2,000 |
| Cosmetic transactions | 650 | 1,500 | 3,600 |
| **Cosmetic shop sales** | $2,925 | $9,000 | $28,800 |
| Ad plots sold (count x avg price) | 15 x $25 | 50 x $40 | 150 x $60 |
| **Ad-plot sales** | $375 | $2,000 | $9,000 |
| Portal plays (CrazyGames/Poki, extra to MAU) | 100,000 | 400,000 | 2,000,000 |
| **Portal revenue (developer share)** | $150 | $1,600 | $16,000 |
| **Own-site rewarded ads** | $54 | $270 | $1,296 |
| **Gross revenue (net of VAT)** | $3,504 | $12,870 | $55,096 |
| Blended ARPDAU, shop + plots only (USD/DAU/day) | 0.014 | 0.031 | 0.070 |
| Payment fees, Paddle 5% + $0.50 (base) | -$498 | -$1,325 | -$3,765 |
| **Net revenue after Paddle** | $3,006 | $11,545 | $51,331 |
| *Memo: net revenue if Stripe instead (est. blended 2.8% + $0.29; VAT/OSS not included)* | $3,219 | $12,112 | $52,950 |
| Vercel Pro (seat + CDN overage/flat tier + functions) | -$24 | -$69 | -$132 |
| Supabase Pro (+compute, Auth MAU overage, egress, disk) | -$125 | -$125 | -$686 |
| Upstash Redis | -$9 | -$15 | -$29 |
| Sentry | -$80 | -$80 | -$80 |
| Product analytics (PostHog-style, usage-based) | -$67 | -$119 | -$235 |
| Transactional email (Resend) | -$20 | -$20 | -$24 |
| Domain (.com) | -$1 | -$1 | -$1 |
| X Premium (founder marketing) | -$10 | -$10 | -$10 |
| Bookkeeping / Steuerberater | -$250 | -$250 | -$250 |
| Business bank account | -$10 | -$10 | -$10 |
| Moderation / support tooling | -$100 | -$100 | -$100 |
| **Total monthly costs** | -$696 | -$798 | -$1,557 |
| **Operating result per month (pre income tax)** | $2,310 | $10,747 | $49,774 |
| Operating result per year | $27,722 | $128,961 | $597,290 |
| Memo: Supabase Auth MAU overage included above | $0 | $0 | $260 |
| Memo: hosting if Cloudflare Workers/Pages instead of Vercel | $5 | $7 | $11 |
| Memo: Vercel CDN on-demand vs flat tier | $0 | $42 | $100 |

### Scenario (d): 1,000,000 MAU

| Line item (per month, USD) | Conservative | Base | Optimistic |
|---|---:|---:|---:|
| DAU (MAU x DAU/MAU) | 80,000 | 120,000 | 180,000 |
| Paying users (monthly) | 5,000 | 10,000 | 20,000 |
| Cosmetic transactions | 6,500 | 15,000 | 36,000 |
| **Cosmetic shop sales** | $29,250 | $90,000 | $288,000 |
| Ad plots sold (count x avg price) | 40 x $30 | 150 x $50 | 500 x $75 |
| **Ad-plot sales** | $1,200 | $7,500 | $37,500 |
| Portal plays (CrazyGames/Poki, extra to MAU) | 1,000,000 | 4,000,000 | 20,000,000 |
| **Portal revenue (developer share)** | $1,500 | $16,000 | $160,000 |
| **Own-site rewarded ads** | $540 | $2,700 | $12,960 |
| **Gross revenue (net of VAT)** | $32,490 | $116,200 | $498,460 |
| Blended ARPDAU, shop + plots only (USD/DAU/day) | 0.013 | 0.027 | 0.060 |
| Payment fees, Paddle 5% + $0.50 (base) | -$4,792 | -$12,450 | -$34,525 |
| **Net revenue after Paddle** | $27,698 | $103,750 | $463,935 |
| *Memo: net revenue if Stripe instead (est. blended 2.8% + $0.29; VAT/OSS not included)* | $29,741 | $109,076 | $478,761 |
| Vercel Pro (seat + CDN overage/flat tier + functions) | -$362 | -$2,037 | -$3,131 |
| Supabase Pro (+compute, Auth MAU overage, egress, disk) | -$2,296 | -$2,924 | -$6,147 |
| Upstash Redis | -$50 | -$50 | -$50 |
| Sentry | -$250 | -$250 | -$250 |
| Product analytics (PostHog-style, usage-based) | -$791 | -$1,233 | -$2,052 |
| Transactional email (Resend) | -$153 | -$202 | -$461 |
| Domain (.com) | -$1 | -$1 | -$1 |
| X Premium (founder marketing) | -$10 | -$10 | -$10 |
| Bookkeeping / Steuerberater | -$1,200 | -$1,200 | -$1,200 |
| Business bank account | -$10 | -$10 | -$10 |
| Moderation / support tooling | -$500 | -$500 | -$500 |
| **Total monthly costs** | -$5,623 | -$8,417 | -$13,811 |
| **Operating result per month (pre income tax)** | $22,074 | $95,333 | $450,124 |
| Operating result per year | $264,891 | $1,143,997 | $5,401,491 |
| Memo: Supabase Auth MAU overage included above | $1,820 | $2,405 | $5,525 |
| Memo: hosting if Cloudflare Workers/Pages instead of Vercel | $32 | $50 | $91 |
| Memo: Vercel CDN on-demand vs flat tier | $300 | $1,950 | $2,987 |

### Summary across scenarios (USD / month)

| MAU | Case | Gross revenue | Net after Paddle | Total costs | Operating result | Costs as % of gross |
|---:|---|---:|---:|---:|---:|---:|
| 1,000 | Conservative | $45 | $39 | $106 | -$67 | 237% |
| 1,000 | Base | $168 | $150 | $106 | $44 | 63% |
| 1,000 | Optimistic | $701 | $649 | $111 | $537 | 16% |
| 10,000 | Conservative | $378 | $325 | $157 | $167 | 42% |
| 10,000 | Base | $1,407 | $1,263 | $158 | $1,105 | 11% |
| 10,000 | Optimistic | $5,710 | $5,296 | $275 | $5,021 | 5% |
| 100,000 | Conservative | $3,504 | $3,006 | $696 | $2,310 | 20% |
| 100,000 | Base | $12,870 | $11,545 | $798 | $10,747 | 6% |
| 100,000 | Optimistic | $55,096 | $51,331 | $1,557 | $49,774 | 3% |
| 1,000,000 | Conservative | $32,490 | $27,698 | $5,623 | $22,074 | 17% |
| 1,000,000 | Base | $116,200 | $103,750 | $8,417 | $95,333 | 7% |
| 1,000,000 | Optimistic | $498,460 | $463,935 | $13,811 | $450,124 | 3% |

### Kleinunternehmer check (annualised gross, EUR at 1.15 USD/EUR)

| MAU | Case | Annual gross (EUR) | vs 25,000 prior-year / 100,000 current-year net limits |
|---:|---|---:|---|
| 1,000 | Conservative | 467 | under both |
| 1,000 | Base | 1,750 | under both |
| 1,000 | Optimistic | 7,314 | under both |
| 10,000 | Conservative | 3,943 | under both |
| 10,000 | Base | 14,682 | under both |
| 10,000 | Optimistic | 59,578 | over 25k (would lose KU next year) |
| 100,000 | Conservative | 36,563 | over 25k (would lose KU next year) |
| 100,000 | Base | 134,296 | over 100k (immediate VAT liability) |
| 100,000 | Optimistic | 574,915 | over 100k (immediate VAT liability) |
| 1,000,000 | Conservative | 339,026 | over 100k (immediate VAT liability) |
| 1,000,000 | Base | 1,212,522 | over 100k (immediate VAT liability) |
| 1,000,000 | Optimistic | 5,201,322 | over 100k (immediate VAT liability) |
### 6.3 What the tables say

1. **Break-even is near 1,000 MAU in the base case.** Fixed costs of about $106/month (Vercel $20, Supabase $25, bookkeeping $40, bank $10, X $10, domain $1) are covered by about 14 payers or a handful of plot sales. The conservative 1k case loses about $67/month. Dropping bookkeeping software to a cheap tool and skipping X Premium would cut the floor to about $50 to $60.
2. **Revenue per MAU barely scales up with size in the base case** (about $0.14 per MAU per month at 10k, $0.13 at 100k and $0.12 at 1M). Growth in plot sales is deliberately sub-linear, because plot supply and advertiser demand do not scale with traffic.
3. **Total costs as a share of gross revenue fall from 63% (1k, base) to 6% to 11% (10k to 1M, base), and to 3% to 5% in the optimistic cases.** Cost risk is not hosting but fees: Paddle takes about 10% of gross at base case, which is larger than all infra combined at 10k and 100k MAU.
4. **At 1M MAU, two line items dominate infra:** Supabase Auth overage (about $2.4k/month, or $5.5k optimistic) and Vercel CDN (about $2k to $3k on-demand). Mitigations: serve static and diff assets from Cloudflare R2/Workers (memo line shows about $50 to $90/month instead), keep guests anonymous without Auth rows, and negotiate or self-host auth at that scale.
5. **Kleinunternehmer status ends between 10k and 100k MAU in the base case** (EUR 14.7k/year at 10k; EUR 134k/year at 100k, which breaches the EUR 100,000 current-year limit). Plan the Steuerberater and VAT setup before the 10k MAU mark, especially if you use Stripe rather than a Merchant of Record.
6. **Ranges are wide on purpose.** The optimistic-to-conservative spread is about 15x at each tier; ad-plot sales and portal revenue are the swing factors, and both rest on estimates with no robust public benchmark.

### 6.4 Optional later layers (not in the tables)

| Layer | Rough cost logic | Tag |
|---|---|---|
| Real-time city presence on **Supabase Realtime** | Messages are counted per recipient. If 30% of DAU spend 15 min/day in cities, each sending 2 position updates/s to about 49 neighbours, that is about 2.6M outgoing messages per city user per month; at $2.50/1M this is about $6.50 per city user per month, e.g. about $23k/month at 100k MAU base and about $234k/month at 1M MAU base. Not viable for movement streams; use it only for low-frequency events. | EST from [Realtime pricing](https://supabase.com/docs/guides/realtime/pricing) |
| Real-time city presence on **Cloudflare Durable Objects** (rooms of about 50, WebSocket hibernation) | Incoming messages billed 20:1, outgoing free. Same traffic: about 2,700 billed requests per city user per month (about $0.0004 per user) plus duration for active rooms. Order of magnitude $50 to $150/month at 1M MAU base (about 36k city DAU, about 375 average concurrent). Plus the $5 Workers minimum. | EST from [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing) |
| CrazyGames/Poki build | Hosting is portal-side; your backend still sees API calls (modelled at 10% of plays). Portal shares may reduce cosmetic margin (CrazyGames in-game purchase share reported 70% to developer). | EST |

## 7. One-time startup costs

| Item | Low | Likely | High | Notes | Tag |
|---|---:|---:|---:|---|---|
| Gewerbeanmeldung Köln | EUR 26 | EUR 26 | EUR 40 | Fee per guides; confirm with city | V-multi |
| Domain .com (first year) | $11 | $11 | $52 | .gg would be about $51/year | V-multi |
| Impressum / privacy policy / cookie-consent tooling | EUR 0 | EUR 100 | EUR 300 | Generators or templates | EST |
| Lawyer review of ToS, withdrawal flow, privacy and ad-plot terms | EUR 0 | EUR 600 | EUR 1,500 | Strongly advised before selling to consumers and businesses | EST |
| Steuerberater onboarding / first-year setup | EUR 0 | EUR 150 | EUR 400 | Kleinunternehmer vs regular VAT, MoR treatment | EST |
| Trademark (name/logo) | EUR 0 | EUR 0 | EUR 850 | German DPMA about EUR 290 and EUIPO about EUR 850 per class are from memory | EST |
| Business liability insurance (first year) | EUR 0 | EUR 150 | EUR 300 | Optional | EST |
| Asset licences (music/SFX/fonts) | EUR 0 | EUR 100 | EUR 500 | Voxel art assumed self-made | EST |
| Payment provider and portal accounts | $0 | $0 | $0 | Paddle/Stripe sign-up and CrazyGames/Poki submission reported free | V-multi |
| Cash buffer for 3 months of fixed costs | $320 | $320 | $500 | About 3 x $106 | EST |
| **Total (approx.)** | **about EUR 400** | **about EUR 1,500** | **about EUR 4,000** | | EST |

## 8. Recommendations and open checks

1. **Start on Vercel Pro + Supabase Pro** (about $46/month); keep static voxel assets and block diffs on a CDN path you can later move to Cloudflare R2/Workers without code changes.
2. **Request Paddle sub-$10 pricing in writing** (or test Stripe with a Steuerberater-approved VAT process). Enforce a minimum purchase around $4.99 to $5 and make the shop bundle-driven.
3. **Do not use Supabase Realtime for movement streams;** plan presence on Durable Objects or a similar WebSocket layer.
4. **Validate the ad-plot market early** with a small founder-audience launch; the evidence says audience, not game traffic, drove fly.pieter.com.
5. **Treat CrazyGames/Poki as a marketing channel first** (no public RPM, possible exclusivity and link/login restrictions).
6. **Items to verify on official pages before budgeting:** Vercel Pro included allowances after Flat Rate CDN; Supabase Pro egress (250 vs 500 GB) and compute credit scope; PostHog free tier status; Paddle sub-$10 terms; Stripe non-EEA card rate; CrazyGames revenue share and exclusivity; IHK Köln fee; withdrawal-right handling for virtual currency; whether Google sign-in needs consent handling on your setup.

## 9. Not legal or tax advice

German tax, VAT, consumer-protection and youth-protection points above are a research summary from secondary sources, not advice. Have a Steuerberater and, for the shop and ToS, a lawyer confirm them before launch.
