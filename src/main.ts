import * as THREE from 'three';
import './ui/style.css';
import { AudioEngine } from './audio/audio';
import { IsoCamera } from './game/camera';
import { LOOKS } from './game/character';
import { Input } from './game/input';
import { Villagers } from './game/npcs';
import { Player } from './game/player';
import { raycastVoxels, type VoxelHit } from './game/raycast';
import { ChunkRenderer } from './render/chunks';
import { Effects } from './render/effects';
import { PropRenderer } from './render/props';
import { Sky } from './render/sky';
import { Waterfalls } from './render/waterfall';
import { Hud } from './ui/hud';
import { B, BLOCKS, HOTBAR } from './world/blocks';
import { generateIsland, type Island } from './world/generator';

/** Working title — one constant so the final name is a one-line change. */
const BRAND = 'Tinyholm';
const REACH = 6.5;

class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly cam = new IsoCamera();
  readonly audio = new AudioEngine();
  readonly effects = new Effects();
  readonly hud: Hud;
  readonly input: Input;
  private island!: Island;
  private chunks!: ChunkRenderer;
  private props!: PropRenderer;
  private falls!: Waterfalls;
  private villagers!: Villagers;
  private sky!: Sky;
  private player!: Player;
  private worldGroup = new THREE.Group();
  private highlight: THREE.LineSegments;
  private hover: VoxelHit | null = null;
  private pointer = new THREE.Vector2(-9, -9);
  private raycaster = new THREE.Raycaster();
  private selected = 0;
  private mode: 'build' | 'break' = 'build';
  private clock = new THREE.Timer();
  private time = 0;
  private waterCheck = 0;
  private interacted = false;
  private slowFrames = 0;
  private seed: number;
  private islandSize: number | undefined;

  constructor() {
    const canvas = document.getElementById('game') as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);

    this.scene.add(this.worldGroup, this.effects.group);
    this.highlight = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(1.015, 1.015, 1.015)),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthTest: true }),
    );
    this.highlight.visible = false;
    this.scene.add(this.highlight);

    const params = new URLSearchParams(location.search);
    this.seed = Number(params.get('seed')) || Math.floor(Math.random() * 1e6);
    const size = Number(params.get('size'));
    if (size) this.islandSize = Math.max(24, Math.min(160, Math.round(size)));

    const ui = document.getElementById('ui')!;
    this.hud = new Hud(
      ui,
      {
        onSelect: (i) => this.select(i),
        onToggleSound: () => {
          this.audio.setMuted(!this.audio.muted);
          return !this.audio.muted;
        },
        onToggleMusic: () => {
          this.audio.setMusic(!this.audio.musicOn);
          return this.audio.musicOn;
        },
        onNewWorld: () => this.load(Math.floor(Math.random() * 1e6)),
        onTimeSkip: () => {
          this.sky.time = (this.sky.time + 0.25) % 1;
          this.audio.ui();
        },
        onRotate: (d) => this.rotate(d),
        onMode: () => {
          this.mode = this.mode === 'build' ? 'break' : 'build';
          this.audio.ui();
          this.hud.toast(this.mode === 'build' ? 'Build mode — tap to place' : 'Dig mode — tap to remove');
          return this.mode;
        },
        onShare: () => this.share(),
      },
      BRAND,
      `Island #${this.seed}`,
    );

    this.input = new Input(
      canvas,
      {
        onAction: (x, y, kind) => {
          this.firstInteraction();
          this.setPointer(x, y);
          if (kind === 'tap') this.act(this.mode === 'build' ? 'place' : 'break');
          else this.act(kind === 'primary' ? 'break' : 'place');
        },
        onHover: (x, y) => this.setPointer(x, y),
        onZoom: (f) => this.cam.zoomBy(f),
        onRotate: (d) => this.rotate(d),
        onHotbar: (i) => this.select(i),
        onHotbarScroll: (d) => this.select((this.selected + d + HOTBAR.length) % HOTBAR.length),
      },
      ui.querySelector('[data-joy]')!,
      ui.querySelector('[data-knob]')!,
      ui.querySelector('[data-jump]')!,
    );
    window.addEventListener('keydown', () => this.firstInteraction(), { once: true });
    window.addEventListener('resize', () => this.resize());

    this.select(0);
    this.load(this.seed);
    this.resize();
    requestAnimationFrame(() => document.getElementById('loader')?.classList.add('done'));
    this.renderer.setAnimationLoop(() => this.frame());
  }

  private firstInteraction() {
    this.audio.unlock();
    if (!this.interacted) {
      this.interacted = true;
      window.setTimeout(() => this.hud.hideHint(), 9000);
    }
  }

  private load(seed: number) {
    this.seed = seed;
    try {
      const url = new URL(location.href);
      url.searchParams.set('seed', String(seed));
      history.replaceState(null, '', url);
    } catch {
      /* sandboxed frames may forbid history updates */
    }
    document.querySelector('.brand-text .sub')!.textContent = `Island #${seed}`;

    // Tear down the previous island.
    this.chunks?.dispose();
    this.villagers?.dispose();
    this.worldGroup.clear();
    if (this.sky) {
      this.scene.remove(this.sky.sun, this.sky.sun.target, this.sky.hemi);
      this.sky.sun.dispose();
    }

    const t0 = performance.now();
    this.island = generateIsland(this.islandSize ? { seed, size: this.islandSize } : { seed });
    const { world } = this.island;
    this.chunks = new ChunkRenderer(world);
    this.props = new PropRenderer(world);
    this.falls = new Waterfalls(this.island);
    this.villagers = new Villagers(this.island, document.getElementById('bubbles')!);
    console.info(`[world] seed ${seed} generated + meshed in ${(performance.now() - t0).toFixed(1)}ms`);

    const center = new THREE.Vector3(world.sx / 2, this.island.params.baseLevel, world.sz / 2);
    const prevTime = this.sky?.time;
    this.sky = new Sky(this.scene, center, world.sx * 0.78, document.getElementById('backdrop')!, document.getElementById('stars')!);
    if (prevTime !== undefined) this.sky.time = prevTime;

    this.player = new Player(world, LOOKS[seed % LOOKS.length], {
      onStep: (s) => this.audio.step(s),
      onJump: () => this.audio.jump(),
      onLand: (i) => this.audio.land(i),
      onSplash: () => this.audio.splash(),
    });
    this.player.character.enableXray();
    const s = this.island.spawn;
    this.player.setSpawn(s.x, s.y, s.z);

    this.worldGroup.add(this.chunks.group, this.props.group, this.falls.group, this.villagers.group, this.player.character.root);

    // Intro: start wide, then ease in on the player.
    this.cam.target.set(center.x, center.y, center.z);
    this.cam.snap();
    this.cam.zoom = 48;
    this.cam.zoomTarget = window.innerWidth / window.innerHeight < 0.8 ? 32 : 21;
  }

  private select(i: number) {
    this.selected = i;
    this.hud.select(i);
    if (this.interacted) this.audio.ui();
  }

  private rotate(d: 1 | -1) {
    this.cam.rotate(d);
    this.audio.ui();
  }

  private resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.cam.resize(w, h);
  }

  private setPointer(x: number, y: number) {
    this.pointer.set((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
  }

  private pick(): VoxelHit | null {
    if (Math.abs(this.pointer.x) > 1) return null;
    this.raycaster.setFromCamera(this.pointer, this.cam.camera);
    return raycastVoxels(this.island.world, this.raycaster.ray);
  }

  private inReach(h: VoxelHit) {
    const p = this.player.pos;
    return Math.hypot(h.x + 0.5 - p.x, h.y + 0.5 - (p.y + 0.3), h.z + 0.5 - p.z) <= REACH;
  }

  private act(kind: 'place' | 'break') {
    const hit = this.pick();
    if (!hit) return;
    if (!this.inReach(hit)) {
      this.audio.deny();
      this.hud.toast('Too far — walk closer');
      return;
    }
    const world = this.island.world;
    if (kind === 'break') {
      if (!BLOCKS[hit.id].breakable) return this.audio.deny();
      world.set(hit.x, hit.y, hit.z, B.Air);
      // Water flows into the hole from the sides or above.
      const wet = [
        [1, 0, 0],
        [-1, 0, 0],
        [0, 0, 1],
        [0, 0, -1],
        [0, 1, 0],
      ].some(([dx, dy, dz]) => world.get(hit.x + dx, hit.y + dy, hit.z + dz) === B.Water);
      if (wet) world.set(hit.x, hit.y, hit.z, B.Water);
      const above = world.propAt(hit.x, hit.y + 1, hit.z);
      if (above) {
        world.removeProp(above.id);
        this.props.rebuild();
        this.effects.burst(hit.x, hit.y + 1, hit.z, [0x6cc457, 0x8a5f3c, 0xf09a33], 10);
      }
      const d = BLOCKS[hit.id];
      this.effects.burst(hit.x, hit.y, hit.z, [d.top, d.side, d.side]);
      this.audio.break(hit.id);
    } else {
      const x = hit.x + hit.nx;
      const y = hit.y + hit.ny;
      const z = hit.z + hit.nz;
      const cur = world.get(x, y, z);
      const blocked =
        !world.inBounds(x, y, z) ||
        y >= world.sy - 1 ||
        (cur !== B.Air && cur !== B.Water) ||
        this.player.occupies(x, y, z) ||
        world.propAt(x, y, z);
      if (blocked) {
        this.audio.deny();
        return;
      }
      const id = HOTBAR[this.selected];
      world.set(x, y, z, id);
      this.effects.pop(x, y, z, BLOCKS[id].top);
      this.audio.place();
    }
  }

  private share() {
    this.audio.ui();
    this.renderer.render(this.scene, this.cam.camera);
    // Composite the CSS backdrop + canvas into one image.
    const src = this.renderer.domElement;
    const out = document.createElement('canvas');
    out.width = src.width;
    out.height = src.height;
    const ctx = out.getContext('2d')!;
    const bd = getComputedStyle(document.getElementById('backdrop')!);
    const g = ctx.createLinearGradient(0, 0, 0, out.height);
    g.addColorStop(0, bd.getPropertyValue('--bg-top').trim() || '#18202f');
    g.addColorStop(1, bd.getPropertyValue('--bg-bottom').trim() || '#283246');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(src, 0, 0);
    const pad = 28 * (out.width / window.innerWidth);
    ctx.font = `600 ${Math.round(pad * 0.75)}px -apple-system, Inter, sans-serif`;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText(`${BRAND} · Island #${this.seed}`, pad, out.height - pad);
    out.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `${BRAND.toLowerCase()}-${this.seed}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text: `My little island on ${BRAND} 🏝️` });
          return;
        } catch {
          /* cancelled — fall back to download */
        }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      URL.revokeObjectURL(a.href);
      this.hud.toast('Screenshot saved');
    }, 'image/png');
  }

  private frame() {
    this.clock.update();
    this.tick(Math.min(this.clock.getDelta(), 0.05));
  }

  /** Capture mode (dev only): fixed-step rendering for the clip factory in scripts/clips. */
  private capture: { orbit: number; center: boolean } | null = null;

  startCapture(opts: { orbit?: number; center?: boolean; zoom?: number; time?: number; dayLength?: number } = {}) {
    this.renderer.setAnimationLoop(null);
    document.body.classList.add('capture');
    this.capture = { orbit: opts.orbit ?? 0, center: opts.center ?? true };
    if (opts.zoom) this.cam.zoom = this.cam.zoomTarget = opts.zoom;
    if (opts.time !== undefined) this.sky.time = opts.time;
    if (opts.dayLength) this.sky.dayLength = opts.dayLength;
    this.resize();
  }

  captureStep(dt: number, frames = 1) {
    for (let i = 0; i < frames; i++) this.tick(dt);
  }

  newIsland(seed: number) {
    this.load(seed);
    if (this.capture) this.cam.zoom = this.cam.zoomTarget;
  }

  private tick(dt: number) {
    this.time += dt;

    // Movement relative to the camera.
    const intent = this.input.move();
    const { fwd, right } = this.cam.basis();
    const move = new THREE.Vector2(right.x * intent.x + fwd.x * intent.y, right.y * intent.x + fwd.y * intent.y);
    if (intent.lengthSq() > 0) this.firstInteraction();
    this.player.update(dt, move, this.input.consumeJump(), this.time);

    if (this.capture?.center) {
      const w = this.island.world;
      this.cam.target.set(w.sx / 2, this.island.params.baseLevel + 1, w.sz / 2);
    } else this.cam.target.set(this.player.pos.x, this.player.pos.y, this.player.pos.z);
    if (this.capture) this.cam.yawTarget += this.capture.orbit * dt;
    this.cam.update(dt);
    this.sky.update(dt);
    this.audio.day = 1 - this.sky.night;
    this.props.setNight(this.sky.night);
    this.hud.setTime(this.sky.label());
    this.chunks.update(this.time);
    this.falls.update(this.time, 1 - this.sky.night * 0.7);
    this.effects.update(dt);
    this.villagers.update(dt, this.time, this.cam.camera, window.innerWidth, window.innerHeight);

    // Hover outline (desktop) — dims when out of reach.
    if (!this.input.touchMode) {
      this.hover = this.pick();
      this.highlight.visible = !!this.hover;
      if (this.hover) {
        this.highlight.position.set(this.hover.x + 0.5, this.hover.y + 0.5, this.hover.z + 0.5);
        (this.highlight.material as THREE.LineBasicMaterial).opacity = this.inReach(this.hover) ? 0.9 : 0.25;
      }
    } else this.highlight.visible = false;

    this.waterCheck -= dt;
    if (this.waterCheck <= 0) {
      this.waterCheck = 0.4;
      this.audio.setWater(this.waterNearby());
    }

    this.renderer.render(this.scene, this.cam.camera);

    // Adaptive resolution: drop pixel ratio if we can't hold ~45fps.
    if (this.capture) return;
    if (dt > 0.022) this.slowFrames++;
    else this.slowFrames = Math.max(0, this.slowFrames - 1);
    if (this.slowFrames > 90 && this.renderer.getPixelRatio() > 1) {
      this.renderer.setPixelRatio(Math.max(1, this.renderer.getPixelRatio() - 0.5));
      this.resize();
      this.slowFrames = 0;
    }
  }

  private waterNearby(): number {
    const w = this.island.world;
    const px = Math.floor(this.player.pos.x);
    const py = Math.floor(this.player.pos.y);
    const pz = Math.floor(this.player.pos.z);
    let best = 99;
    for (let dz = -6; dz <= 6; dz++)
      for (let dx = -6; dx <= 6; dx++)
        for (let dy = -3; dy <= 1; dy++) {
          if (w.get(px + dx, py + dy, pz + dz) === B.Water) best = Math.min(best, Math.hypot(dx, dz));
        }
    for (const f of this.island.waterfalls) best = Math.min(best, Math.hypot(f.x - px, f.z - pz) * 0.6);
    return Math.max(0, 1 - best / 7);
  }
}

const game = new Game();
if (import.meta.env.DEV) Object.assign(window, { game });
