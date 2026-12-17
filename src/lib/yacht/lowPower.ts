import * as THREE from 'three';
import type { YachtKit } from './kit';
import { buildHullSideGeometry, HULL_STATIONS } from './hull';

/**
 * Lightweight preview for adapters that have to shade geometry on the CPU.
 * Reuse the same model, maps, sail animation and light direction. Estimate
 * diffuse and specular light once per vertex and sample the artwork per pixel.
 * Original materials are restored for larger previews and every export.
 */
export function lowPowerMode(kit: YachtKit, assemblies: THREE.Group[]) {
  const sun = new THREE.Vector3();
  const tint = new THREE.Color();
  const changes: Array<{
    part: THREE.Mesh;
    source: THREE.MeshStandardMaterial;
    preview: THREE.ShaderMaterial;
    shadow: boolean;
  }> = [];
  const skins = assemblies[0].children.slice(0, 2) as THREE.Mesh[];
  const hulls = skins.map((m) => m.geometry);
  let simplified: THREE.BufferGeometry[] | undefined;
  const surfaces = new Map<THREE.MeshStandardMaterial, THREE.ShaderMaterial>();
  let active = false;
  function build() {
    simplified = (['starboard', 'port'] as const).map((side) =>
      kit.geom(buildHullSideGeometry(kit.model, side, 19, HULL_STATIONS / 2)),
    );
    assemblies.forEach((group) =>
      group.traverse((part) => {
        if (
          !(part instanceof THREE.Mesh) ||
          !(part.material instanceof THREE.MeshStandardMaterial) ||
          part.material.transparent
        )
          return;
        const source = part.material;
        let preview = surfaces.get(source);
        if (!preview) {
          preview = kit.mat(
            new THREE.ShaderMaterial({
              side: source.side,
              defines: source.map ? { ART: 1 } : {},
              uniforms: {
                uSun: { value: sun },
                uTint: { value: tint },
                uPaint: { value: source.color },
                uGloss: { value: 0.06 + 0.55 * source.metalness },
                uGlow: { value: source.emissive.clone().multiplyScalar(source.emissiveIntensity) },
                uArt: { value: source.map },
                uUV: { value: new THREE.Matrix3() },
              },
              vertexShader: `
            uniform vec3 uSun,uTint,uPaint,uGlow;
            uniform float uGloss;
            uniform mat3 uUV;
            varying vec2 vUV;
            varying vec3 vColor;
            varying float vGlint;
            void main(){
              vec4 p=vec4(position,1.);
              vec3 norm=normal;
              #ifdef USE_INSTANCING
                p=instanceMatrix*p;
                norm=mat3(instanceMatrix)*normal;
              #endif
              vec4 mv=modelViewMatrix*p;
              vec3 n=normalize(normalMatrix*norm);
              vec3 light=mat3(viewMatrix)*uSun;
              float diffuse=max(0.,dot(n,light));
              float gloss=max(0.,dot(n,normalize(light-normalize(mv.xyz))));
              float up=dot(n,mat3(viewMatrix)*vec3(0.,1.,0.));
              vGlint=uGloss*pow(gloss,24.);
              vColor=uGlow+uPaint*((.66+.23*up)+uTint*diffuse*.84);
              vUV=(uUV*vec3(uv,1.)).xy;
              gl_Position=projectionMatrix*mv;
            }
          `,
              fragmentShader: `
            uniform sampler2D uArt;
            varying vec3 vColor;
            varying float vGlint;
            varying vec2 vUV;
            void main() {
              vec3 color=vColor;
              #ifdef ART
                color*=texture2D(uArt,vUV).rgb;
              #endif
              gl_FragColor=vec4(color+vGlint,1.);
              #include <tonemapping_fragment>
              #include <colorspace_fragment>
            }
          `,
            }),
          );
          surfaces.set(source, preview);
        }
        changes.push({ part, source, preview, shadow: part.castShadow });
      }),
    );
  }
  function refresh() {
    surfaces.forEach((dest, source) => {
      const map = source.map;
      if (!map) return;
      map.updateMatrix();
      dest.uniforms.uArt.value = map;
      dest.uniforms.uUV.value.copy(map.matrix);
    });
  }
  return {
    toggle(enabled: boolean) {
      if (enabled === active) return;
      if (!simplified) build();
      active = enabled;
      for (const { part, preview, source, shadow } of changes) {
        part.material = active ? preview : source;
        part.castShadow = !active && shadow;
      }
      skins.forEach((part, i) => {
        part.geometry = active ? simplified![i] : hulls[i];
      });
      refresh();
    },
    light(direction: THREE.Vector3, color: THREE.Color) {
      sun.copy(direction);
      tint.copy(color);
    },
    refresh,
  };
}
