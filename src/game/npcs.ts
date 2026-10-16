import * as THREE from 'three';
import type { Island } from '../world/generator';
import { Rng } from '../world/rng';
import { Character, LOOKS } from './character';

const SAYINGS = ['…', '👋', '🌲', '☕', '🌸', '🐟', '✨', 'hi!', '🎣', '♪'];

interface Villager {
  ch: Character;
  pos: THREE.Vector3;
  from: THREE.Vector3;
  to: THREE.Vector3;
  t: number;
  wait: number;
  cell: { x: number; z: number };
  prev: { x: number; z: number } | null;
  bubble: HTMLDivElement;
  bubbleTime: number;
}

/** Little villagers strolling the island's paths, occasionally chatting. */
export class Villagers {
  readonly group = new THREE.Group();
  private list: Villager[] = [];
  private pathSet = new Set<string>();
  private rng: Rng;
  private v = new THREE.Vector3();

  constructor(
    private island: Island,
    layer: HTMLElement,
    count = 5,
  ) {
    this.rng = new Rng(island.params.seed * 31 + 7);
    for (const c of island.paths) this.pathSet.add(`${c.x},${c.z}`);
    const cells = island.paths;
    if (!cells.length) return;
    for (let i = 0; i < count; i++) {
      const cell = this.rng.pick(cells);
      const ch = new Character(LOOKS[(i + 1) % LOOKS.length]);
      const pos = this.surface(cell.x, cell.z);
      ch.root.position.copy(pos);
      this.group.add(ch.root);
      const bubble = document.createElement('div');
      bubble.className = 'bubble';
      layer.appendChild(bubble);
      this.list.push({ ch, pos, from: pos.clone(), to: pos.clone(), t: 1, wait: this.rng.range(0, 3), cell, prev: null, bubble, bubbleTime: 0 });
    }
  }

  private surface(x: number, z: number) {
    return new THREE.Vector3(x + 0.5, this.island.world.topSolid(x, z) + 1, z + 0.5);
  }

  update(dt: number, time: number, camera: THREE.Camera, w: number, h: number) {
    for (const n of this.list) {
      if (n.t < 1) {
        n.t = Math.min(1, n.t + dt * 1.1);
        n.pos.lerpVectors(n.from, n.to, n.t);
        // Hop when changing level.
        if (n.to.y !== n.from.y) n.pos.y += Math.sin(n.t * Math.PI) * 0.35;
        n.ch.facing = Math.atan2(n.to.x - n.from.x, n.to.z - n.from.z);
        n.ch.animate(dt, 1.4, false, time);
      } else if (n.wait > 0) {
        n.wait -= dt;
        n.ch.animate(dt, 0, false, time);
      } else {
        const options = [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]
          .map(([dx, dz]) => ({ x: n.cell.x + dx, z: n.cell.z + dz }))
          .filter((c) => this.pathSet.has(`${c.x},${c.z}`) && !(n.prev && c.x === n.prev.x && c.z === n.prev.z));
        if (!options.length) {
          n.prev = null;
          n.wait = 0.5;
        } else {
          const next = this.rng.pick(options);
          n.prev = n.cell;
          n.cell = next;
          n.from.copy(n.pos);
          n.to.copy(this.surface(next.x, next.z));
          n.t = 0;
          if (this.rng.chance(0.12)) n.wait = this.rng.range(1.5, 4);
          if (this.rng.chance(0.04)) {
            n.bubble.textContent = this.rng.pick(SAYINGS);
            n.bubbleTime = 2.6;
          }
        }
      }
      n.ch.root.position.copy(n.pos);

      n.bubbleTime -= dt;
      const show = n.bubbleTime > 0;
      n.bubble.classList.toggle('show', show);
      if (show) {
        this.v.copy(n.pos).add(new THREE.Vector3(0, 0.95, 0)).project(camera);
        n.bubble.style.transform = `translate(${((this.v.x + 1) / 2) * w}px, ${((1 - this.v.y) / 2) * h}px) translate(-50%, -100%)`;
      }
    }
  }

  dispose() {
    for (const n of this.list) n.bubble.remove();
  }
}
