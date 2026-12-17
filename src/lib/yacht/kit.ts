import * as THREE from 'three';
import { createTimberTexture } from './textures';
import type { YachtModelId } from './types';

const UP = new THREE.Vector3(0, 1, 0);
const tmpDir = new THREE.Vector3();

export interface YachtMaterials {
  hull: THREE.MeshPhysicalMaterial;
  laminate: THREE.MeshStandardMaterial;
  frame: THREE.MeshStandardMaterial;
  plywood: THREE.MeshStandardMaterial;
  deck: THREE.MeshStandardMaterial;
  teak: THREE.MeshPhysicalMaterial;
  gelcoat: THREE.MeshPhysicalMaterial;
  nonSkid: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  stainless: THREE.MeshStandardMaterial;
  spar: THREE.MeshStandardMaterial;
  wire: THREE.MeshStandardMaterial;
  rope: THREE.MeshStandardMaterial;
  ropeRed: THREE.MeshStandardMaterial;
  orange: THREE.MeshStandardMaterial;
  canvas: THREE.MeshStandardMaterial;
  black: THREE.MeshStandardMaterial;
  lead: THREE.MeshStandardMaterial;
  navRed: THREE.MeshStandardMaterial;
  navGreen: THREE.MeshStandardMaterial;
  navWhite: THREE.MeshStandardMaterial;
}

/** Everything a part builder needs: the model, tracked factories and shared materials. */
export class YachtKit {
  readonly geometries: THREE.BufferGeometry[] = [];
  readonly materials: THREE.Material[] = [];
  readonly textures: THREE.Texture[] = [];
  readonly mats: YachtMaterials;
  private readonly unitCylinder: THREE.CylinderGeometry;
  private readonly unitCylinderFine: THREE.CylinderGeometry;

  constructor(
    readonly model: YachtModelId,
    hullMap: THREE.Texture,
    laminateMap: THREE.Texture,
    deckMap: THREE.Texture,
  ) {
    this.tex(hullMap);
    this.tex(laminateMap);
    this.tex(deckMap);
    const timber = this.tex(createTimberTexture());
    const std = (p: THREE.MeshStandardMaterialParameters) => this.mat(new THREE.MeshStandardMaterial(p));
    const phys = (p: THREE.MeshPhysicalMaterialParameters) => this.mat(new THREE.MeshPhysicalMaterial(p));
    this.mats = {
      hull: phys({
        map: hullMap,
        roughness: 0.22,
        metalness: 0.06,
        clearcoat: 0.92,
        clearcoatRoughness: 0.1,
      }),
      laminate: std({ map: laminateMap, roughness: 0.8, metalness: 0.02 }),
      frame: std({ color: '#C9C1AE', roughness: 0.72, metalness: 0.02 }),
      plywood: std({ map: timber, color: '#B88459', roughness: 0.55, metalness: 0.02 }),
      deck: std({ map: deckMap, bumpMap: deckMap, bumpScale: 0.006, roughness: 0.64, metalness: 0.03 }),
      teak: phys({
        map: timber,
        color: '#AA6439',
        roughness: 0.41,
        clearcoat: 0.62,
        clearcoatRoughness: 0.27,
      }),
      gelcoat: phys({ color: '#F3EFE0', roughness: 0.38, clearcoat: 0.45 }),
      nonSkid: std({ color: '#E3DACA', roughness: 0.92 }),
      bronze: std({ color: '#C8964A', roughness: 0.26, metalness: 0.9 }),
      glass: phys({
        color: '#0C2331',
        roughness: 0.1,
        metalness: 0.32,
        clearcoat: 1,
        clearcoatRoughness: 0.12,
      }),
      stainless: std({ color: '#D8E1EB', roughness: 0.16, metalness: 0.94 }),
      spar: std({ color: '#D5DCE4', roughness: 0.3, metalness: 0.72 }),
      wire: std({ color: '#A7B3C2', roughness: 0.3, metalness: 0.85 }),
      rope: std({ color: '#E8E2D2', roughness: 0.85 }),
      ropeRed: std({ color: '#B83A2E', roughness: 0.8 }),
      orange: std({ color: '#E85D2A', roughness: 0.45 }),
      canvas: std({ color: '#1C2C44', roughness: 0.88, side: THREE.DoubleSide }),
      black: std({ color: '#15181C', roughness: 0.5, metalness: 0.2 }),
      lead: std({ color: '#3A3F45', roughness: 0.6, metalness: 0.4 }),
      navRed: std({ color: '#7A0E10', emissive: '#FF2A2A', emissiveIntensity: 1.6 }),
      navGreen: std({ color: '#0D5A22', emissive: '#22FF66', emissiveIntensity: 1.4 }),
      navWhite: std({ color: '#CCCCCC', emissive: '#FFF6E0', emissiveIntensity: 1.6 }),
    };
    this.unitCylinder = this.geom(new THREE.CylinderGeometry(1, 1, 1, 10, 1));
    this.unitCylinderFine = this.geom(new THREE.CylinderGeometry(1, 1, 1, 6, 1));
  }

  geom<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  mat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  tex<T extends THREE.Texture>(t: T): T {
    this.textures.push(t);
    return t;
  }

  /**
   * Bake fixed subassemblies once in the parent coordinate system. Keep separate
   * batches for each material, cutaway group and shadow setting. Moving parts
   * and the per-frame sail buffers must stay outside the batch.
   */
  batchStatic(parent: THREE.Group, skip: THREE.Object3D[] = []) {
    const batches = new Map<string, THREE.Mesh[]>();
    const gather = (part: THREE.Object3D) => {
      if (!part.visible || skip.includes(part)) return;
      if (part instanceof THREE.Mesh) {
        const { geometry, material } = part;
        if (
          Array.isArray(material) ||
          material.transparent ||
          !geometry.attributes.normal ||
          Object.keys(geometry.attributes).some((a) => !['uv', 'position', 'normal'].includes(a))
        )
          return;
        const key = [material.id, part.castShadow, part.receiveShadow, !!geometry.attributes.uv].join('/');
        const list = batches.get(key) ?? [];
        list.push(part);
        batches.set(key, list);
      }
      part.children.forEach(gather);
    };
    parent.updateWorldMatrix(true, true);
    gather(parent);
    const inverse = parent.matrixWorld.clone().invert();
    const transform = new THREE.Matrix4(),
      normalMatrix = new THREE.Matrix3(),
      v = new THREE.Vector3();
    for (const list of batches.values()) {
      if (list.length < 2) continue;
      const first = list[0];
      let points = 0,
        elements = 0;
      for (const { geometry: g } of list) {
        points += g.attributes.position.count;
        elements += g.index?.count ?? g.attributes.position.count;
      }
      const positions = new Float32Array(points * 3);
      const normals = new Float32Array(points * 3);
      const uvs = first.geometry.attributes.uv ? new Float32Array(points * 2) : null;
      const indices = points < 65535 ? new Uint16Array(elements) : new Uint32Array(elements);
      let offset = 0,
        index = 0;
      for (const mesh of list) {
        const g = mesh.geometry;
        const { position, normal, uv } = g.attributes;
        transform.multiplyMatrices(inverse, mesh.matrixWorld);
        normalMatrix.getNormalMatrix(transform);
        const mirror = transform.determinant() < 0;
        for (let i = 0; i < position.count; i++) {
          v.fromBufferAttribute(position, i)
            .applyMatrix4(transform)
            .toArray(positions, (i + offset) * 3);
          v.fromBufferAttribute(normal, i)
            .applyNormalMatrix(normalMatrix)
            .toArray(normals, (i + offset) * 3);
          if (uvs) {
            uvs[(i + offset) * 2] = uv.getX(i);
            uvs[(i + offset) * 2 + 1] = uv.getY(i);
          }
        }
        const count = g.index?.count ?? position.count;
        for (let i = 0; i < count; i++) {
          const src = mirror ? i + 2 - 2 * (i % 3) : i;
          indices[index++] = offset + (g.index ? g.index.getX(src) : src);
        }
        offset += position.count;
        mesh.removeFromParent();
      }
      const batch = this.geom(new THREE.BufferGeometry());
      batch.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      batch.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
      if (uvs) batch.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
      batch.setIndex(new THREE.BufferAttribute(indices, 1));
      const result = this.mesh(batch, first.material as THREE.Material, parent, first.castShadow);
      result.receiveShadow = first.receiveShadow;
    }
  }

  /** Mesh with cast/receive shadow flags, added to parent. */
  mesh(g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, shadow = true): THREE.Mesh {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  }

  /** A straight round bar between two points (shared unit cylinder, so it costs no geometry). */
  rod(
    a: THREE.Vector3,
    b: THREE.Vector3,
    radius: number,
    material: THREE.Material,
    parent: THREE.Object3D,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(radius < 0.012 ? this.unitCylinderFine : this.unitCylinder, material);
    mesh.castShadow = radius > 0.012;
    placeRod(mesh, a, b, radius);
    parent.add(mesh);
    return mesh;
  }

  tube(
    points: THREE.Vector3[],
    radius: number,
    material: THREE.Material,
    parent: THREE.Object3D,
    segments = 48,
    radial = 8,
  ): THREE.Mesh {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const mesh = new THREE.Mesh(
      this.geom(new THREE.TubeGeometry(curve, segments, radius, radial, false)),
      material,
    );
    mesh.castShadow = radius > 0.012;
    parent.add(mesh);
    return mesh;
  }

  box(
    w: number,
    h: number,
    d: number,
    material: THREE.Material,
    parent: THREE.Object3D,
    x = 0,
    y = 0,
    z = 0,
  ): THREE.Mesh {
    const m = this.mesh(this.geom(new THREE.BoxGeometry(w, h, d)), material, parent);
    m.position.set(x, y, z);
    return m;
  }
}

/** Positions a unit-cylinder mesh so it spans a→b with the given radius. */
export function placeRod(mesh: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3, radius: number): void {
  tmpDir.subVectors(b, a);
  const len = Math.max(1e-4, tmpDir.length());
  mesh.position.copy(a).addScaledVector(tmpDir, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, tmpDir.multiplyScalar(1 / len));
  mesh.scale.set(radius, len, radius);
}

export const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
