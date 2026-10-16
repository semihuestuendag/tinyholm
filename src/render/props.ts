import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Prop, PropKind, VoxelWorld } from '../world/world';

// Low-poly prop kit. Each kind is one merged, vertex-coloured geometry drawn as
// a single InstancedMesh, so hundreds of trees cost one draw call.

type Part = { geo: THREE.BufferGeometry; color: number; emissive?: boolean };

function part(geo: THREE.BufferGeometry, color: number, x = 0, y = 0, z = 0, emissive = false): Part {
  geo.translate(x, y, z);
  return { geo, color, emissive };
}

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
const cone = (r: number, h: number, seg: number) => new THREE.ConeGeometry(r, h, seg).translate(0, h / 2, 0);
const cyl = (r: number, h: number, seg: number) => new THREE.CylinderGeometry(r, r, h, seg).translate(0, h / 2, 0);

function gable(w: number, h: number, d: number): THREE.BufferGeometry {
  // Triangular prism roof, ridge along Z.
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}

const TRUNK = 0x8a5f3c;

const KIT: Record<PropKind, () => Part[]> = {
  pine: () => [
    part(box(0.12, 0.22, 0.12), TRUNK),
    part(cone(0.34, 0.5, 6), 0x3e9e4f, 0, 0.16),
    part(cone(0.26, 0.42, 6), 0x48ad58, 0, 0.42),
  ],
  round: () => [part(box(0.12, 0.24, 0.12), TRUNK), part(box(0.5, 0.42, 0.5), 0x6cc457, 0, 0.22)],
  autumn: () => [part(box(0.12, 0.18, 0.12), TRUNK), part(cone(0.38, 0.62, 4), 0xf09a33, 0, 0.14)],
  bush: () => [part(box(0.34, 0.24, 0.34), 0x5cb84e)],
  rock: () => [part(box(0.32, 0.16, 0.26), 0xa3a9ae), part(box(0.16, 0.12, 0.14), 0xb4b9bd, 0.08, 0.12, 0.02)],
  house: () => [
    part(box(0.62, 0.4, 0.5), 0xf6f1e7),
    part(gable(0.74, 0.3, 0.6), 0xe0533f, 0, 0.4),
    part(box(0.14, 0.2, 0.02), 0x8a5f3c, 0, 0, 0.255),
    part(box(0.12, 0.1, 0.02), 0xffd27a, -0.2, 0.2, 0.255, true),
    part(box(0.12, 0.1, 0.02), 0xffd27a, 0.2, 0.2, 0.255, true),
    part(box(0.1, 0.18, 0.1), 0xc94634, 0.18, 0.5, -0.1),
  ],
  tower: () => {
    const parts: Part[] = [
      part(cyl(0.4, 0.22, 10), 0xa7adb2),
      part(cyl(0.31, 0.95, 10), 0xeee6d2, 0, 0.22),
      part(cyl(0.36, 0.08, 10), 0xd8cfb8, 0, 1.17),
      part(box(0.12, 0.18, 0.02), 0x5a4636, 0, 0.22, 0.31),
      part(box(0.08, 0.1, 0.02), 0xffd27a, 0, 0.75, 0.31, true),
      part(cyl(0.015, 0.45, 4), 0x6b6b6b, 0, 1.25),
      part(box(0.22, 0.13, 0.015), 0xf5c242, 0.11, 1.55),
    ];
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      parts.push(part(box(0.09, 0.1, 0.09), 0xd8cfb8, Math.cos(a) * 0.3, 1.25, Math.sin(a) * 0.3));
    }
    return parts;
  },
  flag: () => [part(cyl(0.015, 0.55, 4), 0x6b6b6b), part(box(0.2, 0.12, 0.015), 0x4fa3f7, 0.1, 0.4)],
  lamp: () => [
    part(box(0.06, 0.5, 0.06), 0x4a4f57),
    part(box(0.14, 0.12, 0.14), 0xffe3a3, 0, 0.5, 0, true),
    part(box(0.18, 0.03, 0.18), 0x4a4f57, 0, 0.62),
  ],
  arch: () => [part(box(0.15, 0.7, 0.2), 0xd8cfb8, -0.3), part(box(0.15, 0.7, 0.2), 0xd8cfb8, 0.3), part(box(0.8, 0.15, 0.24), 0xd8cfb8, 0, 0.7)],
};

function buildGeometry(parts: Part[], emissive: boolean): THREE.BufferGeometry | null {
  const geos: THREE.BufferGeometry[] = [];
  const c = new THREE.Color();
  for (const p of parts) {
    if (!!p.emissive !== emissive) continue;
    const g = (p.geo.index ? p.geo.toNonIndexed() : p.geo.clone()) as THREE.BufferGeometry;
    g.deleteAttribute('uv');
    g.computeVertexNormals();
    c.setHex(p.color);
    const n = g.getAttribute('position').count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geos.push(g);
  }
  if (!geos.length) return null;
  return mergeGeometries(geos, false);
}

interface KindBatch {
  mesh: THREE.InstancedMesh;
  glow: THREE.InstancedMesh | null;
  props: Prop[];
}

export class PropRenderer {
  readonly group = new THREE.Group();
  readonly material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  /** Lit windows/lamps: brightness driven by the day/night cycle. */
  readonly glowMaterial = new THREE.MeshBasicMaterial({ vertexColors: true });
  private batches = new Map<PropKind, KindBatch>();
  private geometries = new Map<PropKind, { base: THREE.BufferGeometry; glow: THREE.BufferGeometry | null }>();
  private tmp = new THREE.Object3D();
  private tint = new THREE.Color();

  constructor(private world: VoxelWorld) {
    for (const kind of Object.keys(KIT) as PropKind[]) {
      const parts = KIT[kind]();
      this.geometries.set(kind, { base: buildGeometry(parts, false)!, glow: buildGeometry(parts, true) });
    }
    this.rebuild();
  }

  /** Re-create all instance buffers. Cheap enough to call after any prop change. */
  rebuild() {
    for (const b of this.batches.values()) {
      this.group.remove(b.mesh);
      b.mesh.dispose();
      if (b.glow) {
        this.group.remove(b.glow);
        b.glow.dispose();
      }
    }
    this.batches.clear();
    const byKind = new Map<PropKind, Prop[]>();
    for (const p of this.world.props.values()) {
      if (!byKind.has(p.kind)) byKind.set(p.kind, []);
      byKind.get(p.kind)!.push(p);
    }
    for (const [kind, props] of byKind) {
      const geos = this.geometries.get(kind)!;
      const mesh = new THREE.InstancedMesh(geos.base, this.material, props.length);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const glow = geos.glow ? new THREE.InstancedMesh(geos.glow, this.glowMaterial, props.length) : null;
      props.forEach((p, i) => {
        this.tmp.position.set(p.x + 0.5, p.y, p.z + 0.5);
        this.tmp.rotation.set(0, (p.rot * Math.PI) / 2 + (kind === 'rock' ? p.variant : 0), 0);
        this.tmp.scale.setScalar(p.scale);
        this.tmp.updateMatrix();
        mesh.setMatrixAt(i, this.tmp.matrix);
        glow?.setMatrixAt(i, this.tmp.matrix);
        // Slight per-instance tint variation keeps forests from looking stamped.
        const v = 0.9 + p.variant * 0.2;
        this.tint.setRGB(v, v, v);
        mesh.setColorAt(i, this.tint);
      });
      this.group.add(mesh);
      if (glow) this.group.add(glow);
      this.batches.set(kind, { mesh, glow, props });
    }
  }

  /** 0 = day (glow parts look like painted panels), 1 = night (fully lit). */
  setNight(night: number) {
    const v = 0.55 + night * 0.9;
    this.glowMaterial.color.setRGB(v, v, v * (0.9 + night * 0.1));
  }
}
