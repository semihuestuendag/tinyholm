import * as THREE from 'three';
import { WATER_TOP } from '../world/mesher';
import type { Island } from '../world/generator';

const vert = /* glsl */ `
  varying vec2 vUv;
  varying float vY;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vY = wp.y;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const frag = /* glsl */ `
  uniform float uTime;
  uniform float uTop;
  uniform float uLight;
  uniform vec3 uColor;
  uniform vec3 uFoam;
  varying vec2 vUv;
  varying float vY;
  void main() {
    // Streaks scroll downward; columns jitter so it reads as falling water.
    float col = floor(vUv.x * 6.0);
    float speed = 2.2 + fract(sin(col * 12.9898) * 43758.5453) * 1.2;
    float streak = fract(vY * 0.9 + uTime * speed + col * 0.37);
    float s = smoothstep(0.0, 0.08, streak) * (1.0 - smoothstep(0.35, 0.5, streak));
    vec3 c = mix(uColor, uFoam, s * 0.55);
    // Foamy lip where water tips over the edge.
    float lip = smoothstep(0.35, 0.0, uTop - vY);
    c = mix(c, uFoam, lip * 0.7);
    // Fade out as it falls into the void below the island.
    float fade = smoothstep(-6.0, 0.5, vY);
    gl_FragColor = vec4(c * uLight, 0.92 * fade);
    #include <colorspace_fragment>
  }
`;

/** Vertical sheets of water pouring off the island where the river meets the coast. */
export class Waterfalls {
  readonly group = new THREE.Group();
  private materials: THREE.ShaderMaterial[] = [];

  constructor(island: Island) {
    for (const w of island.waterfalls) {
      const top = w.top + WATER_TOP;
      const bottom = -7;
      const geo = new THREE.PlaneGeometry(1, top - bottom);
      const mat = new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uTop: { value: top },
          uLight: { value: 1 },
          uColor: { value: new THREE.Color(0x4aa8e6) },
          uFoam: { value: new THREE.Color(0xeaf7ff) },
        },
      });
      this.materials.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      // Sit just outside the cell's exposed face, facing outward.
      mesh.position.set(w.x + 0.5 + w.dx * 0.53, (top + bottom) / 2, w.z + 0.5 + w.dz * 0.53);
      mesh.rotation.y = Math.atan2(w.dx, w.dz);
      mesh.renderOrder = 3;
      this.group.add(mesh);
    }
  }

  update(time: number, light: number) {
    for (const m of this.materials) {
      m.uniforms.uTime.value = time;
      m.uniforms.uLight.value = light;
    }
  }
}
