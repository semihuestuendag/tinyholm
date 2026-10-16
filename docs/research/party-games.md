# Tinyholm: Party Games, Social Deduction and Chat Research

Date: 2026-10-16. Author: game design research pass for Tinyholm minigames and social chat.

## Evidence tags

- [V] Verified: stated directly in a search result I retrieved this session (source list at the end).
- [S] Secondary or estimate: third-party tracker, fan wiki, blog, vendor, or press figure. Treat as rough.
- [I] Inference or background knowledge: my own design judgment or prior knowledge, NOT confirmed by search this session. Verify before relying on it.

Search caveats: WebSearch is US-only and returned thin results for several topics. Not found: Vampir Köylü download numbers, Knight Online chat commands, Club Penguin per-game popularity, per-mode Hypixel player counts, a clear "Animal Party" identification. Those gaps are flagged inline, never filled with invented numbers.

---

## 0. Executive summary

1. The party-game formula that keeps winning: very short rounds, rules readable in 5 seconds, a clear funny failure state, a visible scoreboard, and some "meta" glue (board, show, tournament) that makes 5 rounds feel like one evening. Evidence: Fall Guys (5-round "shows" [V]), Mario Party Jamboree (6.17M shipped in ~11 weeks [V]), Pummel Party (about 2.1M Steam copies, 89% positive [S]), Jackbox (phones as controllers, audience up to 10,000 [V]).
2. Losers must keep playing: Fall Guys rounds were deliberately built to be as good to spectate as to play [V]. Among Us lets ghosts finish tasks and watch the lies unfold [V][S]. Mario Party uses catch-up bonuses (loved by casuals, hated by skilled players) [S]. Tinyholm should use short rounds plus "ghost jobs" (eliminated players still affect the game) instead of rubber-band randomness.
3. Social deduction is the strongest social product on the founder's list. Murder Mystery 2 is a social-deduction Roblox game with a reported ~350K to ~546K concurrents [S] and 10B+ visits [S]. Among Us peaked around 500M MAU in Nov 2020 per SuperData [S]. Wolvesville claims 8M+ (iOS) to 10M+ (Android) players [S]. Preset-phrase chat is a proven pattern for minors: Among Us "Quick Chat" is the default for under-13s [V], Club Penguin's menu chat was a core safety design [V].
4. Chat with minors is a legal and reputational risk, not a nicety. Habbo had to disable all chat sitewide in 2012 after a Channel 4 investigation, lost investors and retailers [V]. Sanalika was court-blocked in Turkey in Jan 2011 for child-safety reasons and reopened with phone-verified accounts, parental info and a better filter [V]. COPPA amendments were fully enforceable from 2026-04-22 [V]. Roblox now gates chat by facial age estimation and age bands [V].
5. Recommendation: build first Crumble Isle (spleef), Sandcastle Showdown (build and vote) and Hamlet Nights (lite social deduction). Chat: preset phrases and emotes by default for everyone, filtered free text only for opted-in 13+ in friends/party scope, and a "Town Crier" global shout built from templates (free text only for verified 13+ with a strict queue).

---

## 1. Game-by-game analysis

Format per entry: core loop, social fun, players and round length, keeping losers engaged, monetization, popularity evidence, lesson for Tinyholm.

### 1.1 Pummel Party

- Core loop: Mario Party-style board race to a center goal, with weapons and items (punching glove, rocket launcher, remote controlled eggplant) used to sabotage rivals, plus minigames between turns. [V] (store copy and reviews)
- Players: 4 local, 4 to 8 online (listings disagree on exact limit). [S]
- Why social: items create rage and revenge cycles, hostility is the design. Reviewers call the items "variety (and rage)". [V]
- Weak points: weak bots, balance issues, about 20 minigames, some "too simple in the long run", poor with strangers because matchmaking relies on committed groups. [V]/[S]
- Monetization: premium, $14.99 list, regularly discounted to about $7.5 to $9. [S]
- Popularity: Raijin estimates ~2.1M Steam copies and ~$19.1M gross (medium confidence), all-time peak ~16,384 concurrents, Steam 89% positive of ~57K reviews. [S]
- Lesson: sabotage items plus a board make friend groups produce stories. Needs friends, not strangers: matches Tinyholm's friend-visit model well. Avoid thin minigame variety by shipping many small modular games.

### 1.2 Feather Party

- Core loop: Board Game mode (move, collect feathers, buy eggs and properties, most eggs wins) plus Party mode with 22 minigames (team football, track racing). Up to 8 players. Developer threeW, publisher Teneke Kafalar Spotlight (a Turkish studio/publisher connection, relevant to the Turkish audience). [V]
- Reception: mixed. Critics cite copying Pummel Party and Fall Guys, frequent server disconnections, missing pause and voice chat. [V]/[S]
- Lesson: copying the shape is not enough. Reliability and netcode polish matter more than minigame count. Server authority and graceful reconnect are first-class requirements for Tinyholm. [I]

### 1.3 Animal Party / Party Animals (ambiguous name)

I could not identify a single "Animal Party" product. Two candidates: "Animal Party" (Steam, 4 players, 35 minigames, 4 board modes, $4.99, SteamSpy estimate 0 to 20K owners [S]) and "Party Animals" (Recreate Games physics brawler). Please confirm which one the founder meant.

- Party Animals: launched 2023-09-20 on PC, PlayStation, Xbox, Switch; peaked 104,174 Steam concurrents at launch; 2020 demo peaked about 113K to 136K concurrents (sources disagree). Raijin estimates 2.6M Steam copies and ~$30.8M gross (estimate, dated July 2026). Steam reviews started "Mostly Negative" because of skin monetization and no offline mode. Described by an analyst as streamer friendly, physics-based, social and competitive. [V]/[S]
- Lesson: wobbly physics create comedy but monetization backlash (skins priced badly, lack of offline mode) can sink reviews. Keep cosmetics generous and non-pay-to-win. [V]

### 1.4 Vampir Köylü / Werewolf / Mafia / Among Us

- Origin: the tabletop game "Mafia" credited to Dimitry Davidoff in 1987 (via Ekşi Sözlük user entry, unverified) spread under names like Werewolf and Vampir Köylü. [S]
- Core loop (classic): alternating night (secret role actions: wolves kill, seer inspects, doctor saves) and day (open discussion then vote to eliminate). [V]
- Digital forms found: moderator-assist apps, pass-and-play (Wolvesville Classic: 30+ roles), self-hosted LAN server apps (24 roles, admin can tweak timers and kick), Discord hosting. [V]
- Turkish product: App Store "Köylü Vampir : Sesli" is free with IAP, voice chat based, 14 roles. WePlay (voice chat social app) includes Vampir Köylü. Vampir Köylü has appeared on Turkish TV (Big5 Türkiye episode). No download counts found. [V]
- Wolvesville: 8M+ iOS / 10M+ Android player claims, Steam peak only ~308 (so the audience is mobile). Reviewer says "botted" and "a little rude". [S]
- Town of Salem: text-based social deduction, "well-earned reputation for toxicity"; developer said community struggled with spammers, trolls, multi-accounters, gamethrowers; new accounts were restricted to friends chat until upgraded; /ignore exists but banned players recreate accounts in 2 minutes. [V]/[S]
- Among Us: tasks plus a hidden impostor, emergency meetings and votes. About 500M MAU in Nov 2020 per SuperData (mobile majority, PC ~3% of users but most revenue), 438K Steam concurrents in Sept 2020. Revenue estimates vary ($24.5M by Oct 2020 to ~$50M for 2020). [S]
- Among Us chat for minors: In March 2021 Innersloth added Child Accounts and Quick Chat (select from pre-populated comments and questions) as the default for under 13, built with SuperAwesome for COPPA and GDPR compliance; free chat for 13+; age gate is bypassable and the "censor chat" filter only replaced words with stars. [V]
- Dead players: dying left little to do, so many left. Fix: ghosts can finish tasks that count toward the crew win, can watch discussion and follow the impostor. [V]/[S]
- Mario Party Jamboree even ships a social-deduction mode: "Bowser Kaboom Squad", 8-player online co-op with an impostor Bowser. [V] This shows the mainstream party-game audience already accepts a lite deduction mode.
- Why it's fun socially: lying, accusation, alibis and "defend yourself" speeches; the laughter peak is the meeting vote and the reveal. Betrayal is the engine. [I]
- Lesson: Tasks and bodies give deduction evidence that is not text. This is the key to making deduction work with preset phrases (see section 3).

### 1.5 Fall Guys

- Core loop: obstacle races and survival rounds, 60 players per show. Show = 5 rounds, qualification caps (roughly two-thirds qualify in races), team rounds eliminate the worst team, final round decides the crown. [V]
- Design intent: Mediatonic said 100 players was too crowded and settled on 60. Each round was built to be as good to spectate as to play so eliminated players stay engaged; no commentator so viewers add their own. [V]
- Popularity: went free-to-play 2022-06-21; 20M players in first 48 hours; 50M two weeks after. Steam 24h peak 59,554 shortly after. Server problems hit relaunch. [V]
- Lesson: the "show" wrapper (5 rounds, cumulative elimination) is the template for a Tinyholm tournament. Fall Guys also shows the danger of a server-heavy launch: queue and match failures kill momentum.

### 1.6 Mario Party (Superstars, Jamboree)

- Core loop: board movement, minigames, coins buy stars, bonus stars at the end. Jamboree adds Koopathlon (20 players online, one per system), Bowser Kaboom Squad (8 player online co-op impostor), Jamboree TV (Switch 2). [V]
- Sales: Jamboree shipped 6.17M units in ~11 weeks (to Dec 31 2024; 5.6M sell-through), the fastest-selling in franchise history. Superstars 5.45M in 9 weeks (VGC). Jamboree in Japan 1.1M physical (Famitsu). [V]
- Catch-up: end-of-game bonus stars and spinning wheels let novices win, which keeps weaker players in the game but infuriates skilled ones ("You can outplay your group all game, only for a 12-turn Coin Star to decide the winner"). Mario Party 6 let players turn off bonus stars. [S]
- Lesson: comeback mechanics are essential for mixed-skill groups (Tinyholm's teens plus adults), but hidden randomness feels unfair. Prefer transparent catch-up: last place picks the next game or modifier, silly "awards" with visible criteria, doubled final round. [I]

### 1.7 Gartic Phone

- Core loop: write a phrase, next player draws it, next writes what they see, repeat; everyone's chain is revealed at the end. Modes: Normal, Knock-Off, Animation, Crowd and more. Rooms 2 to 30 by one source. Invite by link, free, browser. By Onrizon (Gartic.io since 2017); Gartic Phone launched late 2020. [V]
- Popularity: Semrush shows garticphone.com at ~9.1M to 10M visits per month in Apr-Jun 2025, top audience US, then Brazil, Italy. Streamer-friendly (about 707K Twitch followers, undated). [S]
- Why funny: nobody is judged on skill, the failure of translation is the joke; the reveal sequence is the laughter peak and is highly clippable. [I]
- Lesson: "reveal at the end" structure is comedic gold and fully turn-based (cheap on the server). Zero twitch skill.

### 1.8 Jackbox

- Core loop: shared screen plus phones as controllers, join with a room code at jackbox.tv, 3 to 8 core players, Audience up to 10,000 who vote. Quiplash: two answers face off, audience or players vote, like a reality competition. [V]
- Sales (early, estimate): Party Pack 1 up to 471K units and ~$7.9M (SteamPulse). [S]
- Lesson: audience role means no one is left out; in Tinyholm, extra visitors beyond the player cap (and eliminated players) can be an "audience" that votes, cheers and sends confetti. Free-text answers are Jackbox's comedy engine but are exactly what minors' safety rules complicate: Tinyholm should use "card" answers (pick from a hand) instead. [I]

### 1.9 Stumble Guys

- Fall Guys-style on mobile (up to 32 players per match). Scopely acquired from Kitka Games in Sept 2022 (price undisclosed). AppMagic-based: 265M to 273M lifetime downloads and $60M to $81M+ lifetime revenue by early 2023; peak monthly revenue $12.6M in Aug 2022; claims of 20M DAU at acquisition and ~700M downloads (2024, Scopely-linked, unverified). [S]
- Lesson: a mobile-first Fall Guys clone made more money than the original early on. Mobile controls, short matches and cosmetics monetization work. [S]

### 1.10 Club Penguin minigames

- Examples: Card-Jitsu (2008, elemental rock-paper-scissors card game with a real-life trading card tie-in), Jet Pack Adventure, Puffle Launch, Puffle Roundup, Thin Ice. Membership subscription unlocked clothes, puffles, igloo options. Servers shut down 2017-03-30. [V]
- Safe chat: "Ultimate Safe Chat" menu-only mode, standard safe chat with filtered free text, moderators; later predictive word-complete. [V]
- Popularity evidence per minigame: not found. [gap]
- Lesson: minigames lived in rooms (arcade tables, dojo), not in a lobby. Tinyholm's "minigame spots on the island" (a pavilion, a ring, a stage) is faithful to this model and gives players a reason to wander. [I]

### 1.11 Roblox top social experiences

- Murder Mystery 2 (Nikilis): social deduction with murderer, sheriff, innocents. Reported ~350K concurrents and 10B+ visits (2025 ranking); ~545.9K concurrents on 2026-07-29 per one tracker (snapshots vary widely, another showed ~174K). [S]
- Natural Disaster Survival: survive random disasters on a map; hit 1B visits by Feb 2020; visits range 4.1B to 6.8B by current trackers; ~11.6K concurrents now. [S]
- Doors: co-op horror, open numbered doors; 5B+ visits (2025 list) or 7.5B+ (mid-2026 guide); concurrent estimates conflict (~7K to 12K recently vs ~400K in a 2025 list). Credit goes to sound design and atmosphere; won Best Horror at the Roblox Innovation Awards 2024. [S]
- Dress to Impress: theme, ~360 seconds to build a look (reports 3 to 5.5 minutes), runway, others rate 1 to 5 stars, top 3 on the podium; 9.7B visits; peak 1.5M concurrents (single peak; >250K average in Sept 2024; Charli XCX collab 651K+). Voting is gameable (one-star-everyone strategy) and favors trends over theme, which fuels rivalry. Added Style Showdown (10-player elimination tournament). [S]
- Lesson: creative expression plus peer voting (DTI) is a mega-hit loop and fits Tinyholm's voxel building. Rule design must stop vote manipulation (see Sandcastle Showdown). Also: Roblox is the main competitor for teen attention and now enforces age-checked chat. [V]

### 1.12 Habbo and Sanalika room games

- Habbo: room-based games like Battle Ball, SnowStorm (snowball fight, piloted late 2006, wide 2007, returned with Unity), Wobble Squabble, Lido diving; later replaced with Freeze and Battle Banzai in the 2011 Flash client. [V] Fans repeatedly asked for SnowStorm's return, showing minigame nostalgia has long legs. [V]
- Habbo moderation: June 2012 Channel 4 investigation found explicit chat within minutes; Sulake muted all chat sitewide; investor Balderton exited; Tesco and WH Smith pulled gift cards; reopened a week later with "The Great Unmute"; claimed 225+ moderators watching ~70M lines per day. [V]
- Sanalika: Turkish virtual world from 2008 by Oyun Stüdyosu; ~9.55M registered users by Nov 2010, 114 islands, 753K home owners; venues like cafés, bowling, disco; okey and backgammon played in venues, darts and arcades in cafés. [V] (Note: "islands" overlap with Tinyholm's concept.) Blocked by court order in January 2011 over child-safety concerns, then reopened after changes: phone-verified membership, parent notifications and family protection, improved filter. [V]
- Lesson: Turkey is a market where regulators have acted fast on chat safety with minors (Sanalika 2011). [V] Build safety in from day one. [I]

### 1.13 Bloxd.io (voxel browser competitor)

- Fan wiki lists average concurrency by mode: Bedwars Squads ~900, One Block ~700, Creative ~550, Peaceful ~500, Bedwars Duos ~350, Skywars ~300 (unofficial, internally inconsistent). 18+ modes including Murder Mystery, Hide and Seek, Plots, Survival, parkour. [S]
- Lesson: a browser voxel game sustains many modes with a few hundred concurrents each; parkour and PvP lead. Evidence that voxel plus browser plus modes is viable and that Tinyholm's differentiator must be cute, friend-first, island-owner hosting. [I]

### 1.14 Hypixel and Minecraft server minigames

- Hypixel: largest Minecraft Java server; Bed Wars and SkyWars are the most popular minigames; ranking lists Murder Mystery third, Duels fourth, SkyWars fifth; 100K+ concurrent at peak (Sportskeeda, [S]). Murder Mystery games last about 5 to 10 minutes. [S]
- Build Battle: three phases (theme vote, build ~5 minutes per one review, build vote). [S]
- TNT Run: when you fall through the final layer you become a spectator and watch the remaining runners. Hide and Seek: found hiders become spectators and the camera auto-focuses on the seeker. (generic plugin descriptions, not Hypixel-verified). [S]
- Spleef: no result, but the mode is "dig blocks under rivals until they fall" [I].
- Lesson: Tinyholm's dig/place verb set is the Spleef, TNT Run, Build Battle and Bed Wars toolkit; these are proven voxel minigames with decade-long staying power. [I]

---

## 2. Patterns for "hanging out together"

Table of patterns. "Evidence" shows where it comes from.

| Pattern | What it is | Evidence | Tinyholm application |
|---|---|---|---|
| Show wrapper | 5 rounds, cumulative score or elimination, final crown | Fall Guys shows [V]; Mario Party boards [S] | "Party Night" = 5 rounds, about 12 to 15 min total |
| Board meta layer | Shared board gives context, items, rivalry between minigames | Pummel Party, Mario Party, Feather Party [V] | Island Trail (section 5) |
| Voting for next game | Players vote from 3 random cards | Hypixel Build Battle votes themes [S]; common in party apps [I] | 3 cards, 10 s vote, host tiebreak |
| Quick rematch | One-tap "again" without leaving the room | Gartic Phone link-based rooms [V]; general [I] | Rematch button for all, auto-stay in party |
| Audience | Non-players still participate | Jackbox audience up to 10,000 [V]; Fall Guys spectating [V] | Eliminated and overflow players join an audience with cheer, vote and chaos-vote powers |
| Host controls | Kick, lock, difficulty, team shuffle, timers | LAN Werewolf app lets admin tweak timers, kick players, toggle rules [V] | Host panel: pick game set, lock party, ready check, mute, kick, rules toggles |
| Emotes | Fast non-verbal reactions | Club Penguin, Among Us quick chat [V] | 12 emote wheel, reaction burst on score screen |
| Short sessions | Rounds 1 to 5 minutes | Hypixel MM 5 to 10 min [S]; DTI 3 to 5.5 min [S] | Hard cap 5 min, target 90 s to 3 min |
| Accessible skill gap | Casuals can win | Mario Party catch-up [S] | Transparent comeback: last place picks modifier, doubled final |
| In-person friendly | Same room, shared screen, pass the phone | Jackbox shared screen [V]; Wolvesville Classic pass-and-play [V] | "Couch mode" later: one host phone or screen shows scoreboard, others join by code [I] |
| Spectator camera | Auto-follow the action | Hide and Seek auto-spectate [S] | Spectate ghost with follow-cam, cycle players |
| Social proof artifacts | Winner trophies remain on host island | [I] | Statue or banner after tournament, visitors see it |

### Design rules derived (marked [I] unless otherwise tagged)

1. Max wait 30 seconds between rounds. Show standings in 6 seconds, vote in 10, countdown 3.
2. Two-tier onboarding: every minigame has a 5-second looping tutorial card on the island sign before it starts; first-play practice is optional.
3. Eliminated players are never idle for more than 20 seconds: always a ghost job, audience vote, or next round teaser.
4. Server authoritative state at 20 Hz with delta compression; chat rate limit 1 msg/s per player; emotes counted in the same budget.
5. Team and size balancing by the server, so 3v3 or 4v4 form without host work.
6. Reconnect within 30 s restores state (Feather Party's disconnect complaints show the cost of failing this) [V].

---

## 3. Social deduction in a browser with minors

### 3.1 What the apps do

- Night and day phases with timers; roles are secret; the group votes to eliminate; chat is the primary tool (text in Town of Salem, voice in Köylü Vampir Sesli) [V].
- Toxicity profile: Town of Salem has a reputation for toxicity, trolls, game-throwers, multi-accounters; devs restricted new accounts to friends chat. Complaints that /ignore does not fully work and ban evasion takes under two minutes. [V]/[S]
- The research gap: none of the Werewolf apps I found documents its moderation. Do not assume it exists. [V]

### 3.2 What breaks with minors

- Elimination of a person by vote is emotionally loaded (hanging/execution flavor flagged by parent reviewers). Reframe as "sent to the barn" or "falls asleep" with cute visuals. [S]/[I]
- Free text during accusation is where harassment happens ("you are the wolf because you are ..."). Remove identity-related text entirely.

### 3.3 What works with preset phrases (design)

Core insight: social deduction needs three inputs, none of which require free text: claims, accusations, evidence. [I]

1. Evidence from the world: Among Us style tasks, bodies, vents, locations and a visible trail (footprints, dug holes). Players say "I saw it" by pointing, not typing.
2. Preset claim and accusation phrases with slots: "I was at [place]", "I saw [player] near [place]", "I think [player] is the wolf", "I trust [player]", "Skip vote". Locations are auto-filled with named island landmarks, so claims are verifiable.
3. Structured meetings: 45 s meeting, each player gets 2 phrase "tokens" and unlimited emotes; the vote is a ballot with a visible count. This also limits spam and keeps the server message budget low.
4. Alibi log: server records who stood where; a "Journal" button gives each player a limited private recap (last 30 seconds, only places, no names unless seen). Gives skilled players a reason to cheer rather than type.
5. No private text. DM and whisper off in deduction rounds (prevents grooming and collusion).
6. Dead players: ghosts get a "ghost job" (finish chores that count for the village, ring bells to give hints) and can send the audience emotes. No chat with the living (Among Us restricts ghost/live chat similarly) [V][I].
7. Optional free text (13+ opt-in, friends-only parties) uses a filter plus per-meeting limit and is OFF in public matches.
8. Anti-toxicity: reports go with the last 60 seconds of server-logged phrase events; repeat offenders lose meeting tokens (graduated session mutes, per GGWP's approach of short session mutes escalating for repeat offenders) [S].
9. Anti-troll: game-throwing detection (a villager who never does chores and always votes first), the "leaver" penalty, and friends-first private lobbies.

### 3.4 Role set for the first release (Hamlet Nights Lite)

- Village: Villagers (do chores), Seer (inspects one player per night; returns "friendly" or "grumpy", never the exact role), Guardian (shield one).
- Wolves (1 per 6 to 8 players): "nap" one player per night (cute: the victim falls asleep and becomes a ghost).
- Optional "Jester" later (win if voted out, Among Us/Werewolf common role) [I].
- Timings: night 25 s, day 60 s, 3 to 4 rounds, total 5 to 8 minutes.
- Win: all wolves out, or wolves equal villagers. [I]

---

## 4. Chat systems in social MMOs and what to take

### 4.1 Evidence collected

- RuneScape: separate tabs for public, friends chat, private messages, clan chat, guest clan chat; public chat is world-local; public chat throttled in busy areas (Varrock, Lumbridge, Edgeville) with "autochat" for advertising; ChatWatch auto-moderation applies to all channels, widely complained about for false mutes ("Website Advertising - Minor", "Item Scamming") and slow appeals; Jagex said it has no plans to change it. [V]
- Albion Online (secondary, 2020 anecdotes): global, group and guild chat, whisper with /w and /r, custom tabs. Players complain about toxicity in global/English chat and thin moderation; invisible moderator mutes confuse players (a new player muted for six hours could not ask for help). [S]
- Allods and Aion: world-wide and zone-wide shout cost a megaphone item per use (Allods) or reach the current region (Aion). [V]
- WoW: trade channel limited to cities and faction hubs. [V]
- Knight Online: nothing found by search. From background knowledge it has general, private (whisper), party, clan (and knights) and a "shout" style channel plus server notices (matches the founder's list). [I] Verify against the official help.
- Habbo and Sanalika: bubble-based room chat is the iconic look. No chat-feature detail found beyond the safety incidents. [V]
- Roblox: age estimation and age bands (Under 9, 9-12, 13-15, 16-17, 18-20, 21+); chat in experiences off by default for under 9 unless parent consents; a 12-year-old can chat with users up to 15; Trusted Connections for age-checked 13+ via QR or contact import; Persona does the estimation; images deleted after processing. [V]
- Roblox suspended chat in Saudi Arabia and UAE at government request (headline in Turkish press) [S], showing that regulators can force chat off by region.
- Amended COPPA rule: effective 2025-06-23, most operators compliance by 2026-04-22; expanded personal information definition includes audio recordings and voiceprints (so voice chat is a risk). [V]
- General global chat lessons: a single player can broadcast to thousands and bury on-topic questions; studios push players toward ignore or turning chat off; instant bans cost more moderators than studios can afford; free-to-play makes new accounts cheap; GGWP says 1% to 10% of chat can be toxic and ~5% of players are consistently disruptive; they recommend graduated sanctions. [S]
- Design alternatives to text (pings, emotes) reduce the pressure to chat (Utrecht thesis, effect unproven). [S]
- No source found on whether charging for megaphones reduces abuse. [gap] My view: price filters casual spam but not targeted abuse, and creates a pay-to-harass channel; do not rely on price as moderation. [I]

### 4.2 What to take and what to avoid

Take:
- Channel tabs separated by purpose (Knight Online and RuneScape pattern) but only the scopes below.
- Speech bubbles over heads (Habbo, Sanalika): social and readable at isometric scale.
- Rate limits at the server, not just the client.
- Client-side hide and mute (RuneScape filter) plus server-side reports with context.
- System "Notice" channel for announcements (server-only, never user-writable).

Avoid with minors:
- Open global free text for under 13 (Habbo 2012, Sanalika 2011 are cautionary [V]).
- Private free-text DMs between strangers.
- Voice chat in-product (COPPA audio recordings, grooming risk) [V][I].
- Invisible mutes (Albion complaint [S]); always tell the player.
- Outsourced bans with no appeal (RuneScape ChatWatch backlash [V]); keep a human review path.
- Star-replacement filters like Among Us's early censor that leave meaning intact [V]; block the whole message instead.
- Trade or advertise channels that attract scams.
- Paid megaphone as moderation. Price is not safety.

Turkey note [I, verify]: Turkish authorities have a record of blocking platforms (Sanalika 2011 [V]; I recall Roblox being blocked in Turkey in 2024 and Discord later, not confirmed by this search). Plan for Turkish-language filter lists, a parental info flow, and a data-residency and age verification review with local counsel.

---

## 5. PROPOSALS

### 5.1 Twelve minigame concepts (ranked)

Ranking criteria (weights roughly): fit with dig/place/interact verbs and voxel islands (30%), laughter and social value (25%), low server complexity (20%), proven demand (15%), spectator and comeback quality (10%).

Server notes assume 20 Hz authoritative simulation on a Durable Object, voxel grid changes sent as deltas.

**BUILD FIRST: 1, 2, 3.**

| # | Name | Pitch | Players | Round | Core mechanic | Why funny together | Server | Borrows from |
|---|---|---|---|---|---|---|---|---|
| 1 (BUILD) | Crumble Isle | Dig the floor out from under your friends. | 2 to 32 (best 6 to 16) | 60 to 120 s | A platform of voxel tiles; walking on a tile starts a short crumble timer; action button digs one tile you stand next to (cooldown 1 s); last one standing wins; sudden-death shrinking ring after 90 s | Betrayal in 1 s: you dig the tile your best friend is on. Falls are cartoon splashes into the water. Ghosts drift above and drop confetti. | Low (tile state array, fall check) | Spleef, TNT Run (Hypixel) [S], Fall Guys Hex-A-Gone style [I] |
| 2 (BUILD) | Sandcastle Showdown | Theme card, 90 seconds to build, everyone votes. | 3 to 16 (plots) | 3 to 4 min (10 s vote, 90 s build, 30 s tour/vote) | Each player gets a 8x8 plot and a limited palette; place blocks; then a guided "tour" camera visits each build; vote 1 to 3 stars; no voting for self; the server drops the highest and lowest vote per build to reduce abuse | Absurd builds ("a haunted toaster"). The tour reveal is the laughter peak. Safe for presets because theme text is from a curated list. | Low to medium (plot ownership, block placement, vote tally) | Build Battle (Hypixel) [S], Dress to Impress voting [S], Gartic reveal [V] |
| 3 (BUILD) | Hamlet Nights (lite) | Who is the wolf among the villagers? Do chores, call meetings, vote. | 6 to 16 | 5 to 8 min | Section 3.4; chores by interact; meeting with preset phrases; vote; sleep-cute eliminations; ghosts keep chores | Alibis, lies, and the vote reveal; Turkish audience already loves it (Vampir Köylü). | Medium (roles, phases, hidden info, anti-cheat on role data) | Vampir Köylü/Werewolf, Among Us [V], MM2 [S], Mario Party Bowser Kaboom Squad [V] |
| 4 | Fuse Pass | Hot-potato fuse: pass the lit bomb before it pops. | 4 to 16 | 90 to 150 s | One or more "fuse" holders; action passes it to a nearby player (short pass cooldown to prevent ping-pong); holder explodes at timer end and becomes a ghost; each round the fuse shortens; island props block paths | Panic and chasing; ghosts can throw "cheer" emotes. | Low | Hot potato (classic) [I], Hypixel TNT Tag [S] |
| 5 | Dig Derby | Treasure hunt under the sand: hot/cold hints. | 2 to 16 | 90 to 120 s | Dig one block deep; the server pings "warm/hot" particle hints; golden bones/chests give points; decoys are "stink bombs" that stun you; a leaderboard stays visible | Racing to the same spot; stealing a find. | Low | Pummel Party "Sandy Search" [V], Minecraft digging [I] |
| 6 | Rising Tide | The sea rises, build stairs to survive. | 2 to 16 | 90 to 150 s | Water level rises each 10 s; players place blocks from a limited supply and pick crates; dropping into water = ghost; crates are scattered randomly | Cooperative bridging and betrayal (breaking someone's stairs). | Medium (water level, block budget) | Natural Disaster Survival [S], Floor is Lava [I] |
| 7 | Bush Buddies | Hide-and-seek with a disguise: be a voxel prop. | 4 to 16 | 2 to 3 min | Hiders morph into a prop from a palette, freeze with the action button; seekers have a "poke" with cooldown (wrong poke costs time); found hiders become spectators and auto-follow the seeker | Standing very still next to a real tree; "I was the barrel!" | Medium (morph, hit detection, spectator cam) | Prop Hunt-style [I], Hide and Seek (Minecraft) [S] |
| 8 | Pixel Telephone | Build a thing, the next player guesses it from cards. | 4 to 12 | 4 to 6 min | Chain: player A gets a prompt card; builds it in 45 s on a small plot; B sees the build (no prompt) and picks from 8 preset guess cards (1 real, 7 decoys drawn from the same deck); B then builds the card they picked; chain reveals at the end | Misreads of the builds are the joke; fully safe (no free text). Reveal gallery is clip-friendly. | Low to medium (turn-based, no real-time sim) | Gartic Phone [V], Jackbox card pick [I] |
| 9 | Sheep Dash | Two teams herd sheep into their pen. | 4 to 16 (2 teams) | 2 min | Sheep AI flocks away from players; action = whistle (cone); team with most sheep wins; place a fence block to redirect | Chaotic herding, accidental steals. | Medium (flocking AI, many entities) | Puffle Roundup (Club Penguin) [V] |
| 10 | Cart Crew | Everybody pushes one minecart to the finish. | 2 to 8 co-op | 3 min | Rails are broken in gaps; players carry and place rail blocks and clear obstacles; the cart auto-rolls and waits for no one; team time ranks on a leaderboard | Shouted coordination ("rail! rail!"), cooperative comedy. Good with presets. | Medium | Pico Park-style co-op [I], Doors co-op [S] |
| 11 | Parkour Pop | Voxel obstacle course with a qualifier cut. | 4 to 32 | 90 s | Race through jumps; first N through qualify; others spectate or retry for last spots; ghost marks | The classic fall-and-laugh. | Low | Fall Guys qualifiers [V], Bloxd parkour [S] |
| 12 | Egg Fort | Defend your egg, sneak to crack theirs. | 4 to 16 (4 teams) | 4 to 6 min | Each team has an egg on a pedestal; place walls; dig tunnels; carry bombs; egg breaks = out | Sneaking behind walls; grief-y but fun. | High (combat, many team states, fairness) | Bed Wars (Hypixel/Bloxd) [S] |

Why this order: spleef is the cheapest game that proves the whole pipeline (lobby, countdown, spectate, results, rematch). Build and vote is the on-brand showcase with zero twitch skill. Hamlet Nights is the founder's explicit reference and the biggest long-term retention lever, but it is more work and needs the chat safety design from section 5.3, so it ships third but in lite form. Egg Fort is last because of server cost, griefing and fairness complexity, but Bed Wars is demonstrably popular (Hypixel, Bloxd) [S], so it is a later paid-tier or season showpiece.

Cross-cutting notes:
- Every game outputs the same result struct (placements, awards, highlights) so the meta layer is game-agnostic. [I]
- Every game defines its "ghost job" up front.
- Seasonal skins for props, tile themes and sandcastle palettes become the cosmetic monetization surface without affecting fairness (lesson from Party Animals backlash [V]).

### 5.2 Party meta layer: "Island Trail" (proposal)

Goal: connect minigames into a 12 to 20 minute evening, inspired by Pummel Party and Mario Party, with much less downtime (their board turns are slow; the Mario Party catch-up is controversial [S]).

Structure:
1. Party modes (host picks): Quick Play (one game, rematch), Party Night (5 games, trophy), Island Trail (board plus games, 6 to 8 rounds).
2. The trail: a looping path drawn as glowing tiles around the real island perimeter (visual only; the overlay layer keeps the island safe). Each player has a token. Rounds are simultaneous, not sequential: all players "roll" at once (one button), tokens move together in a 5 s animation. Tile types: Coin, Item, Swap places, Chaos (mini event), Minigame Pick.
3. Between rounds, one minigame (voted from 3 cards or picked by tile).
4. Currency: Acorns. Minigame placements pay Acorns plus "silly awards" with transparent rules (Most Digs, Last Faller, Best Builder, Best Liar).
5. Shop between rounds (20 s): spend Acorns on one-use items: Banana Peel (slows the next player), Swap Hat (swap Acorns with the player behind), Shield, Golden Ticket (choose next game). Items are cute-sabotage (Pummel Party's best-loved idea [V]) but bounded, no destroying another player's island.
6. Comeback (transparent, not hidden randomness):
   - Last place gets "Underdog Pick" (choose the next game or a modifier).
   - Item shop prices are cheaper for lower places (visible).
   - Final round is "Golden Round" with 2x Acorns.
   - Optional host toggle "Skill only" (no Underdog) for competitive groups, copying Mario Party 6's option to disable bonus stars [S].
7. Spectators and overflow: audience gets "cheer" energy that can nudge one prop (confetti cannons, rain), or vote a mid-round hazard in minigames. Voting power is capped and visible.
8. End: podium scene on the host's island; winner statue or banner remains for visitors until the next party (social proof, drives the host's pride). [I]
9. Reconnect: a disconnected token is controlled by a simple bot (Pummel Party bots were criticized as weak [V], so keep bot logic trivial: move forward, roll, no items).
10. Tournament mode: bracket for 16 to 32 players across 3 stages (heats, semifinals, final), Fall Guys style cuts [V].
11. Monetization (paid capacity 32 players, per the brief): paid hosts get bigger parties, extra board skins, trophy cosmetics; guests pay nothing. Gate nothing competitive. [I]

Minimum viable version: Party Night (5 games, simple points, awards, podium, rematch). Add the trail in a second milestone.

### 5.3 Chat system proposal (teen-safe)

Principles: default to the safest mode; every upgrade is opt-in and age-gated; text never reaches strangers without filter and rate limit; every system message is distinguishable from player messages; always tell players when they are muted; keep a human appeal path.

Age tiers (self-declared age at sign-up plus parent consent flow where required by law; consider a third-party age estimate later as Roblox did [V]; flag COPPA and regional laws for counsel [V]):

- Tier A (under 13 or unknown): presets plus emotes only, everywhere. No free text. No DMs. No global shout except template-built.
- Tier B (13 to 17, opted in): filtered free text in party chat and island bubble chat, friends-only DMs. Global shout template-only plus limited free text (see below).
- Tier C (18+): same as B with fewer limits but still filtered; adults cannot DM minors (as Roblox limits cross-age chat [V]).

Channels (tabbed UI, mobile: a single small bubble button, chips for channel; desktop: tabs like Knight Online):

| Channel | Scope | Who can write | Notes |
|---|---|---|---|
| Bubble (Island) | Players on the same island, appears above the head | Presets for all; filtered text for Tier B+ | Habbo/Sanalika-style bubbles; 1 msg per 2 s; long text truncated at 60 chars |
| Party | Current party only | Presets + emotes for all; filtered text for B+ | 1 msg/s; mute-all button; host can disable text |
| Friends (DM) | Mutual friends only | Presets for A; filtered text for B+ | No stranger DMs; no image or link; report with last 20 messages attached |
| Game channel | In a minigame | Presets only, game-specific (e.g., Hamlet phrases) | Structured turns in meetings (section 3.3) |
| Notice | Global, read-only | System only | Server announcements, events, maintenance (Knight Online notice style [I]) |
| Town Crier (shout) | Per language region, ticker | Template shout for all; free text B+ | See below |

Town Crier shout design:
- Format: a ticker banner above the screen, not a scrolling chat window, so it cannot be flooded visually. Shows 1 message at a time, 5 s display, FIFO queue max 20 messages per region.
- Regions and languages: per-language shards (TR, EN, DE, ES, PT, etc.) so a Turkish player's shout is seen by Turkish players, which also lets moderators and filters be language-specific. [I]
- Template shouts (all ages): "Looking for a party to play [game]!", "Come visit [my island name]!", "Congrats [player]!", "Anyone for [game]?" Slots filled from curated lists and island names that pass a name filter. Zero free text, zero PII.
- Free-text shout (Tier B+ only): pre-moderation by filter plus a 2 to 5 s delay, 60 char limit, no links, no digits (blocks phone numbers and handle sharing), no repeated message in 10 min, filtered words block the entire message rather than starring it (Among Us censor weakness [V]).
- Limits: 1 shout per 60 s per player; account must be 24 h old with a minimum play time; per-day cap of 5; shout "tokens": 1 free token per day (cap 3), extra tokens can be bought. Price is a spam speed bump only, not a moderation tool (no evidence it works [gap]).
- Muting: players can mute the Town Crier entirely (default ON for Tier A is "template-only", default for B is on) and mute individual senders; the sender is notified if muted by moderation ("Your shout was blocked: reason"), avoiding Albion's invisible-mute confusion [S].
- Reporting: one tap, includes message plus sender plus context; reports auto-hide that message for the reporter immediately. 3 independent reports within 2 minutes auto-hide the shout for everyone pending review.
- Sanctions: graduated per GGWP-like model [S]: warn, 10 min mute, 24 h, 7 days, permanent for severe; human appeal path.
- Anti-abuse: shadow limits for new accounts (same as Town of Salem's friends-only new-account rule [V]); device and IP rate limits; ban-evasion signals (new account on banned device cannot shout for 72 h).
- Server budget: with 500 to 1000 msgs/s per room (brief), reserve about 10% for chat; shouts go through a separate Durable Object (or Queue) so a shout flood cannot starve game rooms. [I]

Bubbles and presets:
- Preset library of about 80 phrases in 6 categories (greetings, game talk, reactions, deduction, help, goodbyes), localized (TR, EN first). Each phrase has a numeric ID so localization and filtering are trivial and tamper-proof (clients send only the ID plus slots). [I]
- Slots: player names, island landmarks, game names, colors and numbers 1 to 8.
- Emote wheel: 8 emotes per page, unlockable cosmetics (confetti, hearts); emotes are animations on the avatar plus a floating icon.
- Quick phrase wheel for mobile: swipe from the chat button to 6 recent phrases.

Moderation stack (minimal viable):
1. Phrase IDs for Tier A: zero moderation burden.
2. Filter for free text: server-side normalization (leetspeak, spacing, Turkish diacritics and dotless i), whole-message block, per-language lists. Turkish needs special handling (e.g., "ı/i" casing). [I]
3. Report queue with context and a small human review team or vendor.
4. Name moderation for island names, player names and build themes (names are a common leak).
5. Logs retained for a short and documented period; privacy review for COPPA and GDPR. [V]
6. Parent dashboard: chat tier, report history, and an off switch. [I]

What to avoid explicitly (summary):
- No free text for under 13, no stranger DMs, no voice, no images, no links, no global open scrolling chat, no pay-to-bypass filter, no invisible mutes, no star-replacement filter.

---

## 6. Open questions and next steps

1. Clarify "Animal Party": Party Animals (physics brawler) or Animal Party (Steam board and minigame game)? Both are covered above, differences matter for minigame feel.
2. Pull Vampir Köylü real stats from Google Play and App Store (no results here) and look at its chat and moderation features hands-on.
3. Knight Online chat: verify channel list (general, private, party, clan, shout, notice) against the official help.
4. Validate Turkish regulatory posture (BTK/Law 5651, parental consent practices) with local counsel before opening any free text, even for 13+.
5. Prototype order: Crumble Isle (end to end lobby, results, rematch) then Sandcastle Showdown (voting and plots) then Hamlet Nights Lite with the preset phrase set; run one playtest on mobile at 8 and 16 players at 20 Hz to measure msgs/s.
6. Playtest metrics to define now: time-to-first-round, wait between rounds, percentage of players spectating more than 30 s, rematch rate, shout reports per 1000 shouts.

---

## Sources (from search results)

- Pummel Party: https://raijin.gg/app/880940/Pummel_Party ; https://steambase.io/apps/pummel-party ; https://opencritic.com/game/11082/pummel-party ; https://rawg.io/games/pummel-party/reviews
- Feather Party: https://store.steampowered.com/app/2300230 ; https://vaporlens.app/app/2300230/feather_party ; https://www.gaming.net/it/reviews/feather-party-review-pc/
- Animal Party / Party Animals: https://steamspy.com/app/1116590 ; https://en.wikipedia.org/wiki/Party_Animals_(video_game) ; https://raijin.gg/app/1260320/Party_Animals ; https://gameworldobserver.com/2020/10/16/party-animals
- Vampir Köylü / Werewolf: https://apps.apple.com/app/id1510428967 ; https://www.tamindir.com/indir/weplay-apk/ ; https://eksisozluk.com/entry/171963607 ; https://f-droid.org/en/packages/io.github.davidchilin.werewolves_game ; https://apps.apple.com/app/id1322989325 ; https://steambase.io/apps/2502760 ; https://spark.mwm.ai/en/apps/wolvesville/1394503496 ; https://steamcommunity.com/app/334230/discussions/0/133257636776813432
- Among Us: https://techraptor.Net/gaming/news/500-million-people-played-among-us-last-month ; https://www.businessofapps.com/?p=63178 ; https://www.thegamer.com/among-us-sex-lobbies-child-exploitation/ ; https://www.sportskeeda.com/esports/among-us-developer-s-discuss-changes-ghosts-can ; https://among-us.fandom.com/wiki/Guide:Ghost_strategies
- Fall Guys: https://80.lv/articles/fall-guys-hits-20-million-players/ ; https://80.lv/articles/fall-guys-now-has-50-million-players/ ; https://www.gamepur.com/features/fall-guys-developers-q-and-a ; https://gamingnexus.com/News/44868/Go-a-bit-Behind-the-Schemes-with-Mediatonic-and-Fall-Guys ; https://wccftech.com/fall-guys-interview-with-joe-walsh-bloodless-battle-royale-incoming/amp/
- Mario Party: https://videogameschronicle.com/news/super-mario-party-jamboree-marked-the-series-biggest-launch-with-6m-shipped ; https://nintendolife.com/news/2025/02/super-mario-party-jamboree-is-the-fastest-selling-entry-in-franchise-history ; https://nintendo.com/games/detail/super-mario-party-jamboree-switch ; https://expertbeacon.com/why-is-mario-party-so-infuriating/ ; https://gamesradar.com/mario-party-8-review/2
- Gartic Phone: https://knowyourmeme.com/editorials/guides/what-is-gartic-phone-and-why-do-streamers-love-it-the-multiplayer-drawing-game-explained ; https://mechanicsofmagic.com/2024/04/07/mda-garticphone/ ; https://tr.semrush.com/website/garticphone.com/overview
- Jackbox: https://blog.playstation.com/2015/06/30/quiplash-new-party-game-expands-audience-participation-to-10000/ ; https://store.steampowered.com/app/397460 ; https://steampulse.org/game/331670
- Stumble Guys: https://mobilegamer.biz/stumble-guys-leaps-over-80m-lifetime-revenue-270m-downloads/ ; https://mobilegamer.biz/fall-guys-clone-stumble-guys-has-now-earned-over-60m-from-265m-downloads/ ; https://www.blog.udonis.co/mobile-marketing/mobile-games/stumble-guys ; https://nyxgameawards.com/winner-info.php?id=3306
- Club Penguin: https://moviemom.com/keeping-children-safe-online-club-penguin/ ; https://getsafeonline.org/personal/blog-item/kids-on-social-media-have-you-heard-of-disneys-clubpenguin ; https://club-penguin-music.fandom.com/wiki/Puffle_Roundup
- Roblox experiences: https://blog.usro.net/?p=7811 ; https://studiokrew.com/blog/top-roblox-games-july-2026/ ; https://rowatcher.com/games/66654135 ; https://rowatcher.com/news/dress-to-impress-how-a-teen-developer-s-fashion-game-hit-9-7-billion-visits ; https://rowatcher.com/games/65241/natural-disaster-survival ; https://rowatcher.com/games/2440500124/doors ; https://www.playnews.gg/en/guides/roblox-the-10-best-horror-games-in-2026 ; https://esports.gg/news/gaming/how-to-rank-up-in-dress-to-impress-dti/
- Habbo: https://en.wikipedia.org/wiki/Habbo ; https://www.channel4.com/news/what-is-happening-in-habbo-hotel ; https://techcrunch.com/2012/06/15/post-paedo-user-scandal-habbo-hotel-is-opening-for-business-again ; https://gamedeveloper.com/business/-i-habbo-i-chat-disabled-as-another-investor-pulls-out ; https://beta.gamespress.com/Habbo-Fan-Favorite-SnowStorm-Mini-Game-Returns-Today
- Sanalika: https://webrazzi.com/2010/12/10/infografik-sanalika/ ; https://webrazzi.com/2011/01/20/sanalikaya-erisim-engellendi ; https://webrazzi.com/2011/03/08/sanalika/ ; https://webrazzi.com/2010/10/28/sanalika-oyunculari-mekan-isletmeye-basladi/
- Bloxd.io: https://bloxd-io.fandom.com/wiki/Gamemodes
- Hypixel/Minecraft: https://sportskeeda.com/minecraft/5-popular-minecraft-games-hypixel-server ; https://ggservers.com/blog/5-build-battle-minecraft-servers-to-show-off-your-skills/ ; https://hangar.papermc.io/Despical/TNTRun ; https://modrinth.com/mod/hasreim
- Chat and safety: https://about.roblox.com/newsroom/2025/11/roblox-requires-age-checks-limits-minor-and-adult-chat ; https://www.pocketgamer.biz/roblox-rolls-out-mandatory-facial-age-checks-for-in-game-chat-worldwide ; https://runescape.wiki/w/ChatWatch ; https://oldschool.runescape.wiki/w/Update:Chat_update_and_%27Operate%27 ; https://allods.fandom.com/wiki/Slash_commands ; https://aionidgs.fandom.com/wiki/Chat ; https://warcraft.wiki.gg/wiki/Chat ; https://massivelyop.com/?p=461232 ; https://massivelyop.com/?p=158229 ; https://ggwp.com/?p=11992 ; https://www.ggwp.com/?p=12098 ; https://utrecht-theses9-prod.atmire.com/items/b2fd4f50-51d0-41f4-a176-2f5f213df45c ; https://steamcommunity.com/app/761890/discussions/0/2566438792560025634 ; https://www.exitlag.com/blog/es/como-susurrar-en-albion-online/
- COPPA: https://toyassociation.org/PressRoom2/News/2026-News/updated-coppa-rule-requirements-take-effect-april-22.aspx ; https://www.loeb.com/fr/insights/publications/2025/05/childrens-online-privacy-in-2025-the-amended-coppa-rule ; https://www.mondaq.com/unitedstates/data-protection/1661226/amendments-to-the-coppa-rule-now-in-effect
