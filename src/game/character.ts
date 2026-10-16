import * as THREE from 'three';

export interface Look {
  skin: number;
  hair: number;
  shirt: number;
  pants: number;
}

export const LOOKS: Look[] = [
  { skin: 0xf2c9a0, hair: 0x4a3426, shirt: 0xe8584a, pants: 0x3b4a6b },
  { skin: 0xd9a27a, hair: 0x1f1a17, shirt: 0x4fa3f7, pants: 0x2f3542 },
  { skin: 0xf5d5b8, hair: 0xe0b354, shirt: 0x7fcf5c, pants: 0x5a4636 },
  { skin: 0x8d5a3b, hair: 0x15110f, shirt: 0xf5c242, pants: 0x3b4a6b },
  { skin: 0xf2c9a0, hair: 0xb5523b, shirt: 0xffffff, pants: 0x4a5568 },
  { skin: 0xc68b62, hair: 0x2b211b, shirt: 0xb07ae8, pants: 0x2f3542 },
];

const mat = (color: number) => new THREE.MeshLambertMaterial({ color });

/** Tiny blocky villager. Origin is between the feet. Height ≈ 0.62 blocks. */
export class Character {
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  private legL: THREE.Object3D;
  private legR: THREE.Object3D;
  private armL: THREE.Object3D;
  private armR: THREE.Object3D;
  private head: THREE.Object3D;
  private phase = 0;
  private squash = 0;
  facing = 0;

  constructor(look: Look) {
    const limb = (w: number, h: number, d: number, color: number) => {
      const pivot = new THREE.Group();
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d).translate(0, -h / 2, 0), mat(color));
      m.castShadow = true;
      pivot.add(m);
      return pivot;
    };
    this.legL = limb(0.08, 0.17, 0.09, look.pants);
    this.legR = limb(0.08, 0.17, 0.09, look.pants);
    this.legL.position.set(-0.05, 0.17, 0);
    this.legR.position.set(0.05, 0.17, 0);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.21, 0.12).translate(0, 0.105, 0), mat(look.shirt));
    torso.position.y = 0.17;
    torso.castShadow = true;

    this.armL = limb(0.06, 0.18, 0.07, look.shirt);
    this.armR = limb(0.06, 0.18, 0.07, look.shirt);
    this.armL.position.set(-0.13, 0.37, 0);
    this.armR.position.set(0.13, 0.37, 0);
    const handGeo = new THREE.BoxGeometry(0.055, 0.04, 0.06).translate(0, -0.2, 0);
    this.armL.add(new THREE.Mesh(handGeo, mat(look.skin)));
    this.armR.add(new THREE.Mesh(handGeo, mat(look.skin)));

    const head = new THREE.Group();
    const skull = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.18, 0.18).translate(0, 0.09, 0), mat(look.skin));
    skull.castShadow = true;
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.19).translate(0, 0.18, -0.005), mat(look.hair));
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.05).translate(0, 0.12, -0.075), mat(look.hair));
    const eyeGeo = new THREE.BoxGeometry(0.03, 0.035, 0.01);
    const eyeMat = mat(0x1d1d22);
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.045, 0.1, 0.091);
    eyeR.position.set(0.045, 0.1, 0.091);
    head.add(skull, hair, back, eyeL, eyeR);
    head.position.y = 0.38;
    this.head = head;

    this.body.add(this.legL, this.legR, torso, this.armL, this.armR, head);
    this.root.add(this.body);
  }

  /**
   * Draws a soft silhouette wherever the character is hidden behind terrain,
   * so the player never gets lost behind a cliff in the isometric view.
   */
  enableXray(color = 0xffffff) {
    const xray = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
      depthFunc: THREE.GreaterDepth,
    });
    const meshes: THREE.Mesh[] = [];
    this.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh);
    });
    for (const m of meshes) {
      const ghost = new THREE.Mesh(m.geometry, xray);
      ghost.renderOrder = 10;
      m.add(ghost);
    }
  }

  /** Called on landing for a little squash. */
  land(strength = 1) {
    this.squash = Math.min(1, 0.6 * strength);
  }

  /**
   * @param speed horizontal speed (blocks/s)
   * @param airborne true while jumping/falling
   */
  animate(dt: number, speed: number, airborne: boolean, time: number) {
    const moving = speed > 0.2;
    this.phase += dt * (moving ? 6 + speed * 2.2 : 0);
    const swing = moving ? Math.sin(this.phase) * Math.min(1, speed / 3) * 0.9 : 0;
    const k = 1 - Math.exp(-dt * 18);
    const lerp = (o: THREE.Object3D, target: number) => (o.rotation.x += (target - o.rotation.x) * k);
    if (airborne) {
      lerp(this.legL, -0.5);
      lerp(this.legR, 0.4);
      lerp(this.armL, -2.6);
      lerp(this.armR, -2.6);
    } else {
      lerp(this.legL, swing);
      lerp(this.legR, -swing);
      lerp(this.armL, -swing * 0.8);
      lerp(this.armR, swing * 0.8);
    }
    // Bob while walking, idle breathing otherwise.
    const bob = moving && !airborne ? Math.abs(Math.sin(this.phase)) * 0.025 : Math.sin(time * 2) * 0.004;
    this.squash = Math.max(0, this.squash - dt * 5);
    const sq = Math.sin(this.squash * Math.PI) * 0.18;
    this.body.position.y = bob;
    this.body.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    this.head.rotation.y = moving ? 0 : Math.sin(time * 0.7) * 0.25;

    // Smoothly turn toward facing.
    let d = this.facing - this.root.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.root.rotation.y += d * (1 - Math.exp(-dt * 14));
  }
}
