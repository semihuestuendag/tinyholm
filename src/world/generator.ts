import { B } from './blocks';
import { createNoise2, fbm } from './noise';
import { Rng } from './rng';
import { VoxelWorld, type PropKind } from './world';

/** Every knob here is meant to be exposed in the developer panel later. */
export interface IslandParams {
  seed: number;
  size: number;
  height: number;
  baseLevel: number;
  terraces: number;
  /** Larger = more ragged coastline. */
  coastNoise: number;
  river: boolean;
  pond: boolean;
  /** 0..1 */
  treeDensity: number;
  houses: number;
  tower: boolean;
}

export const DEFAULT_ISLAND: IslandParams = {
  seed: 1,
  size: 34,
  height: 32,
  baseLevel: 3,
  terraces: 3,
  coastNoise: 0.22,
  river: true,
  pond: true,
  treeDensity: 0.55,
  houses: 4,
  tower: true,
};

export interface Island {
  world: VoxelWorld;
  params: IslandParams;
  spawn: { x: number; y: number; z: number };
  /** River mouths at the coast: where waterfalls pour off the island. */
  waterfalls: { x: number; z: number; dx: number; dz: number; top: number }[];
  /** Walkable path cells, used by NPCs. */
  paths: { x: number; z: number }[];
}

const DIRS4 = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

export function generateIsland(input: Partial<IslandParams> = {}): Island {
  const p: IslandParams = { ...DEFAULT_ISLAND, ...input };
  const N = p.size;
  const rng = new Rng(p.seed);
  const nShape = createNoise2(p.seed * 7 + 1);
  const nWarp = createNoise2(p.seed * 7 + 2);
  const nElev = createNoise2(p.seed * 7 + 3);
  const nForest = createNoise2(p.seed * 7 + 4);
  const nBiome = createNoise2(p.seed * 7 + 5);

  const idx = (x: number, z: number) => x + z * N;
  const inside = (x: number, z: number) => x >= 0 && z >= 0 && x < N && z < N;

  // ---- 1. Coastline + terraced elevation --------------------------------
  const h = new Int16Array(N * N).fill(-1);
  const c = (N - 1) / 2;
  const r = N * 0.43;
  for (let z = 2; z < N - 2; z++) {
    for (let x = 2; x < N - 2; x++) {
      const nx = (x - c) / r;
      const nz = (z - c) / r;
      const wx = nx + 0.22 * nWarp(nx * 1.4 + 11.3, nz * 1.4);
      const wz = nz + 0.22 * nWarp(nx * 1.4, nz * 1.4 - 7.1);
      // Blend of chebyshev + euclidean distance gives the chunky, squared-off
      // diorama silhouette rather than a round blob.
      const d = 0.55 * Math.max(Math.abs(wx), Math.abs(wz)) + 0.45 * Math.hypot(wx, wz);
      const shape = 1 - d + p.coastNoise * fbm(nShape, nx * 2.2, nz * 2.2, 3);
      if (shape <= 0.12) continue;
      const e = (shape - 0.12) * 1.6 + 0.3 * fbm(nElev, nx * 1.1 + 3, nz * 1.1 - 5, 2);
      const t = Math.max(0, Math.min(p.terraces, Math.floor(e * p.terraces)));
      h[idx(x, z)] = p.baseLevel + t;
    }
  }

  keepLargestLandmass(h, N);
  for (let pass = 0; pass < 3; pass++) smoothTerrain(h, N);
  for (let pass = 0; pass < 3; pass++) mergeSmallRegions(h, N, 14);
  smoothTerrain(h, N);

  // ---- 2. Water: river + pond --------------------------------------------
  const wl = new Int16Array(N * N).fill(-1);
  const isLand = (x: number, z: number) => inside(x, z) && h[idx(x, z)] >= 0;
  const isCoast = (x: number, z: number) => DIRS4.some(([dx, dz]) => !isLand(x + dx, z + dz));
  const coastDist = distanceToCoast(h, N);
  const waterfalls: Island['waterfalls'] = [];

  if (p.river) {
    let maxH = 0;
    for (let i = 0; i < N * N; i++) maxH = Math.max(maxH, h[i]);
    const sources: number[] = [];
    for (let i = 0; i < N * N; i++) if (h[i] >= maxH - 1 && coastDist[i] >= 4) sources.push(i);
    if (sources.length) {
      const s = rng.pick(sources);
      // Aim for the camera-facing coast so the waterfall is on show.
      const sx0 = s % N;
      const sz0 = Math.floor(s / N);
      const front: number[] = [];
      for (let i = 0; i < N * N; i++) {
        if (coastDist[i] !== 1) continue;
        const fx = i % N;
        const fz = Math.floor(i / N);
        if (fx + fz > N * 1.05 && Math.abs(fx - sx0) + Math.abs(fz - sz0) > N * 0.3) front.push(i);
      }
      const goal = front.length ? rng.pick(front) : -1;
      const gx = goal % N;
      const gz = Math.floor(goal / N);
      let x = s % N;
      let z = Math.floor(s / N);
      const visited = new Set<number>([s]);
      const course: number[] = [s];
      let pdx = 0;
      let pdz = 0;
      for (let step = 0; step < N * 3 && !isCoast(x, z); step++) {
        let best = -1;
        let bestScore = Infinity;
        let bdx = 0;
        let bdz = 0;
        for (const [dx, dz] of DIRS4) {
          const nx = x + dx;
          const nz = z + dz;
          if (!isLand(nx, nz) || visited.has(idx(nx, nz))) continue;
          const toGoal = goal >= 0 ? Math.abs(nx - gx) + Math.abs(nz - gz) : coastDist[idx(nx, nz)];
          const score = h[idx(nx, nz)] * 3 + toGoal * 1.3 + rng.float() * 2.2 - (dx === pdx && dz === pdz ? 1.2 : 0);
          if (score < bestScore) {
            bestScore = score;
            best = idx(nx, nz);
            bdx = dx;
            bdz = dz;
          }
        }
        if (best < 0) break;
        visited.add(best);
        course.push(best);
        x = best % N;
        z = Math.floor(best / N);
        pdx = bdx;
        pdz = bdz;
      }

      // Carve: water level never rises downstream. River is two cells wide.
      let level = h[s];
      const river = new Set<number>();
      for (let i = 0; i < course.length; i++) {
        const ci = course[i];
        const cx = ci % N;
        const cz = Math.floor(ci / N);
        level = Math.min(level, h[ci]);
        const next = course[Math.min(i + 1, course.length - 1)];
        const prev = course[Math.max(i - 1, 0)];
        const fdx = (next % N) - (prev % N);
        const fdz = Math.floor(next / N) - Math.floor(prev / N);
        // perpendicular neighbour for width
        const px = cx + (fdz !== 0 ? 1 : 0);
        const pz = cz + (fdx !== 0 ? 1 : 0);
        for (const [wx, wz] of [
          [cx, cz],
          [px, pz],
        ]) {
          if (!isLand(wx, wz)) continue;
          const wi = idx(wx, wz);
          if (h[wi] < level) continue;
          h[wi] = level - 1;
          wl[wi] = level;
          river.add(wi);
        }
      }
      // Banks must hold the water: raise any lower dry neighbour.
      for (const wi of river) {
        const wx = wi % N;
        const wz = Math.floor(wi / N);
        for (const [dx, dz] of DIRS4) {
          const nx = wx + dx;
          const nz = wz + dz;
          if (!isLand(nx, nz)) continue;
          const ni = idx(nx, nz);
          if (wl[ni] < 0 && h[ni] < wl[wi]) h[ni] = wl[wi];
        }
      }
      // Waterfalls where river cells touch the void.
      for (const wi of river) {
        const wx = wi % N;
        const wz = Math.floor(wi / N);
        for (const [dx, dz] of DIRS4) {
          if (!isLand(wx + dx, wz + dz)) waterfalls.push({ x: wx, z: wz, dx, dz, top: wl[wi] });
        }
      }
    }
  }

  if (p.pond) {
    const candidates: number[] = [];
    for (let z = 3; z < N - 4; z++) {
      for (let x = 3; x < N - 4; x++) {
        const hh = h[idx(x, z)];
        if (hh <= p.baseLevel) continue;
        let ok = true;
        for (let dz = -1; dz <= 2 && ok; dz++)
          for (let dx = -1; dx <= 3 && ok; dx++) {
            const i = idx(x + dx, z + dz);
            if (h[i] !== hh || wl[i] >= 0) ok = false;
          }
        if (ok) candidates.push(idx(x, z));
      }
    }
    if (candidates.length) {
      const pi = rng.pick(candidates);
      const px = pi % N;
      const pz = Math.floor(pi / N);
      const lvl = h[pi];
      for (let dz = 0; dz < 2; dz++)
        for (let dx = 0; dx < 3; dx++) {
          const i = idx(px + dx, pz + dz);
          h[i] = lvl - 1;
          wl[i] = lvl;
        }
    }
  }

  // ---- 3. Points of interest + paths -------------------------------------
  const free = (i: number) => h[i] >= 0 && wl[i] < 0;
  const flatness = (x: number, z: number, rad: number) => {
    const hh = h[idx(x, z)];
    let n = 0;
    for (let dz = -rad; dz <= rad; dz++)
      for (let dx = -rad; dx <= rad; dx++) {
        if (!inside(x + dx, z + dz)) continue;
        const i = idx(x + dx, z + dz);
        if (free(i) && h[i] === hh) n++;
      }
    return n;
  };

  let village = -1;
  let villageScore = -Infinity;
  let tower = -1;
  let towerScore = -Infinity;
  for (let z = 2; z < N - 2; z++) {
    for (let x = 2; x < N - 2; x++) {
      const i = idx(x, z);
      if (!free(i) || coastDist[i] < 2) continue;
      const f = flatness(x, z, 3);
      const vs = f - (h[i] - p.baseLevel) * 6 + rng.float() * 4;
      if (vs > villageScore) {
        villageScore = vs;
        village = i;
      }
      const ts = h[i] * 10 + flatness(x, z, 1) + rng.float() * 3;
      if (ts > towerScore) {
        towerScore = ts;
        tower = i;
      }
    }
  }

  const path = new Uint8Array(N * N);
  const pathCells: { x: number; z: number }[] = [];
  const connect = (a: number, b: number) => {
    const route = astar(a, b, N, h, wl);
    if (!route) return;
    for (const i of route) {
      if (path[i]) continue;
      path[i] = 1;
      pathCells.push({ x: i % N, z: Math.floor(i / N) });
      if (wl[i] >= 0) {
        // bridge: plank deck flush with the bank
        h[i] = wl[i];
        wl[i] = -1;
        path[i] = 2;
      }
    }
  };

  const coastCells: number[] = [];
  for (let i = 0; i < N * N; i++) if (free(i) && coastDist[i] === 1 && h[i] === p.baseLevel) coastCells.push(i);
  if (village >= 0) {
    if (tower >= 0 && p.tower) connect(village, tower);
    if (coastCells.length) {
      connect(village, rng.pick(coastCells));
      connect(village, rng.pick(coastCells));
    }
  }

  // ---- 4. Write voxels -----------------------------------------------------
  const world = new VoxelWorld(N, p.height, N);
  const nearWater = (x: number, z: number) =>
    DIRS4.some(([dx, dz]) => inside(x + dx, z + dz) && wl[idx(x + dx, z + dz)] >= 0);

  for (let z = 0; z < N; z++) {
    for (let x = 0; x < N; x++) {
      const i = idx(x, z);
      const hh = h[i];
      if (hh < 0) continue;
      world.put(x, 0, z, B.Bedrock);
      for (let y = 1; y < hh; y++) world.put(x, y, z, B.Dirt);
      let top: B = B.Grass;
      if (wl[i] >= 0) top = rng.chance(0.5) ? B.Sand : B.Dirt;
      else if (path[i] === 2) top = B.Plank;
      else if (path[i] === 1) top = B.Path;
      else if (nearWater(x, z) && rng.chance(0.55)) top = B.Sand;
      world.put(x, hh, z, top);
      for (let y = hh + 1; y <= wl[i]; y++) world.put(x, y, z, B.Water);
    }
  }

  // ---- 5. Props ------------------------------------------------------------
  const occupied = new Uint8Array(N * N);
  const place = (x: number, z: number, kind: PropKind, rot: number, scale = 1, solid = true) => {
    const i = idx(x, z);
    occupied[i] = 1;
    world.addProp({ kind, x, y: h[i] + 1, z, rot, scale, variant: rng.float(), solid });
  };

  if (p.tower && tower >= 0) {
    const tx = tower % N;
    const tz = Math.floor(tower / N);
    if (!path[tower]) place(tx, tz, 'tower', rng.int(0, 3));
    else {
      for (const [dx, dz] of DIRS4) {
        const ni = idx(tx + dx, tz + dz);
        if (free(ni) && !path[ni] && h[ni] === h[tower]) {
          place(tx + dx, tz + dz, 'tower', rng.int(0, 3));
          break;
        }
      }
    }
  }

  if (village >= 0) {
    const vx = village % N;
    const vz = Math.floor(village / N);
    const spots: { x: number; z: number; rot: number; score: number }[] = [];
    for (let dz = -7; dz <= 7; dz++) {
      for (let dx = -7; dx <= 7; dx++) {
        const x = vx + dx;
        const z = vz + dz;
        if (!inside(x, z)) continue;
        const i = idx(x, z);
        if (!free(i) || path[i]) continue;
        // Face the nearest path cell if any.
        let rot = -1;
        DIRS4.forEach(([ddx, ddz], k) => {
          if (inside(x + ddx, z + ddz) && path[idx(x + ddx, z + ddz)]) rot = [1, 3, 0, 2][k];
        });
        const score = (rot >= 0 ? 6 : 0) - Math.hypot(dx, dz) * 0.5 + rng.float() * 2;
        spots.push({ x, z, rot: rot >= 0 ? rot : rng.int(0, 3), score });
      }
    }
    spots.sort((a, b) => b.score - a.score);
    let placed = 0;
    for (const s of spots) {
      if (placed >= p.houses) break;
      let clear = true;
      for (let dz = -1; dz <= 1 && clear; dz++)
        for (let dx = -1; dx <= 1 && clear; dx++)
          if (inside(s.x + dx, s.z + dz) && occupied[idx(s.x + dx, s.z + dz)]) clear = false;
      if (!clear) continue;
      place(s.x, s.z, 'house', s.rot, 1.15 + rng.float() * 0.2);
      placed++;
    }
  }

  // Lamps along paths, flags here and there.
  for (const cell of pathCells) {
    if (path[idx(cell.x, cell.z)] !== 1 || !rng.chance(0.08)) continue;
    for (const [dx, dz] of DIRS4) {
      const x = cell.x + dx;
      const z = cell.z + dz;
      if (!inside(x, z)) continue;
      const i = idx(x, z);
      if (free(i) && !path[i] && !occupied[i]) {
        place(x, z, 'lamp', 0, 1, true);
        break;
      }
    }
  }

  // Trees: jittered scan with spacing, biome-dependent species.
  const order: number[] = [];
  for (let i = 0; i < N * N; i++) order.push(i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng.float() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (const i of order) {
    if (!free(i) || path[i] || occupied[i]) continue;
    const x = i % N;
    const z = Math.floor(i / N);
    const forest = fbm(nForest, x * 0.09, z * 0.09, 2);
    const prob = p.treeDensity * (forest > 0.05 ? 0.75 : 0.12);
    if (!rng.chance(prob)) continue;
    let crowded = false;
    for (const [dx, dz] of DIRS4) if (inside(x + dx, z + dz) && occupied[idx(x + dx, z + dz)]) crowded = true;
    if (crowded && rng.chance(0.7)) continue;
    const biome = nBiome(x * 0.07, z * 0.07);
    let kind: PropKind;
    if (biome > 0.25) kind = rng.chance(0.8) ? 'autumn' : 'round';
    else if (biome < -0.2) kind = 'pine';
    else kind = rng.chance(0.5) ? 'round' : 'pine';
    if (rng.chance(0.12)) kind = 'bush';
    place(x, z, kind, rng.int(0, 3), 1.0 + rng.float() * 0.4, kind !== 'bush');
  }
  for (let k = 0; k < Math.round(N * 0.25); k++) {
    const i = rng.int(0, N * N - 1);
    if (free(i) && !path[i] && !occupied[i]) place(i % N, Math.floor(i / N), 'rock', rng.int(0, 3), 0.7 + rng.float() * 0.5, false);
  }
  for (let k = 0; k < 2; k++) {
    const i = rng.int(0, N * N - 1);
    if (free(i) && !path[i] && !occupied[i]) place(i % N, Math.floor(i / N), 'flag', rng.int(0, 3), 1, false);
  }

  // ---- 6. Spawn ------------------------------------------------------------
  let spawnI = village;
  if (spawnI < 0 || occupied[spawnI]) {
    spawnI = order.find((i) => free(i) && !occupied[i]) ?? 0;
  }
  const sx = spawnI % N;
  const sz = Math.floor(spawnI / N);
  return {
    world,
    params: p,
    spawn: { x: sx + 0.5, y: h[spawnI] + 1, z: sz + 0.5 },
    waterfalls,
    paths: pathCells,
  };
}

// ---------------------------------------------------------------------------

function keepLargestLandmass(h: Int16Array, N: number) {
  const label = new Int32Array(N * N).fill(-1);
  let best = -1;
  let bestSize = 0;
  let next = 0;
  for (let s = 0; s < N * N; s++) {
    if (h[s] < 0 || label[s] >= 0) continue;
    const stack = [s];
    label[s] = next;
    let size = 0;
    while (stack.length) {
      const i = stack.pop()!;
      size++;
      const x = i % N;
      const z = Math.floor(i / N);
      for (const [dx, dz] of DIRS4) {
        const nx = x + dx;
        const nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const ni = nx + nz * N;
        if (h[ni] >= 0 && label[ni] < 0) {
          label[ni] = next;
          stack.push(ni);
        }
      }
    }
    if (size > bestSize) {
      bestSize = size;
      best = next;
    }
    next++;
  }
  for (let i = 0; i < N * N; i++) if (label[i] !== best) h[i] = -1;
}

/** Removes single-cell spikes/pits and fills one-cell notches in the coast. */
function smoothTerrain(h: Int16Array, N: number) {
  const out = h.slice();
  for (let z = 1; z < N - 1; z++) {
    for (let x = 1; x < N - 1; x++) {
      const i = x + z * N;
      const nb = DIRS4.map(([dx, dz]) => h[x + dx + (z + dz) * N]);
      const land = nb.filter((v) => v >= 0);
      if (h[i] < 0) {
        if (land.length >= 3) out[i] = Math.min(...land);
        continue;
      }
      if (land.length <= 1) {
        out[i] = -1;
        continue;
      }
      const hi = Math.max(...land);
      const lo = Math.min(...land);
      if (h[i] > hi) out[i] = hi;
      else if (h[i] < lo && land.length === 4) out[i] = lo;
    }
  }
  h.set(out);
}

/** Folds small same-height patches into their surroundings → broad plateaus. */
function mergeSmallRegions(h: Int16Array, N: number, minSize: number) {
  const seen = new Uint8Array(N * N);
  for (let s = 0; s < N * N; s++) {
    if (h[s] < 0 || seen[s]) continue;
    const level = h[s];
    const cells: number[] = [];
    const stack = [s];
    seen[s] = 1;
    const border = new Map<number, number>();
    while (stack.length) {
      const i = stack.pop()!;
      cells.push(i);
      const x = i % N;
      const z = Math.floor(i / N);
      for (const [dx, dz] of DIRS4) {
        const nx = x + dx;
        const nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
        const ni = nx + nz * N;
        if (h[ni] < 0) continue;
        if (h[ni] === level) {
          if (!seen[ni]) {
            seen[ni] = 1;
            stack.push(ni);
          }
        } else border.set(h[ni], (border.get(h[ni]) ?? 0) + 1);
      }
    }
    if (cells.length >= minSize || border.size === 0) continue;
    let best = level;
    let bestN = -1;
    for (const [lv, n] of border) if (n > bestN) [best, bestN] = [lv, n];
    for (const i of cells) h[i] = best;
  }
}

function distanceToCoast(h: Int16Array, N: number): Int16Array {
  const d = new Int16Array(N * N).fill(-1);
  const q: number[] = [];
  for (let i = 0; i < N * N; i++) {
    if (h[i] < 0) continue;
    const x = i % N;
    const z = Math.floor(i / N);
    const coast = DIRS4.some(([dx, dz]) => {
      const nx = x + dx;
      const nz = z + dz;
      return nx < 0 || nz < 0 || nx >= N || nz >= N || h[nx + nz * N] < 0;
    });
    if (coast) {
      d[i] = 1;
      q.push(i);
    }
  }
  for (let qi = 0; qi < q.length; qi++) {
    const i = q[qi];
    const x = i % N;
    const z = Math.floor(i / N);
    for (const [dx, dz] of DIRS4) {
      const nx = x + dx;
      const nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
      const ni = nx + nz * N;
      if (h[ni] >= 0 && d[ni] < 0) {
        d[ni] = d[i] + 1;
        q.push(ni);
      }
    }
  }
  return d;
}

/** Grid A* that respects one-block steps; water cells are crossable as bridges. */
function astar(start: number, goal: number, N: number, h: Int16Array, wl: Int16Array): number[] | null {
  const g = new Float32Array(N * N).fill(Infinity);
  const came = new Int32Array(N * N).fill(-1);
  const closed = new Uint8Array(N * N);
  const open: number[] = [start];
  const f = new Float32Array(N * N).fill(Infinity);
  const gx = goal % N;
  const gz = Math.floor(goal / N);
  const heur = (i: number) => Math.abs((i % N) - gx) + Math.abs(Math.floor(i / N) - gz);
  const surf = (i: number) => (wl[i] >= 0 ? wl[i] : h[i]);
  g[start] = 0;
  f[start] = heur(start);
  while (open.length) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (f[open[k]] < f[open[bi]]) bi = k;
    const cur = open[bi];
    open[bi] = open[open.length - 1];
    open.pop();
    if (cur === goal) {
      const route: number[] = [];
      for (let i = cur; i >= 0; i = came[i]) route.push(i);
      return route.reverse();
    }
    closed[cur] = 1;
    const x = cur % N;
    const z = Math.floor(cur / N);
    for (const [dx, dz] of DIRS4) {
      const nx = x + dx;
      const nz = z + dz;
      if (nx < 0 || nz < 0 || nx >= N || nz >= N) continue;
      const ni = nx + nz * N;
      if (h[ni] < 0 || closed[ni]) continue;
      const dh = Math.abs(surf(ni) - surf(cur));
      if (dh > 1) continue;
      const cost = 1 + dh * 2.5 + (wl[ni] >= 0 ? 5 : 0);
      const ng = g[cur] + cost;
      if (ng < g[ni]) {
        g[ni] = ng;
        f[ni] = ng + heur(ni);
        came[ni] = cur;
        if (!open.includes(ni)) open.push(ni);
      }
    }
  }
  return null;
}
