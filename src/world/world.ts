import { B, isSolid } from './blocks';

export const CHUNK = 16;

export type PropKind = 'pine' | 'round' | 'autumn' | 'bush' | 'rock' | 'house' | 'tower' | 'flag' | 'lamp' | 'arch';

export interface Prop {
  id: number;
  kind: PropKind;
  /** Cell the prop stands in (sits on top of block y-1). */
  x: number;
  y: number;
  z: number;
  /** Rotation in quarter turns. */
  rot: number;
  /** Uniform scale variation. */
  scale: number;
  /** Colour/shape variant seed in [0,1). */
  variant: number;
  /** Blocks movement through its cell. */
  solid: boolean;
}

/**
 * Dense voxel grid for one island/region. Small enough (≈100k cells) that a
 * flat Uint8Array is the fastest representation; chunks exist only to limit
 * remeshing after edits.
 */
export class VoxelWorld {
  readonly data: Uint8Array;
  readonly props = new Map<number, Prop>();
  private propByCell = new Map<number, number>();
  private nextPropId = 1;
  readonly dirty = new Set<number>();
  readonly chunksX: number;
  readonly chunksZ: number;

  constructor(
    readonly sx: number,
    readonly sy: number,
    readonly sz: number,
  ) {
    this.data = new Uint8Array(sx * sy * sz);
    this.chunksX = Math.ceil(sx / CHUNK);
    this.chunksZ = Math.ceil(sz / CHUNK);
  }

  inBounds(x: number, y: number, z: number): boolean {
    return x >= 0 && y >= 0 && z >= 0 && x < this.sx && y < this.sy && z < this.sz;
  }

  index(x: number, y: number, z: number): number {
    return x + z * this.sx + y * this.sx * this.sz;
  }

  get(x: number, y: number, z: number): number {
    if (!this.inBounds(x, y, z)) return B.Air;
    return this.data[x + z * this.sx + y * this.sx * this.sz];
  }

  /** Raw write used by generators — no dirty tracking. */
  put(x: number, y: number, z: number, id: number): void {
    if (this.inBounds(x, y, z)) this.data[x + z * this.sx + y * this.sx * this.sz] = id;
  }

  /** Gameplay write: marks the owning chunk and any touched neighbour dirty. */
  set(x: number, y: number, z: number, id: number): void {
    if (!this.inBounds(x, y, z)) return;
    this.data[this.index(x, y, z)] = id;
    const cx = Math.floor(x / CHUNK);
    const cz = Math.floor(z / CHUNK);
    this.markDirty(cx, cz);
    const lx = x - cx * CHUNK;
    const lz = z - cz * CHUNK;
    if (lx === 0) this.markDirty(cx - 1, cz);
    if (lx === CHUNK - 1) this.markDirty(cx + 1, cz);
    if (lz === 0) this.markDirty(cx, cz - 1);
    if (lz === CHUNK - 1) this.markDirty(cx, cz + 1);
  }

  private markDirty(cx: number, cz: number) {
    if (cx >= 0 && cz >= 0 && cx < this.chunksX && cz < this.chunksZ) this.dirty.add(cx + cz * this.chunksX);
  }

  /** Highest solid block y in a column, or -1. */
  topSolid(x: number, z: number): number {
    for (let y = this.sy - 1; y >= 0; y--) if (isSolid(this.get(x, y, z))) return y;
    return -1;
  }

  /** Highest non-air block y in a column (water included), or -1. */
  top(x: number, z: number): number {
    for (let y = this.sy - 1; y >= 0; y--) if (this.get(x, y, z) !== B.Air) return y;
    return -1;
  }

  addProp(p: Omit<Prop, 'id'>): Prop {
    const prop = { ...p, id: this.nextPropId++ };
    this.props.set(prop.id, prop);
    this.propByCell.set(this.index(p.x, p.y, p.z), prop.id);
    return prop;
  }

  propAt(x: number, y: number, z: number): Prop | undefined {
    if (!this.inBounds(x, y, z)) return undefined;
    const id = this.propByCell.get(this.index(x, y, z));
    return id === undefined ? undefined : this.props.get(id);
  }

  removeProp(id: number): Prop | undefined {
    const p = this.props.get(id);
    if (!p) return undefined;
    this.props.delete(id);
    this.propByCell.delete(this.index(p.x, p.y, p.z));
    return p;
  }
}
