import { B } from '../world/blocks';

// Everything is synthesised with WebAudio: zero asset downloads, no licensing,
// and every sound can be tuned to the same soft, toy-like palette.

const PENTA = [0, 2, 4, 7, 9]; // major pentatonic
const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private music!: GainNode;
  private amb!: GainNode;
  private reverb!: ConvolverNode;
  private waterGain!: GainNode;
  private noise!: AudioBuffer;
  private nextNote = 0;
  private beatIndex = 0;
  private chord = 0;
  private timer = 0;
  private birdsAt = 0;
  muted = false;
  musicOn = true;
  day = 1;

  /** Must be called from a user gesture (browser autoplay policy). */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    this.master.connect(comp).connect(ctx.destination);

    this.reverb = ctx.createConvolver();
    this.reverb.buffer = this.impulse(2.2);
    const wet = ctx.createGain();
    wet.gain.value = 0.28;
    this.reverb.connect(wet).connect(this.master);

    this.sfx = ctx.createGain();
    this.sfx.gain.value = 0.7;
    this.sfx.connect(this.master);
    this.sfx.connect(this.reverb);
    this.music = ctx.createGain();
    this.music.gain.value = this.musicOn ? 0.32 : 0;
    this.music.connect(this.master);
    this.music.connect(this.reverb);
    this.amb = ctx.createGain();
    this.amb.gain.value = 0.5;
    this.amb.connect(this.master);

    this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    // River ambience: looped noise through a gentle band.
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 200;
    this.waterGain = ctx.createGain();
    this.waterGain.gain.value = 0;
    src.connect(lp).connect(hp).connect(this.waterGain).connect(this.amb);
    src.start();

    this.nextNote = ctx.currentTime + 0.3;
    this.timer = window.setInterval(() => this.schedule(), 90);
  }

  private impulse(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const ch = buf.getChannelData(c);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    return buf;
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.9, this.ctx.currentTime, 0.05);
  }

  setMusic(on: boolean) {
    this.musicOn = on;
    if (this.ctx) this.music.gain.setTargetAtTime(on ? 0.32 : 0, this.ctx.currentTime, 0.3);
  }

  /** 0..1 based on distance to nearest water. */
  setWater(level: number) {
    if (this.ctx) this.waterGain.gain.setTargetAtTime(level * 0.16, this.ctx.currentTime, 0.4);
  }

  // ---- SFX ------------------------------------------------------------------

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, glideTo?: number, when = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.sfx);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private burst(dur: number, freq: number, q: number, gain: number, type: BiquadFilterType = 'bandpass', when = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + when;
    const s = ctx.createBufferSource();
    s.buffer = this.noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.sfx);
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur + 0.02);
  }

  place() {
    const p = 1 + (Math.random() - 0.5) * 0.12;
    this.tone(520 * p, 0.09, 'sine', 0.35, 820 * p);
    this.tone(1040 * p, 0.05, 'triangle', 0.08);
    this.burst(0.04, 2400, 1.2, 0.08);
  }

  break(id: number) {
    const soft = id === B.Grass || id === B.Dirt || id === B.Leaves || id === B.Autumn || id === B.Sand || id === B.Path;
    const wood = id === B.Plank || id === B.Log;
    const freq = soft ? 700 : wood ? 1100 : 1800;
    this.burst(soft ? 0.16 : 0.12, freq, soft ? 0.8 : 2.5, 0.5);
    this.tone(soft ? 140 : wood ? 220 : 300, 0.1, 'sine', 0.25, soft ? 80 : 150);
  }

  step(surface: number) {
    const wood = surface === B.Plank;
    const stone = surface === B.Stone || surface === B.Cobble;
    const freq = wood ? 900 : stone ? 1600 : 500 + Math.random() * 120;
    this.burst(0.05, freq, wood ? 3 : 1, wood ? 0.12 : 0.07);
  }

  jump() {
    this.tone(380, 0.12, 'sine', 0.12, 640);
  }

  land(impact: number) {
    this.burst(0.08, 400, 0.8, Math.min(0.35, impact * 0.025));
  }

  splash() {
    this.burst(0.35, 1200, 0.6, 0.3);
    this.burst(0.2, 3000, 1.5, 0.08, 'bandpass', 0.05);
  }

  ui() {
    this.tone(1200, 0.035, 'sine', 0.08);
  }

  deny() {
    this.tone(220, 0.09, 'triangle', 0.14, 180);
  }

  // ---- Music + nature -------------------------------------------------------

  private schedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    const beat = 60 / 76 / 2; // eighth notes at 76 bpm
    const chords = [0, -3, 5, 7]; // I – vi – IV – V (semitone roots from C)
    while (this.nextNote < ctx.currentTime + 0.35) {
      const t = this.nextNote;
      const bar = Math.floor(this.beatIndex / 8);
      if (this.beatIndex % 16 === 0) {
        this.chord = chords[Math.floor(bar / 2) % chords.length];
        this.pad(t, 48 + this.chord, beat * 16);
      }
      // Sparse kalimba melody, denser on downbeats.
      const p = this.beatIndex % 4 === 0 ? 0.55 : 0.22;
      if (Math.random() < p) {
        const deg = PENTA[Math.floor(Math.random() * PENTA.length)];
        const oct = Math.random() < 0.3 ? 84 : 72;
        this.kalimba(t, oct + deg + (this.chord % 12 === 7 ? 2 : 0) - 12 * (Math.random() < 0.15 ? 1 : 0));
      }
      this.nextNote += beat;
      this.beatIndex++;
    }
    if (ctx.currentTime > this.birdsAt) {
      this.birdsAt = ctx.currentTime + 3 + Math.random() * 7;
      if (this.day > 0.5) this.bird();
      else this.cricket();
    }
  }

  private pad(t: number, root: number, dur: number) {
    const ctx = this.ctx!;
    for (const n of [root, root + 4 + (root % 12 === 9 ? -1 : 0), root + 7, root + 12]) {
      for (const det of [-6, 6]) {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.value = midi(n);
        o.detune.value = det;
        const f = ctx.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 900;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.018, t + 1.6);
        g.gain.setValueAtTime(0.018, t + dur - 1.2);
        g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.6);
        o.connect(f).connect(g).connect(this.music);
        o.start(t);
        o.stop(t + dur + 0.7);
      }
    }
  }

  private kalimba(t: number, note: number) {
    const ctx = this.ctx!;
    const f = midi(note);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.09, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
    const o2 = ctx.createOscillator();
    o2.type = 'sine';
    o2.frequency.value = f * 5.4;
    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.025, t);
    g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    o.connect(g).connect(this.music);
    o2.connect(g2).connect(this.music);
    o.start(t);
    o2.start(t);
    o.stop(t + 1.2);
    o2.stop(t + 0.15);
  }

  private bird() {
    const ctx = this.ctx!;
    const base = 2600 + Math.random() * 1400;
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const t = ctx.currentTime + i * 0.13;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.setValueAtTime(base, t);
      o.frequency.exponentialRampToValueAtTime(base * (1.3 + Math.random() * 0.3), t + 0.07);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.025, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      o.connect(g).connect(this.amb);
      o.start(t);
      o.stop(t + 0.1);
    }
  }

  private cricket() {
    const ctx = this.ctx!;
    for (let i = 0; i < 6; i++) {
      const t = ctx.currentTime + i * 0.045;
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = 4600;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.012, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
      o.connect(g).connect(this.amb);
      o.start(t);
      o.stop(t + 0.04);
    }
  }

  dispose() {
    window.clearInterval(this.timer);
    void this.ctx?.close();
  }
}
