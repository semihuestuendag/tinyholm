# Research: audio (2026-10-16)

Tags: [V] primary source, [S] secondary, [I] inference.

SUMMARY
Nintendo's "juice" comes from a few habits you can copy legally, because the ideas aren't protected. Sounds are timed to the music, repeated actions climb a scale, short original jingles mark rewards, and every sound is varied a little each time it plays. The best primary source for timing is Iwata Asks on Super Mario Galaxy. I could NOT verify the popular claim that Animal Crossing: New Horizons tunes its UI sounds to the key of the hourly music, so treat it as folklore. What is protected: Nintendo's recordings, its melodies (even if you re-synthesize them) and the coin chime, which Nintendo filed as a sound trademark in Japan. Generic "cute, pentatonic, bright" sound is free to use. Tinyholm already has a good base: src/audio/audio.ts runs a C major pentatonic, 76 bpm, I-vi-IV-V kalimba loop. But its sound effects use raw frequencies (place 520 Hz with ±6% random pitch, ui 1200 Hz, jump 380 Hz), so they are out of key with that music. Fixing that is the biggest, cheapest win. For assets, CC0 Kenney packs, the free Sonniss GDC 2026 bundle and ChipTone/ZzFX cover nearly everything for €0.

KEY FINDINGS
- Mario Galaxy reused a Wind Waker / DK Jungle Beat technique that plays sound effects in time with the music. The orchestra recorded at fixed metronome tempos to make this work [V] (Iwata Asks, Galaxy Vol. 3).
- In Wind Waker and Skyward Sword, each hit on the same enemy steps one note up a chromatic scale [S] (Zelda Universe 2010).
- Mario stomp chains double the points (100, 200, 400...) up to a 1-Up [S] (StrategyWiki). That each stomp also rises in pitch comes from memory, not a source [I].
- ACNH: 24 hourly tracks with weather variants, and rain drops the percussion layer [S] (gamemusic.net, AC World). Key-matched sound effects: unverified [I].
- Zelda's "Important Item Acquired" fanfare is by Koji Kondo, and the "secret" chime is a separate short cue [S] (MarioWiki, Zelda Dungeon).
- Footsteps: use 4-8 variations per surface with no immediate repeats and about ±5% pitch. Three surface sets (hard, soft, wood/metal) give most of the effect [S] (bugnet, CRI).
- Legal, US: 17 USC 114(b) says a recording made independently does not infringe a sound recording, even if it imitates it [V statute, via S].
- Legal, EU: in Pelham (C-476/17), a 2-second sample infringed unless it was unrecognisable [V CJEU, via S].
- Legal, Germany: since 7 June 2021, §23(1) UrhG explicitly protects melodies in adaptations. Re-synthesizing the coin, secret or item-get notes is still copying [V buzer.de].
- Nintendo filed the Super Mario Bros. coin chime as a sound mark in Japan (Feb 2016) [S] (WorldIPReview, Corsearch).
- Sonniss GDC 2026: 7.47 GB, 347 WAVs, royalty-free, commercial use, no attribution. No AI/ML training and no reselling as sound effects [V] (gdc.sonniss.com).
- Pixabay: free for commercial use with no attribution. No standalone redistribution, and some tracks are registered with YouTube Content ID [V terms + S].
- Freesound uses three licenses: CC0, CC BY and CC BY-NC. Treat the old Sampling+ license as non-commercial [S].
- Generators: ChipTone output is CC0 [V] (sfbgames.itch.io). jfxr output belongs to you [V] (GitHub). ZzFX is MIT and under 1 KB [V]. jsfxr's license is unconfirmed (one secondary source says Unlicense) [S].
- Composer rates: the GameSoundCon 2025 survey gives a median of $407 and an average of $618 per finished minute for indie games [S]. Typical quotes run $100-1000 per minute [S].
- AI music: the US Copyright Office does not protect purely AI-generated output [S]. Suno/Udio lawsuits are partly settled (WMG-Suno Nov 2025, UMG-Udio Oct 2025), and Sony is still suing both [S].
- Adaptive audio: fade music layers in and out with attack/release, start all layers at the same AudioContext time, and sweep a low-pass filter over about 1 s [S] (CRI, abratabia).

RESOURCES (name | kind | price | license | fit | tag)
- Kenney UI Audio (50), Interface Sounds (100), Music Jingles (85) | SFX/jingles | free | CC0 | high | [S]
- Sonniss GDC 2026 | foley and nature sounds | free | Sonniss royalty-free | high, for ambience | [V]
- Freesound with the CC0 filter | SFX | free | CC0 | medium | [S]
- Pixabay | SFX/music | free | Pixabay License | medium | [V]
- OpenGameArt | mixed | free | license per file | medium | [S]
- ChipTone / jfxr / ZzFX | synthesis tools | free | CC0 / yours / MIT | high | [V]
- Shapeforms free sampler (180 sounds) / Future UI | UI | free / $30 (itch), $34.99 (Fab) | commercial use | medium | [S]
- Quute UI (500+ sounds) | cute UI | $29 | royalty-free | high | [S]
- Rogue Waves Kawaii UI (714 sounds) | cute UI | €60 list, €15 on sale | royalty-free | high | [S]
- A Sound Effect shop UI library | UI | $45 | royalty-free | low | [S]
- Soundsnap | library | $199-249/yr (sources conflict) | subscription | low | [S]
- Soundly Pro | library | about $14.99/mo | check the license | low | [S]
- Epidemic Sound Pro | music | $16.99/mo billed yearly | games probably not covered | avoid | [S]
- Lufus Cozy Casual packs | music | $15.99-18.99 | unlimited royalty-free | fallback | [S]

RECOMMENDATIONS (most important first)
1. Run every sound through one "conductor". Add a keyNote(degree, octave) function that reads the current chord in schedule(). Replace the raw Hz values in place(), ui(), jump() and deny() with chord tones. Swap the ±6% random pitch for a random pick among chord tones; only unpitched noise bursts get random detune [I].
2. Pitch ladder: placing or collecting several things within about 1 s climbs the pentatonic scale (C D E G A C'...), up to 8 steps. Then play a little 3-note arpeggio as a reward. Reset after a pause [I].
3. Write 4-6 original jingles of 3-6 notes (item get, quest done, new day, island unlocked) built from Tinyholm's own kalimba motif. Start them on the next eighth note (0.395 s at 76 bpm) and lower the music 6 dB for about 1.5 s. Never quantize UI clicks or footsteps; they must play immediately [I].
4. Cover every interaction:
   - hover: very quiet
   - click
   - panel open/close: rising/falling interval
   - slider: ticks pitched by value
   - toggle: up/down interval
   - error: soft falling 2-note figure
   - place/break per material
   - footsteps: 3 surfaces plus water, 4-6 variations each
   - pickup, splash, jump/land
   - NPC chatter: original pentatonic babble (don't call it "Animalese")
   [I]
5. For recorded sounds, use Kenney or Sonniss only. Retune them into key with playbackRate = 2^(semitones/12) and route them through the existing reverb. Keep a CREDITS/LICENSES file listing URL, license and download date [I].
6. Diorama view: drive a zoom value z (0-1) with hysteresis. Switch the generative music to a "diorama" mode at the next bar line: pad plus sparse music-box notes, melody density down from 0.55/0.22 to about 0.1, possibly half tempo. Low-pass the SFX and footstep bus to about 1.5 kHz at -9 dB, raise reverb wet from 0.28 to about 0.45, and fade in a wind/ocean bed. Use 1.5-3 s time constants [I].
7. Music budget: keep the generative system. If you commission, 10-15 minutes of looping stems is about $1.5k-6k. Get stems, a buy-out, and a sparse "diorama" arrangement of the main theme [S/I].

CAUTIONS
- Never use ripped Nintendo audio, for example from The Sounds Resource, and never re-create recognizable Nintendo melodies, even by synthesis [V/S].
- Avoid CC BY-NC and Sampling+ files. CC BY-SA from OpenGameArt is share-alike [S].
- Sonniss and Pixabay ban standalone redistribution and AI training [V].
- Epidemic Sound's creator tiers probably don't cover games [S].
- AI music isn't copyrightable and can sound too close to existing songs. Some free itch.io packs are tagged "AI generated" [S].
- If a composer is a GEMA member, a buy-out may be complicated; check before signing [I].
- Prices are volatile; check each one before buying. This is not legal advice.
