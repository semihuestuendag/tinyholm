import * as THREE from 'three';

export interface InputHandlers {
  /** primary = break (LMB / tap in break mode); secondary = place (RMB / tap in build mode). */
  onAction: (x: number, y: number, kind: 'primary' | 'secondary' | 'tap') => void;
  onHover: (x: number, y: number) => void;
  onZoom: (factor: number) => void;
  onRotate: (dir: 1 | -1) => void;
  onHotbar: (index: number) => void;
  onHotbarScroll: (dir: 1 | -1) => void;
}

/** Keyboard, mouse, touch joystick and pinch — unified into a move vector + events. */
export class Input {
  private keys = new Set<string>();
  readonly joystick = new THREE.Vector2();
  jumpQueued = false;
  touchMode = false;
  private touches = new Map<number, { x: number; y: number; sx: number; sy: number; t: number }>();
  private pinchDist = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    h: InputHandlers,
    joyBase: HTMLElement,
    joyKnob: HTMLElement,
    jumpBtn: HTMLElement,
  ) {
    window.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      this.keys.add(e.code);
      if (e.code === 'Space') {
        this.jumpQueued = true;
        e.preventDefault();
      }
      if (e.code === 'KeyQ') h.onRotate(-1);
      if (e.code === 'KeyE') h.onRotate(1);
      if (/^Digit[0-9]$/.test(e.code)) {
        const n = Number(e.code.slice(5));
        h.onHotbar(n === 0 ? 9 : n - 1);
      }
      if (e.code === 'Equal' || e.code === 'NumpadAdd') h.onZoom(0.85);
      if (e.code === 'Minus' || e.code === 'NumpadSubtract') h.onZoom(1.18);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (e.shiftKey) h.onHotbarScroll(e.deltaY > 0 ? 1 : -1);
        else h.onZoom(Math.exp(e.deltaY * 0.0012));
      },
      { passive: false },
    );

    canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') h.onHover(e.clientX, e.clientY);
      const t = this.touches.get(e.pointerId);
      if (t) {
        t.x = e.clientX;
        t.y = e.clientY;
        if (this.touches.size === 2) {
          const [a, b] = [...this.touches.values()];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (this.pinchDist > 0) h.onZoom(this.pinchDist / d);
          this.pinchDist = d;
        }
      }
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') {
        // Respond on press, not release.
        h.onAction(e.clientX, e.clientY, e.button === 2 ? 'secondary' : 'primary');
        return;
      }
      this.touchMode = true;
      document.body.classList.add('touch');
      this.touches.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now() });
      if (this.touches.size === 2) this.pinchDist = 0;
    });
    const end = (e: PointerEvent) => {
      const t = this.touches.get(e.pointerId);
      if (!t) return;
      const multi = this.touches.size > 1;
      this.touches.delete(e.pointerId);
      if (this.touches.size < 2) this.pinchDist = 0;
      const moved = Math.hypot(t.x - t.sx, t.y - t.sy);
      if (!multi && moved < 12 && performance.now() - t.t < 400 && e.type === 'pointerup') {
        h.onHover(t.x, t.y);
        h.onAction(t.x, t.y, 'tap');
      }
    };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);

    // Virtual joystick.
    let joyId = -1;
    const R = 46;
    const setKnob = (e: PointerEvent) => {
      const r = joyBase.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const v = new THREE.Vector2(e.clientX - cx, e.clientY - cy);
      if (v.length() > R) v.setLength(R);
      joyKnob.style.transform = `translate(${v.x}px, ${v.y}px)`;
      this.joystick.set(v.x / R, v.y / R);
    };
    joyBase.addEventListener('pointerdown', (e) => {
      joyId = e.pointerId;
      joyBase.setPointerCapture(e.pointerId);
      joyBase.classList.add('active');
      setKnob(e);
    });
    joyBase.addEventListener('pointermove', (e) => e.pointerId === joyId && setKnob(e));
    const joyEnd = (e: PointerEvent) => {
      if (e.pointerId !== joyId) return;
      joyId = -1;
      this.joystick.set(0, 0);
      joyKnob.style.transform = '';
      joyBase.classList.remove('active');
    };
    joyBase.addEventListener('pointerup', joyEnd);
    joyBase.addEventListener('pointercancel', joyEnd);
    jumpBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.jumpQueued = true;
    });
  }

  /** Screen-space move intent: x = right, y = forward. */
  move(): THREE.Vector2 {
    const v = new THREE.Vector2();
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) v.y += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) v.y -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) v.x += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) v.x -= 1;
    if (this.joystick.lengthSq() > 0.01) v.set(this.joystick.x, -this.joystick.y);
    if (v.lengthSq() > 1) v.normalize();
    return v;
  }

  consumeJump(): boolean {
    const j = this.jumpQueued || this.keys.has('Space');
    this.jumpQueued = false;
    return j;
  }

  get canvasEl() {
    return this.canvas;
  }
}
