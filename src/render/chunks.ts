import * as THREE from 'three';
import { meshChunk, type MeshData } from '../world/mesher';
import type { VoxelWorld } from '../world/world';

/** Owns one THREE.Mesh pair (solid + water) per 16×16 column chunk. */
export class ChunkRenderer {
  readonly group = new THREE.Group();
  readonly solidMaterial = new THREE.MeshLambertMaterial({ vertexColors: true });
  readonly waterMaterial: THREE.MeshLambertMaterial;
  readonly waterUniforms = { uTime: { value: 0 } };
  private meshes = new Map<number, { solid: THREE.Mesh; water: THREE.Mesh }>();

  constructor(private world: VoxelWorld) {
    this.waterMaterial = new THREE.MeshLambertMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    });
    // Gentle shimmer: world-space ripple bands brighten the water surface.
    this.waterMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.waterUniforms.uTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWorldPos;')
        .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying vec3 vWorldPos;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float band = sin(vWorldPos.x * 2.1 + uTime * 1.3) * sin(vWorldPos.z * 1.7 - uTime * 1.1);
          diffuseColor.rgb += smoothstep(0.55, 0.95, band) * 0.12;`,
        );
    };
    for (let cz = 0; cz < world.chunksZ; cz++) for (let cx = 0; cx < world.chunksX; cx++) this.build(cx, cz);
  }

  private build(cx: number, cz: number) {
    const key = cx + cz * this.world.chunksX;
    const data = meshChunk(this.world, cx, cz);
    let entry = this.meshes.get(key);
    if (!entry) {
      const solid = new THREE.Mesh(new THREE.BufferGeometry(), this.solidMaterial);
      solid.castShadow = true;
      solid.receiveShadow = true;
      const water = new THREE.Mesh(new THREE.BufferGeometry(), this.waterMaterial);
      water.receiveShadow = true;
      water.renderOrder = 2;
      this.group.add(solid, water);
      entry = { solid, water };
      this.meshes.set(key, entry);
    }
    apply(entry.solid, data.solid);
    apply(entry.water, data.water);
  }

  /** Rebuild chunks touched by edits since the last frame. */
  update(time: number) {
    this.waterUniforms.uTime.value = time;
    if (!this.world.dirty.size) return;
    for (const key of this.world.dirty) this.build(key % this.world.chunksX, Math.floor(key / this.world.chunksX));
    this.world.dirty.clear();
  }

  dispose() {
    for (const { solid, water } of this.meshes.values()) {
      solid.geometry.dispose();
      water.geometry.dispose();
    }
    this.solidMaterial.dispose();
    this.waterMaterial.dispose();
  }
}

function apply(mesh: THREE.Mesh, d: MeshData) {
  const g = mesh.geometry;
  g.setAttribute('position', new THREE.BufferAttribute(d.positions, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(d.normals, 3));
  g.setAttribute('color', new THREE.BufferAttribute(d.colors, 3));
  g.setIndex(new THREE.BufferAttribute(d.indices, 1));
  g.computeBoundingSphere();
  mesh.visible = d.indices.length > 0;
}
