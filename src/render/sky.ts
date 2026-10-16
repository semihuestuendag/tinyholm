import * as THREE from 'three';

interface Key {
  t: number;
  bgTop: number;
  bgBottom: number;
  sun: number;
  sunI: number;
  sky: number;
  ground: number;
  hemiI: number;
  night: number;
}

// t: 0 = midnight, 0.25 = sunrise, 0.5 = noon, 0.75 = sunset.
const KEYS: Key[] = [
  { t: 0.0, bgTop: 0x070b18, bgBottom: 0x141b35, sun: 0x9fb4ff, sunI: 0.35, sky: 0x5266a8, ground: 0x2a2433, hemiI: 0.75, night: 1 },
  { t: 0.2, bgTop: 0x0d1226, bgBottom: 0x1d2244, sun: 0x9fb4ff, sunI: 0.35, sky: 0x5266a8, ground: 0x2a2433, hemiI: 0.75, night: 1 },
  { t: 0.27, bgTop: 0x2b2d55, bgBottom: 0xd9897a, sun: 0xffb27a, sunI: 1.5, sky: 0xc9b7e0, ground: 0x6b4f45, hemiI: 1.0, night: 0.35 },
  { t: 0.36, bgTop: 0x18202f, bgBottom: 0x283246, sun: 0xfff1dc, sunI: 2.3, sky: 0xe4f1ff, ground: 0x8a6f5a, hemiI: 1.25, night: 0 },
  { t: 0.64, bgTop: 0x18202f, bgBottom: 0x283246, sun: 0xfff1dc, sunI: 2.3, sky: 0xe4f1ff, ground: 0x8a6f5a, hemiI: 1.25, night: 0 },
  { t: 0.73, bgTop: 0x2d2550, bgBottom: 0xe48a62, sun: 0xff9d5c, sunI: 1.5, sky: 0xd7a9c9, ground: 0x6b4f45, hemiI: 1.0, night: 0.35 },
  { t: 0.8, bgTop: 0x0d1226, bgBottom: 0x1d2244, sun: 0x9fb4ff, sunI: 0.35, sky: 0x5266a8, ground: 0x2a2433, hemiI: 0.75, night: 1 },
  { t: 1.0, bgTop: 0x070b18, bgBottom: 0x141b35, sun: 0x9fb4ff, sunI: 0.35, sky: 0x5266a8, ground: 0x2a2433, hemiI: 0.75, night: 1 },
];

const ca = new THREE.Color();
const cb = new THREE.Color();
function lerpHex(a: number, b: number, t: number, out: THREE.Color) {
  ca.setHex(a);
  cb.setHex(b);
  return out.copy(ca).lerp(cb, t);
}

/** Day/night cycle: drives lights, the CSS backdrop and the night factor for glows. */
export class Sky {
  readonly sun = new THREE.DirectionalLight(0xffffff, 2);
  readonly hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1.2);
  /** 0..1, wraps. */
  time = 0.42;
  /** Real seconds per in-game day. */
  dayLength = 480;
  paused = false;
  night = 0;
  private bgTop = new THREE.Color();
  private bgBottom = new THREE.Color();
  private lastCss = '';

  constructor(
    scene: THREE.Scene,
    private center: THREE.Vector3,
    radius: number,
    private backdrop: HTMLElement,
    private stars: HTMLElement,
  ) {
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const cam = this.sun.shadow.camera;
    cam.left = -radius;
    cam.right = radius;
    cam.top = radius;
    cam.bottom = -radius;
    cam.near = 1;
    cam.far = radius * 5;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.02;
    this.sun.shadow.radius = 3;
    this.sun.target.position.copy(center);
    scene.add(this.sun, this.sun.target, this.hemi);
  }

  update(dt: number) {
    if (!this.paused) this.time = (this.time + dt / this.dayLength) % 1;
    const t = this.time;
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1].t <= t) i++;
    const a = KEYS[i];
    const b = KEYS[i + 1];
    const k = THREE.MathUtils.smoothstep(t, a.t, b.t);

    lerpHex(a.sun, b.sun, k, this.sun.color);
    this.sun.intensity = THREE.MathUtils.lerp(a.sunI, b.sunI, k);
    lerpHex(a.sky, b.sky, k, this.hemi.color);
    lerpHex(a.ground, b.ground, k, this.hemi.groundColor);
    this.hemi.intensity = THREE.MathUtils.lerp(a.hemiI, b.hemiI, k);
    this.night = THREE.MathUtils.lerp(a.night, b.night, k);

    // Sun arcs over the island; at night the same light acts as the moon.
    const isDay = t > 0.23 && t < 0.77;
    const phase = isDay ? (t - 0.23) / 0.54 : ((t + 0.23) % 1) / 0.46;
    const ang = phase * Math.PI;
    const r = 40;
    this.sun.position.set(
      this.center.x - Math.cos(ang) * r * 0.8,
      this.center.y + Math.max(0.35, Math.sin(ang)) * r,
      this.center.z + r * 0.45,
    );

    lerpHex(a.bgTop, b.bgTop, k, this.bgTop);
    lerpHex(a.bgBottom, b.bgBottom, k, this.bgBottom);
    const css = `${this.bgTop.getHexString()}${this.bgBottom.getHexString()}${this.night.toFixed(2)}`;
    if (css !== this.lastCss) {
      this.lastCss = css;
      this.backdrop.style.setProperty('--bg-top', `#${this.bgTop.getHexString()}`);
      this.backdrop.style.setProperty('--bg-bottom', `#${this.bgBottom.getHexString()}`);
      this.stars.style.opacity = String(Math.max(0, this.night - 0.2) * 1.2);
    }
  }

  /** Human label for the HUD. */
  label(): string {
    const t = this.time;
    if (t < 0.22 || t > 0.8) return 'Night';
    if (t < 0.32) return 'Dawn';
    if (t > 0.68) return 'Dusk';
    return 'Day';
  }
}
