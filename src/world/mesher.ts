import { B, BLOCKS, isOpaque } from './blocks';
import { hash3 } from './rng';
import { CHUNK, type VoxelWorld } from './world';

export interface MeshData {
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  indices: Uint32Array;
}

export interface ChunkMesh {
  solid: MeshData;
  water: MeshData;
}

/** Water surface sits a little below the block top, like the reference look. */
export const WATER_TOP = 0.82;

// face: normal, 4 corners (counter-clockwise seen from outside), shading
interface Face {
  n: [number, number, number];
  corners: [number, number, number][];
  shade: number;
  kind: 'top' | 'side' | 'bottom';
}

const FACES: Face[] = [
  { n: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]], shade: 1, kind: 'top' },
  { n: [0, -1, 0], corners: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], shade: 0.55, kind: 'bottom' },
  { n: [1, 0, 0], corners: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]], shade: 0.8, kind: 'side' },
  { n: [-1, 0, 0], corners: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]], shade: 0.8, kind: 'side' },
  { n: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], shade: 0.9, kind: 'side' },
  { n: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]], shade: 0.9, kind: 'side' },
];

const AO_CURVE = [0.58, 0.74, 0.88, 1];

const srgbToLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

// Pre-split block colours into linear RGB triples.
const LIN: { top: number[]; side: number[]; bottom: number[] }[] = BLOCKS.map((b) => ({
  top: hexToLinear(b.top),
  side: hexToLinear(b.side),
  bottom: hexToLinear(b.bottom),
}));

function hexToLinear(hex: number): number[] {
  return [srgbToLinear(((hex >> 16) & 255) / 255), srgbToLinear(((hex >> 8) & 255) / 255), srgbToLinear((hex & 255) / 255)];
}

class Builder {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  idx: number[] = [];
  quad(
    verts: number[][],
    n: readonly number[],
    colors: number[][],
    flip: boolean,
  ) {
    const base = this.pos.length / 3;
    for (let k = 0; k < 4; k++) {
      this.pos.push(verts[k][0], verts[k][1], verts[k][2]);
      this.nor.push(n[0], n[1], n[2]);
      this.col.push(colors[k][0], colors[k][1], colors[k][2]);
    }
    if (flip) this.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
    else this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  done(): MeshData {
    return {
      positions: new Float32Array(this.pos),
      normals: new Float32Array(this.nor),
      colors: new Float32Array(this.col),
      indices: new Uint32Array(this.idx),
    };
  }
}

export function meshChunk(world: VoxelWorld, cx: number, cz: number): ChunkMesh {
  const solid = new Builder();
  const water = new Builder();
  const x0 = cx * CHUNK;
  const z0 = cz * CHUNK;
  const x1 = Math.min(x0 + CHUNK, world.sx);
  const z1 = Math.min(z0 + CHUNK, world.sz);
  const occ = (x: number, y: number, z: number) => (isOpaque(world.get(x, y, z)) ? 1 : 0);

  for (let y = 0; y < world.sy; y++) {
    for (let z = z0; z < z1; z++) {
      for (let x = x0; x < x1; x++) {
        const id = world.get(x, y, z);
        if (id === B.Air) continue;

        if (id === B.Water) {
          emitWater(world, water, x, y, z);
          continue;
        }

        const lin = LIN[id];
        const def = BLOCKS[id];
        const j = 1 + (hash3(x, y, z, 91) - 0.5) * 2 * def.jitter * 2.2;
        for (const face of FACES) {
          const [nx, ny, nz] = face.n;
          if (isOpaque(world.get(x + nx, y + ny, z + nz))) continue;
          const base = face.kind === 'top' ? lin.top : face.kind === 'bottom' ? lin.bottom : lin.side;
          // Grass sides get a thin green lip: tint the top vertices of side faces.
          const lip = id === B.Grass && face.kind === 'side';
          const verts: number[][] = [];
          const colors: number[][] = [];
          const ao: number[] = [];
          for (const corner of face.corners) {
            verts.push([x + corner[0], y + corner[1], z + corner[2]]);
            // Ambient occlusion: sample the three cells touching this vertex on
            // the outside of the face.
            const a = aoAxes(face.n, corner);
            const s1 = occ(x + nx + a[0][0], y + ny + a[0][1], z + nz + a[0][2]);
            const s2 = occ(x + nx + a[1][0], y + ny + a[1][1], z + nz + a[1][2]);
            const cn = occ(x + nx + a[0][0] + a[1][0], y + ny + a[0][1] + a[1][1], z + nz + a[0][2] + a[1][2]);
            const level = s1 && s2 ? 0 : 3 - (s1 + s2 + cn);
            ao.push(level);
            const k = AO_CURVE[level] * face.shade * j;
            const src = lip && corner[1] === 1 ? mix(base, lin.top, 0.35) : base;
            colors.push([src[0] * k, src[1] * k, src[2] * k]);
          }
          solid.quad(verts, face.n, colors, ao[0] + ao[2] < ao[1] + ao[3]);
        }
      }
    }
  }
  return { solid: solid.done(), water: water.done() };
}

function mix(a: number[], b: number[], t: number): number[] {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** For a face normal and a corner of the unit cube, the two in-plane offsets toward that corner. */
function aoAxes(n: readonly number[], corner: readonly number[]): number[][] {
  const axes: number[][] = [];
  for (let k = 0; k < 3; k++) {
    if (n[k] !== 0) continue;
    const v = [0, 0, 0];
    v[k] = corner[k] === 1 ? 1 : -1;
    axes.push(v);
  }
  return axes;
}

function emitWater(world: VoxelWorld, b: Builder, x: number, y: number, z: number) {
  const above = world.get(x, y + 1, z);
  const top = above === B.Water ? 1 : WATER_TOP;
  const lin = LIN[B.Water];
  const j = 1 + (hash3(x, y, z, 17) - 0.5) * 0.05;
  if (above !== B.Water && !isOpaque(above)) {
    const c = [lin.top[0] * j, lin.top[1] * j, lin.top[2] * j];
    b.quad(
      [
        [x, y + top, z + 1],
        [x + 1, y + top, z + 1],
        [x + 1, y + top, z],
        [x, y + top, z],
      ],
      [0, 1, 0],
      [c, c, c, c],
      false,
    );
  }
  for (const face of FACES) {
    if (face.kind !== 'side') continue;
    const [nx, , nz] = face.n;
    const nb = world.get(x + nx, y, z + nz);
    if (nb === B.Water || isOpaque(nb)) continue;
    const c = [lin.side[0] * face.shade, lin.side[1] * face.shade, lin.side[2] * face.shade];
    const verts = face.corners.map((k) => [x + k[0], y + k[1] * top, z + k[2]]);
    b.quad(verts, face.n, [c, c, c, c], false);
  }
}
