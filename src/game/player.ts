import * as THREE from 'three';
import { B, isSolid } from '../world/blocks';
import type { VoxelWorld } from '../world/world';
import { Character, type Look } from './character';

const HALF = 0.19;
const HEIGHT = 0.6;
const GRAVITY = 26;
const JUMP_V = 8.2;
const WALK = 3.4;

export interface PlayerEvents {
  onStep?: (surface: number) => void;
  onJump?: () => void;
  onLand?: (impact: number) => void;
  onSplash?: () => void;
}

/** Kinematic AABB controller with Minecraft-style auto-hop onto 1-block steps. */
export class Player {
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  readonly character: Character;
  grounded = false;
  inWater = false;
  private stepTimer = 0;
  private spawn = new THREE.Vector3();

  constructor(
    private world: VoxelWorld,
    look: Look,
    private events: PlayerEvents = {},
  ) {
    this.character = new Character(look);
  }

  setSpawn(x: number, y: number, z: number) {
    this.spawn.set(x, y, z);
    this.respawn();
  }

  respawn() {
    this.pos.copy(this.spawn).add(new THREE.Vector3(0, 1.5, 0));
    this.vel.set(0, 0, 0);
  }

  private blocked(x: number, y: number, z: number): boolean {
    const id = this.world.get(x, y, z);
    if (isSolid(id)) return true;
    const prop = this.world.propAt(x, y, z);
    return !!prop?.solid;
  }

  /** Does the AABB at (px,py,pz) overlap any solid cell (or solid prop core)? */
  private collides(px: number, py: number, pz: number): boolean {
    const x0 = Math.floor(px - HALF);
    const x1 = Math.floor(px + HALF);
    const y0 = Math.floor(py);
    const y1 = Math.floor(py + HEIGHT);
    const z0 = Math.floor(pz - HALF);
    const z1 = Math.floor(pz + HALF);
    for (let y = y0; y <= y1; y++)
      for (let z = z0; z <= z1; z++)
        for (let x = x0; x <= x1; x++) {
          if (isSolid(this.world.get(x, y, z))) return true;
          const prop = this.world.propAt(x, y, z);
          if (prop?.solid) {
            // Props are thinner than a block: collide with a 0.5 core.
            if (Math.abs(px - (x + 0.5)) < HALF + 0.25 && Math.abs(pz - (z + 0.5)) < HALF + 0.25) return true;
          }
        }
    return false;
  }

  /**
   * @param move desired horizontal direction in world space (length ≤ 1)
   */
  update(dt: number, move: THREE.Vector2, jump: boolean, time: number) {
    const cell = this.world.get(Math.floor(this.pos.x), Math.floor(this.pos.y + 0.2), Math.floor(this.pos.z));
    const wasInWater = this.inWater;
    this.inWater = cell === B.Water;
    if (this.inWater && !wasInWater) this.events.onSplash?.();

    const speed = WALK * (this.inWater ? 0.6 : 1);
    const targetX = move.x * speed;
    const targetZ = move.y * speed;
    const accel = this.grounded ? 22 : 9;
    this.vel.x += (targetX - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (targetZ - this.vel.z) * Math.min(1, accel * dt);

    if (jump && this.grounded) {
      this.vel.y = JUMP_V;
      this.grounded = false;
      this.events.onJump?.();
    }
    this.vel.y -= GRAVITY * dt * (this.inWater ? 0.5 : 1);
    this.vel.y = Math.max(this.vel.y, -30);

    // X axis, with auto-hop.
    const nx = this.pos.x + this.vel.x * dt;
    if (!this.collides(nx, this.pos.y, this.pos.z)) this.pos.x = nx;
    else {
      this.tryHop(Math.sign(this.vel.x), 0);
      this.vel.x = 0;
    }
    const nz = this.pos.z + this.vel.z * dt;
    if (!this.collides(this.pos.x, this.pos.y, nz)) this.pos.z = nz;
    else {
      this.tryHop(0, Math.sign(this.vel.z));
      this.vel.z = 0;
    }
    const fallSpeed = -this.vel.y;
    const ny = this.pos.y + this.vel.y * dt;
    if (!this.collides(this.pos.x, ny, this.pos.z)) {
      this.pos.y = ny;
      this.grounded = false;
    } else {
      if (this.vel.y < 0) {
        this.pos.y = Math.floor(ny) + 1;
        if (!this.grounded && fallSpeed > 4) {
          this.character.land(fallSpeed / 10);
          this.events.onLand?.(fallSpeed);
        }
        this.grounded = true;
      }
      this.vel.y = 0;
    }

    if (this.pos.y < -12) this.respawn();

    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (hs > 0.3) this.character.facing = Math.atan2(this.vel.x, this.vel.z);
    if (this.grounded && hs > 0.8) {
      this.stepTimer -= dt * hs;
      if (this.stepTimer <= 0) {
        this.stepTimer = 1.05;
        this.events.onStep?.(this.world.get(Math.floor(this.pos.x), Math.floor(this.pos.y - 0.1), Math.floor(this.pos.z)));
      }
    }

    this.character.animate(dt, hs, !this.grounded, time);
    this.character.root.position.copy(this.pos);
  }

  private tryHop(dx: number, dz: number) {
    if (!this.grounded) return;
    const fx = Math.floor(this.pos.x + dx * (HALF + 0.1));
    const fz = Math.floor(this.pos.z + dz * (HALF + 0.1));
    const fy = Math.floor(this.pos.y);
    // One-block step with headroom → hop.
    if (this.blocked(fx, fy, fz) && !this.blocked(fx, fy + 1, fz) && !this.blocked(Math.floor(this.pos.x), fy + 1, Math.floor(this.pos.z))) {
      this.vel.y = 6.4;
      this.grounded = false;
      this.events.onJump?.();
    }
  }

  /** Does the player's body overlap this cell? Used to forbid placing blocks inside yourself. */
  occupies(x: number, y: number, z: number): boolean {
    return (
      x + 1 > this.pos.x - HALF &&
      x < this.pos.x + HALF &&
      z + 1 > this.pos.z - HALF &&
      z < this.pos.z + HALF &&
      y + 1 > this.pos.y &&
      y < this.pos.y + HEIGHT
    );
  }
}
