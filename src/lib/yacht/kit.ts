import * as THREE from 'three';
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
    deckMap: THREE.Texture
  ) {
    this.tex(hullMap);
    this.tex(laminateMap);
    this.tex(deckMap);
    const std = (p: THREE.MeshStandardMaterialParameters) => this.mat(new THREE.MeshStandardMaterial(p));
    const phys = (p: THREE.MeshPhysicalMaterialParameters) => this.mat(new THREE.MeshPhysicalMaterial(p));
    this.mats = {
      hull: phys({ map: hullMap, roughness: 0.22, metalness: 0.06, clearcoat: 0.92, clearcoatRoughness: 0.1 }),
      laminate: std({ map: laminateMap, roughness: 0.8, metalness: 0.02 }),
      frame: std({ color: '#C9C1AE', roughness: 0.72, metalness: 0.02 }),
      plywood: std({ color: '#A8754A', roughness: 0.55, metalness: 0.02 }),
      deck: std({ map: deckMap, bumpMap: deckMap, bumpScale: 0.006, roughness: 0.64, metalness: 0.03 }),
      teak: phys({ color: '#93532E', roughness: 0.41, clearcoat: 0.62, clearcoatRoughness: 0.27 }),
      gelcoat: phys({ color: '#F3EFE0', roughness: 0.38, clearcoat: 0.45 }),
      nonSkid: std({ color: '#E3DACA', roughness: 0.92 }),
      bronze: std({ color: '#C8964A', roughness: 0.26, metalness: 0.9 }),
      glass: phys({ color: '#0C2331', roughness: 0.1, metalness: 0.32, clearcoat: 1, clearcoatRoughness: .12 }),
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

  /** Mesh with cast/receive shadow flags, added to parent. */
  mesh(g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, shadow = true): THREE.Mesh {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = shadow;
    mesh.receiveShadow = shadow;
    parent.add(mesh);
    return mesh;
  }

  /** A straight round bar between two points (shared unit cylinder, so it costs no geometry). */
  rod(a: THREE.Vector3, b: THREE.Vector3, radius: number, material: THREE.Material, parent: THREE.Object3D): THREE.Mesh {
    const mesh = new THREE.Mesh(radius < 0.012 ? this.unitCylinderFine : this.unitCylinder, material);
    mesh.castShadow = radius > 0.012;
    placeRod(mesh, a, b, radius);
    parent.add(mesh);
    return mesh;
  }

  tube(points: THREE.Vector3[], radius: number, material: THREE.Material, parent: THREE.Object3D, segments = 48, radial = 8): THREE.Mesh {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const mesh = new THREE.Mesh(this.geom(new THREE.TubeGeometry(curve, segments, radius, radial, false)), material);
    mesh.castShadow = radius > 0.012;
    parent.add(mesh);
    return mesh;
  }

  box(w: number, h: number, d: number, material: THREE.Material, parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Mesh {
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
