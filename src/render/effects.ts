import * as THREE from 'three';

const MAX = 384;

interface Bit {
  p: THREE.Vector3;
  v: THREE.Vector3;
  life: number;
  max: number;
  size: number;
  spin: number;
}

/** Block-break debris and place "pop" — the small juice that makes building feel good. */
export class Effects {
  readonly group = new THREE.Group();
  private bits: (Bit | null)[] = new Array(MAX).fill(null);
  private mesh: THREE.InstancedMesh;
  private tmp = new THREE.Object3D();
  private cursor = 0;
  private pops: { mesh: THREE.Mesh; t: number }[] = [];
  private popGeo = new THREE.BoxGeometry(1.02, 1.02, 1.02);

  constructor() {
    this.mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshLambertMaterial({ color: 0xffffff }),
      MAX,
    );
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    for (let i = 0; i < MAX; i++) {
      this.tmp.scale.setScalar(0);
      this.tmp.updateMatrix();
      this.mesh.setMatrixAt(i, this.tmp.matrix);
      this.mesh.setColorAt(i, new THREE.Color(0xffffff));
    }
    this.group.add(this.mesh);
  }

  burst(x: number, y: number, z: number, colors: number[], count = 14) {
    const c = new THREE.Color();
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % MAX;
      const life = 0.45 + Math.random() * 0.35;
      this.bits[i] = {
        p: new THREE.Vector3(x + 0.2 + Math.random() * 0.6, y + 0.2 + Math.random() * 0.6, z + 0.2 + Math.random() * 0.6),
        v: new THREE.Vector3((Math.random() - 0.5) * 4, 2.5 + Math.random() * 3, (Math.random() - 0.5) * 4),
        life,
        max: life,
        size: 0.1 + Math.random() * 0.1,
        spin: Math.random() * 6,
      };
      c.setHex(colors[n % colors.length]);
      this.mesh.setColorAt(i, c);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  pop(x: number, y: number, z: number, color: number) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, depthWrite: false });
    const mesh = new THREE.Mesh(this.popGeo, mat);
    mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
    this.group.add(mesh);
    this.pops.push({ mesh, t: 0 });
  }

  update(dt: number) {
    let any = false;
    for (let i = 0; i < MAX; i++) {
      const b = this.bits[i];
      if (!b) continue;
      any = true;
      b.life -= dt;
      if (b.life <= 0) {
        this.bits[i] = null;
        this.tmp.scale.setScalar(0);
      } else {
        b.v.y -= 18 * dt;
        b.p.addScaledVector(b.v, dt);
        this.tmp.position.copy(b.p);
        this.tmp.rotation.set(b.spin * b.life, b.spin * 0.7 * b.life, 0);
        this.tmp.scale.setScalar(b.size * Math.min(1, (b.life / b.max) * 2));
      }
      this.tmp.updateMatrix();
      this.mesh.setMatrixAt(i, this.tmp.matrix);
    }
    if (any) this.mesh.instanceMatrix.needsUpdate = true;

    for (let k = this.pops.length - 1; k >= 0; k--) {
      const p = this.pops[k];
      p.t += dt;
      const t = p.t / 0.28;
      if (t >= 1) {
        this.group.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.pops.splice(k, 1);
        continue;
      }
      // Expand outward and fade: reads as the block "settling" into place.
      p.mesh.scale.setScalar(1 + t * 0.18);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = 0.45 * (1 - t);
    }
  }
}
