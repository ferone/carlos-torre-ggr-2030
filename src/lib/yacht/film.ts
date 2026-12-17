import * as THREE from 'three';
import { hullSectionAt } from './hull';
import type { YachtModelId } from './types';

import { RUN_TIME } from './timeline';
export const smooth = THREE.MathUtils.smoothstep;

/** The animated lines plan is sampled from the actual sections at full scale. */
export function linesPlan(model: YachtModelId) {
  const points: number[] = [];
  const point = (u: number, t: number, side: number) => {
    const section = hullSectionAt(model, u);
    const [y, z] = section.point(t);
    points.push(section.x, y, z * side);
  };
  for (const t of [0, 1, 0.64, 0.85, 0.48, 0.32])
    for (const side of [-1, 1]) {
      for (let i = 0; i < 96; i++) {
        point(i / 96, t, side);
        point((i + 1) / 96, t, side);
      }
    }
  const mainCount = points.length / 3;
  for (let i = 0; i <= 30; i++)
    for (const side of [-1, 1])
      for (let j = 0; j < 32; j++) {
        point(i / 30, j / 32, side);
        point(i / 30, (j + 1) / 32, side);
      }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const material = new THREE.LineBasicMaterial({
    color: 0x9be3f8,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    toneMapped: false,
  });
  const lines = new THREE.LineSegments(geometry, material);
  return {
    lines,
    update(p: number) {
      const seconds = p * RUN_TIME;
      lines.visible = seconds < 6;
      if (!lines.visible) return;
      material.opacity = 0.86 * (1 - smooth(seconds, 3.8, 6));
      const count =
        mainCount * (0.15 + 0.85 * smooth(seconds, 0, 1.7)) +
        (points.length / 3 - mainCount) * smooth(seconds, 1.45, 3.25);
      geometry.setDrawRange(0, 2 * Math.floor(count / 2));
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
