# Monetization teardown: how comparable games make money (round 3)

Prepared 2026-10-17 for Semih. Extends [monetization-costs.md](../monetization-costs.md) (§1, §3, §6) and [fishing-boats.md](../round-2/fishing-boats.md); does not repeat them. Public sources only (store pages, filings, developer talks, press, trackers). No code was reverse engineered and no assets were copied. Not legal, tax or investment advice. USD unless marked EUR; EUR to USD at 1.15 as in round 1. Newest data: Roblox Q2 2026 (reported 2026-07-30), Nintendo Q1 FY27 (2026-08-06).

Evidence tags: **[V]** official page, filing, store listing or regulator text I opened · **[V†]** official source seen only inside a search-result summary · **[S]** secondary (press, AppMagic, Sensor Tower, wikis) · **[EST]** my arithmetic or judgment · **[CONFLICT]** sources disagree. Store prices were read on 2026-10-17. "Converts" and "Retains" lines are qualitative: I found no D1/D7/D30 for any game here and no paying share for any fair-model cozy game.

## 1. Summary

1. **Fair subscriptions sell capacity and expression, not speed, and the field is moving that way.** Roblox stopped selling Premium (a monthly Robux stipend) and launched benefits-only Roblox Plus at $4.99 on 2026-04-30 [V†]. Minecraft Realms charges the host $3.99 or $7.99 and invited friends pay nothing [V†]. Pocket Camp Club's shorter crafting times are the thing to avoid; Nintendo closed the free-to-play game in Nov 2024 and sold an offline version for $9.99, later $19.99 [S]. Tinyholm+ as drafted already fits this pattern.
2. **No comparable publishes a paying share.** Reference points: Club Penguin about 5.8% of registered users paid in 2007 [S, EST], mobile games 1.9% monthly payers [S], subscription apps 2.0 to 2.6% download-to-paid in 35 days [S], Duolingo 9.0% of MAU [V†, EST]. The plan's 0.5 / 1 / 2% is plausible and unproven. Measure after launch.
3. **The plan's revenue per payer looks gross.** €3.99 is $4.59; after 19% VAT and Paddle's 5% + $0.50 it nets $3.13 (68%), and the annual plan nets $2.61 per month [EST]. Base-case break-even moves from about 1,700 to about 2,800 MAU [EST]. Items under €2 lose 27 to 49% to Paddle's fee, so the €0.99 bobbers and emotes in fishing-boats.md cannot be single SKUs.
4. **What converts without pressure:** gifting (Sky: about 22% of revenue from gifts, 40 to 50% of season passes gifted [S]), a standing shop with a public charter (Palia [V]), small themed packs (Toca Boca $0.99 to $4.99 per world, no ads [V]). A one-time price still sells in cozy: Stardew Valley 41M copies at $14.99 [V], Tiny Glade 616k copies in month one [S].
5. **Fair is necessary, not sufficient.** Palia (cosmetic only, no loot boxes, no rotating shop) laid off about a third of its staff after its 2024 Steam launch, with a second round reported soon after [S]; Rec Room's creator economy kept about 30 cents per dollar and the game shut down 2026-06-01 [S]. Dark patterns are punished: FTC $245M in refunds [V]; Pokémon GO's Remote Raid Pass +95% drew a backlash that included threats to developers [S]. A solo cost base is Tinyholm's advantage; keep scope small.

**Plan assumptions to change** (numbers in §7): (a) treat revenue per payer as net of VAT and fees; (b) split payers into Plus and shop-only, annual mix 30 / 40 / 50%; (c) base break-even about 2,800 MAU, not 1,700; (d) no single SKU under €1.99; (e) no price-level A/B test until about 80k new users have seen the offer; (f) a Steam one-time edition is unmodelled upside.

## 2. Teardown by game

"Fit" says what Tinyholm can adopt or must refuse under the CLAUDE.md rules.

### 2.1 Cozy life-sims and farms

**Animal Crossing: New Horizons** (Nintendo, 2020, Switch)
- Model: one-time sale; one paid DLC, Happy Home Paradise, $24.99 ([Game Informer](https://www.gameinformer.com/2021/10/15/nintendo-switch-online-expansion-pack-pricing-revealed)) [S]; Switch 2 upgrade pack $4.99 ([Nintendo Life](https://www.nintendolife.com/news/2025/10/animal-crossing-new-horizons-is-nintendos-cheapest-switch-2-edition-yet)) [S]. No shop.
- Numbers: 50.29M units at 2026-06-30, +0.38M in the quarter ([Shacknews](https://www.shacknews.com/article/150276/animal-crossing-new-horizons-50-million-units-sold), citing Nintendo's 2026-08-06 report) [S].
- Converts and retains: IP, a real-time clock with seasons, collecting, visiting friends. Avoids: any sold shortcut, currency or timer.
- Fit: adopt the clock-and-collection loop (HANDOFF decision 2). The price does not transfer; the IP sets it.

**Animal Crossing: Pocket Camp** (Nintendo, 2017 to 2024, mobile) and **Pocket Camp Complete**
- Free-to-play: Leaf Tickets (hard currency) from A$1.49 for 20 to A$62.99 for 1,200 at soft launch. Tickets bought bait, fertilizer (5 tickets skipped about 3 hours of fruit growth), a second crafting slot (80 tickets) and quarry entry; a 72-hour starter pack; the quarry was free if five friends joined ([PocketGamer.biz, 2017-10-27](https://www.pocketgamer.biz/how-does-animal-crossing-pocket-camp-monetise/)) [S].
- Pocket Camp Club (2019-11-21): $2.99 a month (caretaker villager, 60 Leaf Tickets) or $7.99 (five Fortune Cookies, storage for 5,000 more items); both shorten crafting times ([TouchArcade](https://toucharcade.com/2019/11/20/animal-crossing-pocket-camp-pocket-club-subscription-pricing-contents-ios-android-nintendo/)) [S].
- Retains: real-time crafting and regrowth timers, friend visits, limited-time events [S].
- Numbers: over $250M lifetime by Nov 2021; $77.5M in 2020 (+23.6%); Japan 67.3% ([Sensor Tower](https://sensortower.com/blog/animal-crossing-pocket-camp-250-million-revenue)) [S].
- End: servers closed 2024-11-28/29. Pocket Camp Complete, an offline paid app, launched at $9.99 until 2025-01-31, then $19.99; Leaf Tickets, Club and visiting were removed ([Nintendo Life](https://www.nintendolife.com/news/2025/01/psa-animal-crossing-pocket-camp-complete-launch-discount-ends-soon)) [S].
- Fit: adopt a cheap tier whose perks are storage and a helper. Reject tickets, skip-the-wait items and starter-pack timers. Nintendo's own final form was a one-time price.

**Hay Day** (Supercell, 2012, mobile)
- Prices (App Store US): Diamonds $1.99 to $39.99, Farm Pass $4.99, Farm Pass Bundle $11.99, special offers $0.99 to $4.99. The listing declares loot boxes, advertising and chat ([App Store](https://apps.apple.com/us/app/hay-day/id506627515)) [V].
- Numbers: $1.5B lifetime, 13% of H1 2026 farming revenue (farming $576M, +15% y/y), which implies about $75M in H1 2026 [EST]. Record $1M day on 2026-05-01 from one LiveOps push: two collection events, task rewards, an exchange shop and six or more special offers ([Mobilegamer.biz, 2026-08-05](https://mobilegamer.biz/data-digest-sensor-towers-h1-analysis-hay-days-comeback-julys-top-games-big-krafton-numbers-and-more/), AppMagic) [S]. 2021: $183M, +35% (Sensor Tower) [S].
- Converts and retains: diamonds to skip real-time production timers, stacked offers, neighbourhood play and weekly Derby events [S]. Avoids: nothing relevant to us.
- Fit: reject loot boxes, ads, offer stacking and diamonds-for-time. Takeaway [EST]: longevity looks driven by live events and social play, not price; the $4.99 pass is the only price point worth comparing.

**Stardew Valley** (ConcernedApe, 2016)
- Model: one-time $14.99 / €13.99 / £10.99; five major post-release updates, the third added multiplayer; no DLC or shop listed ([press page](https://www.stardewvalley.net/press/)) [V].
- Numbers: over 41M copies at Dec 2024 (26M+ PC, 7.9M Switch) [V]; 11M of them in 2024 ([PSU](https://www.psu.com/tag/stardew-valley-surpasses-41-million-copies-sold/)) [S]. A CNN wire item says "just shy of 50M" with no source [CONFLICT].
- Converts and retains: price, depth, seasonal calendar, community bundles, relationships, later co-op. Avoids: shop, ads and timers (none listed).
- Fit: adopt as the model for a Steam one-time edition and for free major updates as the trust asset.

**Palia** (Singularity 6, F2P, 2023)
- Charter, 2022-02-16, by the business lead: cosmetic content only; "will not monetize any core gameplay"; no loot boxes; no rotating store, items available all the time (with possible exceptions); no FOMO tricks; prices may rise ([palia.com](https://palia.com/palia-business-model/)) [V].
- Numbers: 3M+ players before Steam ([MMOs.com](https://mmos.com/news/palia-touts-3-million-players-since-pc-launch)); Steam launch peak 11.9k concurrent ([Mein-MMO](https://mein-mmo.de/en/cute-mmo-starts-anew-on-steam-receives-mediocre-reviews-fires-every-3rd-employee,1112145/)); later claim of 10M+ players ([GamesBeat](https://gamesbeat.com/?p=321353)) [S]. Layoffs of about 35% of staff in Apr 2024, a month after the Steam launch, and a second round reported in May; counts differ between outlets, 36 versus 49 people ([VGC](https://www.videogameschronicle.com/news/palia-studio-singularity-6-has-laid-off-36-employees/), [Game Developer](https://gamedeveloper.com/business/report-palia-studio-singularity-6-lays-off-36-employees)); Daybreak bought the studio in Jul 2024 [S]. No revenue published.
- Converts and retains: a wardrobe for self-expression, a shared world, daily quests, shared fishing hotspots (fishing-boats.md) [S].
- Fit: adopt the charter and the standing shop. Warning [EST]: the fair model did not carry a studio-size team; Tinyholm's solo cost base is the difference.

**Cozy Grove** (Spry Fox, 2021) and **Disney Dreamlight Valley** (Gameloft)
- Cozy Grove: launched on Apple Arcade (flat subscription, no purchases or ads), then PC/console at $14.99 in Apr 2021 and a paid DLC in Apr 2022; the CEO wanted a "delightful ritual" you return to daily, not a binge ([Gematsu](https://gematsu.com/2021/03/cozy-grove-now-available-for-apple-arcade-launches-april-8-for-ps4-xbox-one-switch-and-pc), [PocketGamer.biz](https://www.pocketgamer.biz/apple-arcade-spry-fox-david-edery/)) [S]. No revenue found. Fit: adopt daily-ritual pacing with no sold skips.
- Dreamlight Valley: kept a premium price after planning F2P, then added a paid Star Path in Moonstones (2,500 or 3,300), with 3 versus 6 parallel duties on the free track ([Push Square](https://www.pushsquare.com/news/2023/11/unlock-free-disney-dreamlight-valley-content-on-ps5-ps4-as-the-releases-future-is-revealed), [Epic FAQ](https://store.epicgames.com/p/disney-dreamlight-valley-faq-97ebca)) [S]. Fit: reject premium price + currency + pass stacked on one game.

### 2.2 Social worlds and the membership era

**Club Penguin** (2005 to 2017, Disney from 2007)
- Model: subscription only; $5.95 a month or $57.95 a year at the 2007 sale; members dress up, decorate igloos and see new areas first; "completely funded through subscriptions" ([VentureBeat, 2007-08-01](https://venturebeat.com/business/disney-buys-club-penguin-in-700-million-deal)) [S].
- Numbers: over 700k paying subscribers of over 12M users, deal $350M + $350M earn-out. That is 5.8% of users, who were registered accounts, not MAU [EST]. No later paying count was published ([The Register](https://www.theregister.com/2007/08/02/disney_club_penguin/)) [S]. Disney closed the original in 2017 ([Variety](https://variety.com/2017/digital/games/disney-club-penguin-shut-down-1201974233)) [S].
- Retains: parties, minigames, igloo decoration, pets, membership as status [S]. Avoids: advertising.
- Fit: proof that a kids/teen social world can live on a subscription. Reject gating areas and story by membership.

**Habbo** (Sulake)
- Model: virtual currency buys fixed-price furniture, about $0.20 per room decoration; Habbo Club was the only subscription (priority entry, special features) ([TechCrunch, 2006-07-10](https://techcrunch.com/?p=2088), [MarketingSherpa, 2006-08-18](https://marketingsherpa.com/article/case-study/how-to-get-teens-to)) [S].
- Numbers: about $30M revenue in 2005 on about 7M monthly uniques; 88% of 2006 revenue from currency, the rest advertising; US average paid revenue $15 to $16 a month (unit unclear); about 80% of growth was viral [S]. Later figures seen only in a search summary: $60M revenue in 2009, ARPPU over €22 in 2010 [S, unopened].
- Converts and retains: cheap decoration of a personal room, contests that spread by friends, a club for status [S].
- Fit: small-decoration micro-purchases converted. Reject currency, tradable rares, ads.

**Toca Boca** (Spin Master; Toca Life World, now Toca Boca World)
- Model: in 2018 moved from paid apps to a free download with per-world purchases ([Axios](https://www.axios.com/2018/11/21/toca-boca-in-app-purchases-toca-life-world)) [S]. Today: world and pack purchases from $0.99 to $4.99 (Modern Mansion $2.99, Character Creator $4.99, Hospital $3.99), no subscription listed, "No third-party ads ever", no chat, 897K ratings at 4.3 ([App Store](https://apps.apple.com/us/app/toca-life-world-build-a-story/id1208138685)) [V].
- Converts and retains: open pretend play with no goals or timers; each world is a complete toy [S].
- Numbers: Spin Master Digital Games revenue 2025 $199.0M, +21% in one summary and +16% in another [CONFLICT]; it includes Piknik and partnerships, so Toca alone is unknown ([Spin Master Q4 2025](https://www.newswire.ca/news-releases/spin-master-reports-q4-2025-financial-results-865384470.html)) [S].
- Fit: adopt pack-per-theme at fixed prices with no currency and a no-ads promise on the store page.

**Animal Jam, VRChat and Rec Room** (short)
- Animal Jam: memberships were about 85% of roughly $150M lifetime revenue by 2018 ([Wikipedia](https://en.wikipedia.org/wiki/Animal_Jam_Classic)); 1-month membership $8.99 on the US App Store ([App Store](https://apps.apple.com/app/id1003820457)) [S]. Confirms membership-led kids worlds.
- VRChat+: $9.99 a month or $99.99 a year at Steam launch ([UploadVR](https://uploadvr.com/vrchat-plus-subscription-steam/)) [S]. Creator Economy since 2024-05-18 requires an active VRC+ for creators; announced split about 50% creators / 30% platform fees / 20% VRChat ([VRChat wiki](https://wiki.vrchat.com/wiki/Creator_economy)) [S]. Fit: a subscription sold as identity and convenience.
- Rec Room: layoffs of about 16% (Mar 2025) and about half (Aug 2025), shutdown 2026-06-01; it kept roughly 30 cents per dollar on user-made items versus 70 on its own; "costs always ended up overwhelming the revenue" ([UploadVR](https://uploadvr.com/rec-room-to-shut-down-in-june), [Road to VR](https://roadtovr.com/?p=173047)) [S]. Fit: reject a creator economy before unit economics.

### 2.3 Premium cozy indies (price proof)

**Webfishing** ($4.99, 2024): per [fishing-boats.md](../round-2/fishing-boats.md): peak about 24k concurrent, estimated 1.3 to 1.9M copies and $5 to $7M gross (third-party estimates); spread by word of mouth; in-game money buys rods, lures, cosmetics [S]. Fit: low price plus friends-in-one-lobby sells without a shop.

**Tiny Glade** (Pounce Light, 2024): €14.79 on Steam, single-player, no purchases listed, soundtrack DLC €6.89, 97% positive of 14,001 reviews ([Steam](https://store.steampowered.com/app/2198150/Tiny_Glade/)) [V]. 616,528 copies and 34,496 daily players one month after launch, from 1.3 to 1.9M wishlists (developer data via GameDiscoverCo: [Gigazine](https://gigazine.net/gsc_news/en/20241120-tiny-glade-600k-sold-reason)) [S]. Fit: a diorama that looks good in a clip sells at €15; supports a Steam one-time edition.

### 2.4 Platforms and live services

**Roblox**
- Q2 2026 (quarter to 2026-06-30): bookings $1,557M (+8%), 123M DAU, 29B hours, 27M average monthly payers (+15%); DevEx payments to creators $363M in the quarter ([SEC 8-K ex. 99.1](https://www.sec.gov/Archives/edgar/data/0001315098/000162828026051059/ex991-robloxq22026earnin.htm), [IR release](https://ir.roblox.com/news/news-details/2026/Roblox-Reports-Second-Quarter-2026-Financial-Results/default.aspx)) [V]. My divisions: $12.66 bookings per DAU for the quarter, about $19.2 per payer-month, creators 23% of bookings [EST]. Disabling the sale of cross-experience game passes weighed on monetization [V]; management's reported explanation for slower bookings is a shift from high-monetizing 2025 viral games to lower-monetizing ones [S]. FY2025 creator earnings $1,503.1M versus $922.8M in 2024 ([10-K](https://www.sec.gov/Archives/edgar/data/1315098/000131509826000024/rblx-20251231.htm)) [V†].
- DevEx: $0.0038 per Robux (from 2025-09-05, was $0.0035), $0.0054 on some Robux from US 18+ verified buyers, 30,000 Robux minimum, one cash-out a month ([docs](https://create.roblox.com/docs/production/monetization/developer-exchange)) [V].
- Subscription: Premium ($4.99 / $9.99 / $19.99 for 450 / 1,000 / 2,200 Robux a month, per a developer-forum analysis [S]) closed to new sign-ups 2026-04-30. Roblox Plus, $4.99 a month, benefits only: discounts of 10% rising to 20% funded by Roblox so creators' per-item earnings stay the same, free private servers, trade/sell/publish items, badge, profile frames ([newsroom](https://about.roblox.com/en-au/newsroom/2026/04/introducing-roblox-plus-subscription) [V†], [benefits page](https://about.roblox.com/what-is-roblox-plus) [V]).
- Converts and retains: avatar items, game passes, friends' experiences; the subscription adds discounts that grow with tenure [V†/S].
- Fit: adopt benefits-only subscription and platform-funded member discounts. Reject Robux-style currency. A creator marketplace is a later option (§4 note).

**Minecraft** (Mojang)
- Model: one-time sale (Java and Bedrock for PC from $29.99, [Xbox Store](https://www.xbox.com/en-US/games/store/minecraft-java-edition/9pj8266bhfwn) [V†]), over 300M copies announced 2023-10 ([Kotaku](https://kotaku.com/minecraft-live-2023-300-million-number-copies-sold-1850931010)) [S]; a 350M claim has no solid source [CONFLICT]. Realms $3.99 a month (host + 2 players) and Realms Plus $7.99 (host + 10, includes Marketplace Pass); invited friends need no subscription ([minecraft.net](https://www.minecraft.net/en-us/realms), cached pages) [V†].
- Marketplace Pass: $3.99 a month, 150+ items refreshed monthly, items that leave the catalog must be bought to keep, monthly character items you redeem are kept, 30-day trial ([Windows Central](https://www.windowscentral.com/gaming/minecraft/mojang-decides-minecraft-needs-its-own-xbox-game-pass-costs-dollar399-a-month-in-the-marketplace)) [S]. Marketplace content is sold in Minecoins; creator share unpublished, creators report about 70/30 [S].
- Converts and retains: an open sandbox, friends on a shared Realm, a catalog of add-ons [S].
- Fit: adopt host-pays capacity with free guests, and a rotating-catalog pass at $3.99. Reject Minecoins.

**Fortnite** (Epic)
- Fortnite Crew $11.99 a month: monthly Crew Pack "yours to keep", Battle Pass, V-Bucks. Since 2024-12-01, new subscribers can claim premium Battle Pass rewards only while subscribed. Terms promise 30 days' notice of fee changes ([Epic](https://www.fortnite.com/fortnite-crew-subscription), [terms](https://legal.epicgames.com/epicgames/fortnite-crew-terms)) [V†].
- Mar 2026: same dollar packs, fewer V-Bucks ($8.99: 1,000 to 800; $22.99: 2,800 to 2,400); Battle Pass 1,000 to 800 V-Bucks, but the refund on completion no longer includes the +500 bonus ([Playday](https://playday.one/2026/03/10/epic-raises-the-price-of-v-bucks-in-fortnite/), [GamesMarket](https://www.gamesmarket.global/epic-games-raises-prices-for-v-bucks-fortnite/)) [S].
- Loot boxes: paid blind llamas were removed from Save the World in 2019; Battle Royale never had them ([Variety](https://variety.com/2019/gaming/news/epic-games-rids-fortnite-of-blind-loot-boxes-1203118046)) [S]. FTC, 2022-12-19: $275M COPPA penalty plus $245M refunds over single-press purchases, locking accounts of users who disputed charges, and more than a million ignored complaints ([FTC](https://www.ftc.gov/news-events/news/press-releases/2022/12/fortnite-video-game-maker-epic-games-pay-more-half-billion-dollars-over-ftc-allegations)) [V].
- Converts and retains: skins as self-expression, seasonal pass value, live events [S].
- Fit: adopt a keep-forever monthly pack and 30-day notice. Reject tying earned rewards to an active subscription, silent devaluation, dark-pattern checkout.

**Sky: Children of the Light** (thatgamecompany, free, 2019)
- Prices (App Store US): Season Pass $9.99, Season Pass Pack $19.99, Gift Season Pass $9.99, Season Candles $4.99, Regular Candles $4.99 to $49.99, Starter Pack $4.99, cosmetic duo $11.99; 268K ratings at 4.8, age 13+, chat and user content ([App Store](https://apps.apple.com/us/app/sky-children-of-the-light/id1462117269)) [V].
- Design (GDC 2022 as reported 2022-04-01): purchases should feel like gifts; no lottery IAP; at first players could not buy items for themselves; about 22% of revenue came from gifts; 40 to 50% of season passes were gifted; a gift-only pass token was added ([PocketGamer.biz](https://www.pocketgamer.biz/jenova-chen-sky-seven-year-development-monetising-his-way)) [S].
- Numbers: 160M downloads in Apr 2022, 270M+ mobile by mid-2025 ([Games & Numbers](https://gamedevreports.substack.com/p/games-and-numbers-july-2-july-15)); launch week about $175k ([Sensor Tower](https://sensortower.com/blog/sky-children-of-the-light-1-million-downloads)) [S]. No lifetime revenue or paying share found.
- Converts and retains: seasonal cosmetics, gifts to friends, a cooperative world with friend-only chat unlocks [S].
- Fit: adopt gifting to friends and the anti-lottery stance. Reject candles (currency) and caps.

**Pokémon GO** (Niantic, now Scopely)
- Numbers: about $9.1B lifetime store spend over ten years, excluding the web shop; peak year five about $1.4B (+51%); 2024 $796.6M; $297M in the first seven months of 2025 (AppMagic) ([PocketGamer.biz, 2026-07-06](https://www.pocketgamer.biz/pokemon-go-celebrates-10th-anniversary-with-over-9bn-in-revenue/)) [S]. The article prints year ten as "$6.8bn", which cannot fit a $9.1B total [CONFLICT]. Spend may be moving to the web shop, an inference [S].
- Remote Raid Pass went from 100 to 195 coins (3-pack 300 to 525) with a five-raid limit added in 2023; backlash included threats to developers ([TechCrunch](https://techcrunch.com/2023/03/30/pokemon-go-will-raise-the-price-of-remote-raid-passes), [GGRecon](https://www.ggrecon.com/articles/pokemon-go-devs-receive-death-threats-over-remote-raids/)) [S]. GO Fest Chicago 2026 tickets $28 early, $33 general ([Fox 32](https://www.fox32chicago.com/news/pokemon-go-fest-chicago-2026-tickets-pricing-what-know)) [S].
- Converts and retains: raids with friends, events, walking. Cosmetics (avatar styles) and Coin bundles were not itemized in my sources [S].
- Fit: adopt web checkout for margin. Reject repricing staples. Event tickets are a deferred idea (FOMO risk).

**The Sims 4** (EA): base game free since 2022-10-18; Stuff Packs $9.99, Game Packs $19.99, Expansion Packs $39.99, Kits about £4.99 (25 by Sep 2023) ([Prima Games](https://primagames.com/tips/how-much-is-all-the-sims-4-dlc-sims-4-price-guide), [Lowyat](https://lowyat.net/2022/284451/eight-years-after-its-release-the-sims-4-will-soon-be-completely-free-to-play)) [S]. No randomness. Converts and retains: themed packs for a creative sandbox [S]. Fit: adopt a tiered pack ladder.

### 2.5 Habit app

**Finch** (Finch Care PBC, self-care pet)
- App Store US lists ten Finch Plus items from $5.99 to $69.99 (periods not shown), 765K ratings at 4.9, age 9+ ([App Store](https://apps.apple.com/us/app/finch-self-care-pet/id1528595748)) [V]. Press lists $9.99 a month and $69.99 a year at list price, with discounts to $39.99 [S]. Rainbow Stones are earned only and cannot be bought ([wiki](https://finch.fandom.com/wiki/Rainbow_Stones)) [S].
- Numbers: Sensor Tower shows about $2M iOS and $0.9M Google Play revenue for the last month (about $2.9M); other estimates run $0.9M to $4M a month; bootstrapped [S, low confidence, 4x spread].
- Retains: daily check-ins, a pet that grows and never dies, goals instead of streak loss [S]. Avoids: a purchasable currency.
- Fit: adopt for HANDOFF decision 8: a subscription-only avatar-care loop with no currency and no punishment.

## 3. Benchmarks (a)

**Paying share and spend per payer**

| Reference | Paying share | Spend per payer | Source and tag |
|---|---|---|---|
| Club Penguin 2007, subscription-only kids world | over 700k of over 12M users, about 5.8% (registered, not MAU) | $5.95 a month list | VentureBeat [S], division [EST] |
| Habbo 2006 | not reported | US average paid revenue $15 to $16 a month (unit unclear); 88% of revenue from currency | MarketingSherpa [S] |
| Mobile F2P, all genres | 1.9% pay in a month (AppsFlyer 2025) | casual $10 to $30 a month; day-90 IAP $7.26 | [appfollow](https://appfollow.io/blog/mobile-game-kpis), round 1 [S] |
| Subscription apps, RevenueCat 2026 | download-to-paid in 35 days: 2.6% N. America, 2.0% W. Europe, 1.4% India/SE Asia; 2.8% for high-priced apps versus 1.4% for low-priced | median annual price $34.80 | [ppc.land](https://ppc.land/ai-apps-earn-41-more-per-user-but-churn-30-faster-revenuecat-finds/), [Admiral](https://admiral.media/?p=282671) [S] |
| Duolingo, Q2 2026 | 12.7M paid of 140.6M MAU = 9.0% | n/a | [SEC 8-K](https://www.sec.gov/Archives/edgar/data/0001562088/000162828026053299/q2fy26duolingo6-30x26share.htm) [V†], division [EST] |
| Roblox, Q2 2026 | 27M average monthly payers against 123M DAU (different windows; not a rate) | about $19.2 bookings per payer-month | SEC 8-K [V], division [EST] |
| Animal Jam | not reported | memberships about 85% of $150M lifetime (2018) | Wikipedia [S] |
| Sky, Hay Day, Pokémon GO, Palia, Finch | not reported | Sky gifts about 22% of revenue; Hay Day about $75M H1 2026; GO $796.6M in 2024; Finch about $0.9M to $4M a month | see §2 [S] |

Reading: the reference points run from 1.4% (low-priced subscription apps in India and SE Asia) through 1.9% (mobile games) and 2.0 to 2.6% (subscription apps) to 5.8% (Club Penguin) and 9.0% (Duolingo). None is a fair-model cozy game, most are mobile or pre-2010 web, and none separates subscribers from shop buyers.

**Subscription, pass and one-time price points** (EUR where the product is priced in EUR)

| Product | Price | What it sells | Tag |
|---|---|---|---|
| Pocket Camp Club (2019) | $2.99 / $7.99 a month | caretaker + 60 tickets / cookies + storage; both shorter crafting | [S] |
| Minecraft Marketplace Pass | $3.99 a month | rotating cosmetic catalog | [S] |
| Minecraft Realms / Realms Plus | $3.99 / $7.99 a month | host + 2 / host + 10 friends; Plus adds the catalog | [V†] |
| Roblox Plus (since 2026-04-30) | $4.99 a month | discounts, private servers, frames, trading | [V†] |
| Roblox Premium (closed to new) | $4.99 / $9.99 / $19.99 | 450 / 1,000 / 2,200 Robux a month | [S] |
| Club Penguin (2007) | $5.95 a month, $57.95 a year | cosmetics, igloo, new areas first | [S] |
| Hay Day Farm Pass | $4.99 (bundle $11.99) | season pass | [V] |
| Animal Jam | $8.99 a month (US App Store) | membership | [S] |
| Sky Season Pass | $9.99 (pack $19.99, gift $9.99) | seasonal cosmetics | [V] |
| VRChat+ | $9.99 a month, $99.99 a year | profile, gallery, creator access | [S] |
| Finch Plus | list about $9.99 a month, $34.99 to $69.99 a year | habit app cosmetics and quests | [V]/[S] |
| Fortnite Crew | $11.99 a month | monthly pack, Battle Pass, V-Bucks | [V†] |
| Typical subscription app | $7.99 to $9.99 a month, $29.99 to $39.99 a year | n/a | RevenueCat [S] |
| One-time | Stardew $14.99, Tiny Glade €14.79, Cozy Grove $14.99, Webfishing $4.99, Pocket Camp Complete $9.99 then $19.99, ACNH DLC $24.99 | | [V]/[S] |
| **Tinyholm+ (proposed)** | €3.99 a month, €34.99 a year (27% off) | | plan |

Teen-facing subscriptions cluster at $3.99 to $4.99; adult-facing ones at $9.99 to $11.99. €3.99 sits at the low end; €34.99 a year sits on the market median.

## 4. Ten mechanics worth adopting (b)

1. **Subscription sells capacity and expression, never speed.** Realms (host pays, guests free), Marketplace Pass, Roblox Plus, VRChat+. Rule: Tinyholm+ never sells time skips; no pay-to-win.
2. **Catalog access while subscribed, plus one keep-forever pick a month.** Crew Pack "yours to keep", Marketplace Pass monthly items. Already in fishing-boats.md; now it has precedent. Rule: fair by default; cancelling costs little.
3. **Standing shop with a public charter.** Palia: cosmetic only, no loot boxes, no rotating shop; Toca: "No third-party ads ever". Publish "What Tinyholm never sells" before the first sale. Rule: no guilt timers (and no PEGI bump for time-limited offers).
4. **Small themed packs at fixed real-money prices, no currency.** Toca $0.99 to $4.99, Sims 4 ladder $9.99 / $19.99 / $39.99. Rule: no premium currency; show real-money prices (EU CPC principles).
5. **Gifting to confirmed friends.** Sky: about 22% of revenue from gifts, 40 to 50% of passes gifted. Gift a Plus month or a pack; each gift also introduces a new player. Rule: friends-only; parent approval for under-18 purchases.
6. **A seasonal journal with a free track and a paid cosmetic track, claimable after the season.** Fortnite pass, Sky Season Pass, Star Path, adapted: a long claim window and nothing lost for being away. Rule: no guilt timers, no streak punishment.
7. **A one-time premium edition on Steam.** Stardew (41M at $14.99), Tiny Glade (616k in a month at €14.79), Webfishing ($4.99). Nintendo's own endpoint for Pocket Camp was a $9.99 then $19.99 one-time app. The browser game stays free. Hypothesis; test with the Steam page's wishlists.
8. **Checkout on the web first.** Pokémon GO's spend appears to move to its web shop; PLATFORM.md already puts store billing at 15 to 30%. Rule: server-authoritative ledger with idempotency; §312k cancel button.
9. **Care without punishment, monetized only by subscription.** Finch: nothing purchasable but Plus, pet never dies; Cozy Grove: a daily ritual. Rule: no streak punishment; fits open decision 8.
10. **Price-change notice and grandfathering.** Epic's Crew terms give 30 days' notice; Palia's charter admits prices may rise. Tinyholm: 60 days' notice and current subscribers keep their price 12 months [EST]. Rule: trust is the toy-brand asset.

Deferred, not in the ten: a creator marketplace (Roblox pays creators $363M a quarter, VRChat pays about 50%, but Rec Room failed on it; needs moderation and DSA capacity first) and event tickets (GO Fest $28 to $33; FOMO risk).

## 5. Practices to reject (c)

1. **Premium currency and silent devaluation.** Leaf Tickets, Diamonds, Minecoins, V-Bucks; Fortnite's Mar 2026 repricing gave up to 20% fewer V-Bucks per dollar [S]. Rule: no premium currency.
2. **Paid randomness.** Hay Day declares loot boxes [V]; Pocket Camp's quarry was "pot luck" [S]; Epic dropped paid blind llamas in 2019 [S]; PEGI rates paid random items 16 by default from June 2026 (fishing-boats.md) [V]. Rule: no loot boxes.
3. **Monetized time.** Pocket Camp fertilizer, second craft slot, Club's shorter crafting [S]; Hay Day diamonds [V]. Rule: Tinyholm+ never sells time skips.
4. **Offer stacking and rotating shops.** Hay Day's $1M day used six or more offers [S]; Fortnite's item shop rotates. Rule: no guilt timers.
5. **Dark-pattern checkout.** FTC: $245M refunds for single-press purchases, locking accounts after disputes, ignored complaints [V]. Rule: ledger and consumer-law rules; one-click cancel.
6. **Repricing a staple for loyal players.** Remote Raid Pass +95% with a cap, threats to developers [S]. Rule: fair by default.
7. **Tying claims of earned rewards to an active subscription.** Crew: premium pass rewards can be claimed only while subscribed (new subscribers since 2024-12-01) [V†]. Tinyholm: whatever you earned stays yours.
8. **Gating places or story by membership.** Club Penguin new areas first, Habbo Club priority entry [S]. Tinyholm: gate cosmetics and capacity only.
9. **Algorithmic monetization.** Ad-value-based difficulty and altered scores (IDEAS.md, Block Blast claims). Rule: none.
10. **A creator economy before unit economics.** Rec Room [S]. Defer; moderation and DSA cost first.
11. **Ads in the game.** Hay Day declares advertising [V]; Habbo took part of 2006 revenue from ads [S]. Tinyholm has none by design.

## 6. Tinyholm+, price test plan and shop catalog (d)

### 6.1 Recommended Tinyholm+ feature list

Included (cosmetic, capacity, convenience):
- **Parties:** host up to 32 (64 after load test); guests need no Plus (Realms precedent).
- **Island:** larger build area up to 96, as decor space only. Guardrail [EST]: crops, traps and fish limits must not scale with area, or the extra size is pay-to-win. This is the one item in the current plan that needs a rule written down.
- **Catalog:** all boat and rod skins plus the shop's Piece and Set tiers while subscribed; one keep-forever pick a month.
- **Capacity:** larger aquarium, trophy wall and storage; more blueprint and Draft slots (1 free, 5 Plus [EST]); longer island snapshot history.
- **Expression:** nameplate frames, postcard and share-card themes, mini-window themes, supporter badge.
- **Gifting:** Plus for 1, 3 or 12 months, no auto-renew.
- **Soft landing [EST]:** after cancelling, subscription skins stay on your island for 30 days, then revert; resubscribing restores them at once.

Never included: catch-rate or yield bonuses, faster growth or crafting, extra fish, functional boats or rods (option A of decision 4), currency, randomness, member-only places or quests, discount timers.

### 6.2 Price test plan

| Variant | Price | Net per payer-month after VAT and Paddle [EST] | Why test |
|---|---|---|---|
| A (plan) | €3.99 / €34.99 | $3.13 monthly, $2.61 annual | inside the $3.99 to $4.99 teen cluster |
| B | €4.99 / €34.99 | $4.04 monthly, $2.61 annual | Roblox Plus anchor; annual discount 42% nudges annual |
| C | €2.99 / €29.99 | $2.22 monthly | only if A converts below 0.5% |

1. **Before launch:** a four-question price survey (too cheap / cheap / expensive / too expensive) with 300 or more people from the X audience. Directional only; the sample is self-selected [EST].
2. **Launch with A.** Raising the price for new cohorts later while current payers keep theirs is possible; discounts are not (no timers).
3. **Do not A/B the price level early.** At 1% baseline conversion, detecting a 20% relative difference needs about 38,800 exposed users per arm; 30% needs about 17,200; 50% needs about 6,200 [EST, 80% power, 5% alpha]. A clean ±20% test therefore needs about 78k newly exposed users in total, which is months of traffic even at 100k MAU. Before that, compare 8-week cohorts on revenue per exposed user, with wide error bars.
4. **Test levers with larger effects first:** default billing period, what the Plus screen previews, where it appears (after a first catch or party, never mid-action).
5. **Rules for every test:** one price per user for that cohort's life, final price shown with VAT, no countdowns, 60 days' notice and 12 months' price protection on any rise. If cohorts are assigned by profile, ask the lawyer about EU personalised-pricing disclosure.
6. **Watch:** refund and chargeback rate, 90-day payer retention, support tickets, share of buyers under 18.

### 6.3 Fixed-price shop catalog

| Tier | Contents | Price (EUR incl. VAT) | Net after VAT and Paddle [EST] | In Plus catalog |
|---|---|---|---|---|
| Piece | 3 or 4 small cosmetics (bobber trio, emote pair, flag set) | €1.99 to €2.99 | 57 to 65% | yes |
| Set | one complete boat or rod set | €4.99 | 70% | yes |
| Theme | island theme: palette, props, sky, music motif | €9.99 | 75% | no (buy to own) |
| Collection | a season's Pieces, Sets and Theme | €19.99 | 77% | no |
| Single under €1.99 | not sold | €0.99 would lose 49% to the fixed fee | | include in a Piece |

Rules: every item always available (seasonal items return on a published calendar); real-money prices only; no randomness; every item giftable to a confirmed friend; preview before buying; parent-approval flow under 18; refund path per §356 BGB; "What Tinyholm never sells" page linked from the shop.

## 7. Revised scenario assumptions (e)

The revised plan (artifact; I did not see it) uses paying share 0.5 / 1 / 2% of MAU and revenue per payer $4.6 / $6.3 / $8.6 a month. $4.6 equals €3.99 at 1.15, so the conservative case looks like the monthly sticker price. $106 fixed cost divided by 1% x $6.3 gives 1,683, which matches the quoted break-even of about 1,700 and would ignore VAT and Paddle. I could not confirm that is how the artifact computed it [EST].

| Parameter | Plan | Revised (conservative / base / optimistic) | Basis |
|---|---|---|---|
| Any paid spend in the month, share of MAU | 0.5 / 1 / 2% | **0.5 / 1 / 2% (unchanged)**, split below | No better data; brackets in §3 [S] |
| Plus subscribers | not split | 0.3 / 0.6 / 1.2% | 60% of payers [EST] |
| Shop-only buyers | not split | 0.2 / 0.4 / 0.8% | 40% of payers [EST] |
| Annual share of Plus | not stated | 30 / 40 / 50% | cross-app data say about 47% of new subscriptions are annual (Adapty, via [RocketShip HQ](https://www.rocketshiphq.com/?p=5390)) [S]; shaded down: cheap monthly, no trial |
| Shop spend per shop buyer-month, gross | n/a | $4.0 / $5.5 / $7.0 | one Piece to one Set a month [EST] |
| Plus subscribers who also buy outside the catalog | n/a | 10 / 20 / 30% | Themes and Collections [EST] |
| Revenue per payer-month, gross | $4.6 / $6.3 / $8.6 | **$4.4 / $5.3 / $6.4** | model in §6 prices [EST] |
| Revenue per payer-month, net of 19% VAT and Paddle | not stated | **$3.1 / $3.8 / $4.6** | €3.99 nets 68%, annual 78%, €4.99 70% [EST] |
| Break-even MAU at $106 fixed cost | about 1,700 base | **about 6,900 / 2,800 / 1,200** | $106 / (share x net per payer) [EST] |

Justification:
- Evidence supports the share as a range, not a point. The 5.8% (Club Penguin) and 9.0% (Duolingo) sit well above the optimistic case, but they are a sub-only world with parental payers and a habit app with a pressuring free tier. The 1.9% and 2.0 to 2.6% conversions are closer to Tinyholm's no-pressure model. Keep 0.5 / 1 / 2%.
- Revenue per payer falls because the model has no currency or randomness: the biggest regular purchase is a €4.99 Set or €9.99 Theme. $15 to $20 per payer-month (Habbo, Roblox) comes from currency shops and heavy spenders. A $8.6 gross average would need every payer to buy Plus and two Sets a month.
- Paddle's fee is the largest controllable drag: 16% of a €3.99 sale (most of it the $0.50 fixed part), 6% of €34.99. Ask Paddle for sub-€10 terms, or price Stripe with a tax tool, before fixing SKUs (open question 2).
- Sensitivity: if the share of Plus subscribers who also buy outside the catalog doubles (20% to 40% in the base case), revenue per payer-month rises about $0.7 gross and base break-even drops from about 2,800 to about 2,500 MAU [EST].
- Roblox's Q2 2026 slowdown (viral-game spend shifting to lower-monetizing games) is a reminder that ARPPU is the least stable input.

## 8. Open questions and what I could not verify (f)

Open questions for Semih:
1. Is the plan's revenue per payer gross or net? If gross, apply §7 before quoting the 1,700 MAU break-even anywhere.
2. Paddle: is its fee charged on the tax-inclusive total, and will it quote sub-€10 terms? Round 1 flagged this and it is still open. The alternative is Stripe plus a tax tool (EEA cards 1.5% + €0.25; you become seller of record).
3. Decide the island-size guardrail (6.1): decor space only, or yield scales with size.
4. Steam one-time edition (mechanic 7): worth a wishlist test before any pricing decision?
5. Regional prices: RevenueCat shows 1.4% conversion in India and SE Asia; do you want purchasing-power pricing at launch?
6. Under-18 buyers: German contracts with minors need parental consent (fishing-boats.md). Choose the parent-approval flow before the first sale.

Not verified or weakly sourced:
- **No paying share or retention** for Palia, Sky, Hay Day, Pokémon GO, Finch, Animal Jam or Toca Life World. Revenue for Palia, Sky, Cozy Grove and Toca alone is unpublished. Finch estimates spread 4x.
- **Search summaries only [V†]:** Roblox Plus launch terms and FY2025 creator earnings, Minecraft Realms and Marketplace Pass prices (cached pages), Fortnite Crew terms, Duolingo's 8-K. Roblox's help center returned 403.
- **Blocked or failed:** GamesBeat (Habbo 2009/10 figures stayed unopened), Roblox shareholder letter PDF (text not extractable; I used the SEC exhibit), Minecraft Marketplace Pass page (timeout).
- **Conflicts:** Spin Master digital growth (+16% vs +21%), Pokémon GO year-ten figure, Stardew "50M", Minecraft "350M", Premium tier prices (forum analysis only).
- **Retention, "Converts" and "Retains" lines** are descriptions from public material and my reading, not measurements.
- **Tinyholm figures** (net %, break-even, power) are my arithmetic, assuming Paddle charges on the tax-inclusive price. Formulas: gross = EUR x 1.15; VAT = gross x 19/119; Paddle = 5% x gross + $0.50; net = gross - VAT - Paddle. €3.99: 4.59 - 0.73 - 0.73 = 3.13. €34.99: 40.24 - 6.42 - 2.51 = 31.30, or 2.61 a month. Break-even MAU = 106 / (payer share x net per payer-month). Test size per arm = 2 x (1.96 + 0.84)^2 x p(1-p) / (p x relative lift)^2.
- Prices and terms move; recheck store prices and the Roblox, Fortnite and Minecraft terms before quoting them externally.

Follow-ups for other docs (not done here; this session touched only this file):
- fishing-boats.md: replace the €0.99 bobber and emote SKUs with €1.99+ Pieces or fold them into the Plus catalog.
- GAME_DESIGN (when written): the island-size guardrail (6.1), the "What Tinyholm never sells" charter, the soft-landing rule after cancelling.
- Business plan artifact: apply §7, then recompute break-even.
- CHANGELOG.md and package.json: a docs entry and version bump are due for this report (CLAUDE.md release rule); left for the main session.
