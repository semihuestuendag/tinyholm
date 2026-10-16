import type * as THREE from 'three';
import { B } from '../world/blocks';
import type { VoxelWorld } from '../world/world';

export interface VoxelHit {
  x: number;
  y: number;
  z: number;
  /** Face normal of the hit (points to the cell where a block would be placed). */
  nx: number;
  ny: number;
  nz: number;
  id: number;
}

/**
 * Amanatides–Woo voxel traversal. Water is transparent to the ray so you can
 * dig riverbeds; props are ignored (blocks under them are hit instead).
 */
export function raycastVoxels(world: VoxelWorld, ray: THREE.Ray, maxDist = 400): VoxelHit | null {
  const o = ray.origin;
  const d = ray.direction;

  // Clip the ray to the world box first; an ortho ray starts far away.
  let tMin = 0;
  let tMax = maxDist;
  const lo = [0, 0, 0];
  const hi = [world.sx, world.sy, world.sz];
  const oa = [o.x, o.y, o.z];
  const da = [d.x, d.y, d.z];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(da[k]) < 1e-9) {
      if (oa[k] < lo[k] || oa[k] > hi[k]) return null;
      continue;
    }
    let t1 = (lo[k] - oa[k]) / da[k];
    let t2 = (hi[k] - oa[k]) / da[k];
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }
  const start = tMin + 1e-4;
  let x = Math.floor(o.x + d.x * start);
  let y = Math.floor(o.y + d.y * start);
  let z = Math.floor(o.z + d.z * start);
  const stepX = d.x > 0 ? 1 : -1;
  const stepY = d.y > 0 ? 1 : -1;
  const stepZ = d.z > 0 ? 1 : -1;
  const px = o.x + d.x * start;
  const py = o.y + d.y * start;
  const pz = o.z + d.z * start;
  const tDeltaX = Math.abs(1 / d.x);
  const tDeltaY = Math.abs(1 / d.y);
  const tDeltaZ = Math.abs(1 / d.z);
  let tMaxX = d.x !== 0 ? (stepX > 0 ? x + 1 - px : px - x) * tDeltaX : Infinity;
  let tMaxY = d.y !== 0 ? (stepY > 0 ? y + 1 - py : py - y) * tDeltaY : Infinity;
  let tMaxZ = d.z !== 0 ? (stepZ > 0 ? z + 1 - pz : pz - z) * tDeltaZ : Infinity;
  let nx = 0;
  let ny = 0;
  let nz = 0;
  const limit = tMax - tMin + 2;
  let t = 0;
  while (t <= limit) {
    const id = world.get(x, y, z);
    if (id !== B.Air && id !== B.Water) return { x, y, z, nx, ny, nz, id };
    if (tMaxX < tMaxY && tMaxX < tMaxZ) {
      x += stepX;
      t = tMaxX;
      tMaxX += tDeltaX;
      nx = -stepX;
      ny = 0;
      nz = 0;
    } else if (tMaxY < tMaxZ) {
      y += stepY;
      t = tMaxY;
      tMaxY += tDeltaY;
      nx = 0;
      ny = -stepY;
      nz = 0;
    } else {
      z += stepZ;
      t = tMaxZ;
      tMaxZ += tDeltaZ;
      nx = 0;
      ny = 0;
      nz = -stepZ;
    }
  }
  return null;
}
