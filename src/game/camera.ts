import * as THREE from 'three';

/**
 * Orthographic isometric rig. Yaw snaps in 90° steps with a critically damped
 * spring; zoom and follow are springs too, so input can interrupt anything.
 */
export class IsoCamera {
  readonly camera: THREE.OrthographicCamera;
  readonly target = new THREE.Vector3();
  private focus = new THREE.Vector3();
  yawTarget = Math.PI / 4;
  yaw = Math.PI / 4;
  private yawVel = 0;
  pitch = THREE.MathUtils.degToRad(32);
  /** Visible world height in blocks. */
  zoomTarget = 16;
  zoom = 26;
  private zoomVel = 0;
  minZoom = 7;
  maxZoom = 54;
  private aspect = 1;

  constructor() {
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 400);
  }

  resize(w: number, h: number) {
    this.aspect = w / h;
    // Portrait phones need a wider view to see the island.
    if (this.aspect < 0.8) this.zoomTarget = Math.max(this.zoomTarget, 28);
  }

  rotate(dir: 1 | -1) {
    this.yawTarget += (dir * Math.PI) / 2;
  }

  zoomBy(factor: number) {
    this.zoomTarget = THREE.MathUtils.clamp(this.zoomTarget * factor, this.minZoom, this.maxZoom);
  }

  /** Movement basis on the ground plane for the current view. */
  basis(): { fwd: THREE.Vector2; right: THREE.Vector2 } {
    const fwd = new THREE.Vector2(-Math.sin(this.yaw), -Math.cos(this.yaw));
    const right = new THREE.Vector2(-fwd.y, fwd.x);
    return { fwd, right };
  }

  update(dt: number) {
    // Critically damped springs (response ≈ 0.35s).
    const spring = (x: number, v: number, to: number, omega: number) => {
      const f = 1 + 2 * dt * omega;
      const oo = omega * omega;
      const hoo = dt * oo;
      const hhoo = dt * hoo;
      const det = 1 / (f + hhoo);
      return [(f * x + dt * v + hhoo * to) * det, (v + hoo * (to - x)) * det];
    };
    [this.yaw, this.yawVel] = spring(this.yaw, this.yawVel, this.yawTarget, 14);
    [this.zoom, this.zoomVel] = spring(this.zoom, this.zoomVel, this.zoomTarget, 9);
    this.focus.lerp(this.target, 1 - Math.exp(-dt * 6));

    const h = this.zoom / 2;
    const w = h * this.aspect;
    this.camera.left = -w;
    this.camera.right = w;
    this.camera.top = h;
    this.camera.bottom = -h;
    this.camera.updateProjectionMatrix();

    const dist = 100;
    this.camera.position.set(
      this.focus.x + Math.sin(this.yaw) * Math.cos(this.pitch) * dist,
      this.focus.y + Math.sin(this.pitch) * dist,
      this.focus.z + Math.cos(this.yaw) * Math.cos(this.pitch) * dist,
    );
    this.camera.lookAt(this.focus);
  }

  snap() {
    this.focus.copy(this.target);
  }
}
