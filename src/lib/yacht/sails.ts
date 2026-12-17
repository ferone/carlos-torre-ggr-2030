import * as THREE from 'three';
import type { SailBrandingMeta, SailTriangleUV } from './types';

const UP = new THREE.Vector3(0, 1, 0);

/**
 * Computes an isotropic 1:1 orthogonal UV projection for a triangular sail face so
 * emblems, wide-spaced typography, and flags never suffer triangular UV pinch or aspect skew
 * on either starboard (+Z) or port (-Z) sides.
 */
export function computeSailPlanarFrame(
  tack: THREE.Vector3,
  head: THREE.Vector3,
  clew: THREE.Vector3,
  face: 'starboard' | 'port',
): { toUV: (p: THREE.Vector3) => [number, number]; triUV: SailTriangleUV } {
  // Along the foot from clew (-X) toward tack (+X):
  // Viewing starboard (+Z) puts +X to screen-right, so u runs +alongXZ.
  // Viewing port (-Z) puts -X to screen-right, so u runs -alongXZ.
  const alongXZ = new THREE.Vector3(tack.x - clew.x, 0, tack.z - clew.z);
  if (alongXZ.lengthSq() < 1e-6) alongXZ.set(1, 0, 0);
  alongXZ.normalize();

  const horizAxis = face === 'port' ? alongXZ.clone().negate() : alongXZ;
  const upAxis = UP;

  const proj2D = (p: THREE.Vector3): [number, number] => [p.dot(horizAxis), p.dot(upAxis)];
  const pT = proj2D(tack);
  const pH = proj2D(head);
  const pC = proj2D(clew);

  const minX = Math.min(pT[0], pH[0], pC[0]);
  const maxX = Math.max(pT[0], pH[0], pC[0]);
  const minY = Math.min(pT[1], pH[1], pC[1]);
  const maxY = Math.max(pT[1], pH[1], pC[1]);

  // 86% fill leaves safe padding for roach curvature so no vertex ever clips outside [0, 1].
  const span = Math.max(maxX - minX, maxY - minY, 0.5) / 0.86;
  const cx = (minX + maxX) * 0.5;
  const cy = (minY + maxY) * 0.5;

  const toUV = (p: THREE.Vector3): [number, number] => [
    0.5 + (p.dot(horizAxis) - cx) / span,
    0.5 + (p.dot(upAxis) - cy) / span,
  ];

  const triUV: SailTriangleUV = {
    tack: toUV(tack),
    head: toUV(head),
    clew: toUV(clew),
  };

  return { toUV, triUV };
}

export interface SailOptions {
  /** 'boom' sails are hoisted up a mast and sheeted by a boom; 'stay' sails are roller-furled on a stay. */
  kind: 'boom' | 'stay';
  tack: THREE.Vector3;
  head: THREE.Vector3;
  /** Clew position with the sail sheeted to the centreline (trim = 0). */
  clew: THREE.Vector3;
  /** Maximum draft as a fraction of the local chord. */
  camber: number;
  roach?: number;
  segU?: number;
  segV?: number;
  /**
   * 'branded': two single-sided faces sharing one position buffer, each with isotropic 1:1
   * planar UVs and its own starboard/port material so artwork reads upright and distortion-free
   * from both sides.
   * 'double': one double-sided face.
   */
  faces: 'branded' | 'double';
  material: THREE.Material | { starboard: THREE.Material; port: THREE.Material };
}

export interface SailFrame {
  time: number;
  /** Sheet angle off the centreline (rad). */
  trim: number;
  /** Additional angle the head falls off to leeward (rad). */
  twist: number;
  /** -1 = sails set to port (wind from starboard). */
  lee: number;
  /** Leech flutter amplitude multiplier. */
  flutter: number;
  /** 0..1 luff flutter (sail sheeted too loose / gust lull). */
  luff: number;
  /** Camber multiplier (gusts fill the sail). */
  power: number;
  /** 0..1, how far the sail is hoisted / unfurled. */
  hoist: number;
  /** Fraction of the original luff gathered along the boom. */
  reef?: number;
}

/**
 * A sail whose cloth is recomputed every frame: chordwise camber, progressive twist,
 * leech flutter and luffing. Corners stay pinned to tack, head and clew.
 */
export class AnimatedSail {
  readonly meshes: THREE.Mesh[] = [];
  readonly geometries: THREE.BufferGeometry[] = [];
  readonly clewPoint = new THREE.Vector3();
  readonly headPoint = new THREE.Vector3();
  readonly brandingMeta: SailBrandingMeta;

  private readonly opts: Required<Omit<SailOptions, 'material'>>;
  private readonly position: THREE.BufferAttribute;
  private readonly luffPt = new THREE.Vector3();
  private readonly leechPt = new THREE.Vector3();
  private readonly chord = new THREE.Vector3();
  private readonly headEff = new THREE.Vector3();
  private readonly depthProfile: Float32Array;
  private readonly normals: THREE.BufferAttribute;
  private readonly reverseNormals: THREE.BufferAttribute | null;

  constructor(options: SailOptions) {
    this.opts = {
      kind: options.kind,
      tack: options.tack.clone(),
      head: options.head.clone(),
      clew: options.clew.clone(),
      camber: options.camber,
      roach: options.roach ?? 0,
      segU: options.segU ?? 20,
      segV: options.segV ?? 24,
      faces: options.faces,
    };
    const { tack, head, clew, roach, segU, segV } = this.opts;
    const cols = segU + 1;
    const count = cols * (segV + 1);
    this.position = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    this.position.setUsage(THREE.DynamicDrawUsage);
    const normalBuffer = () =>
      new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.normals = normalBuffer();
    this.reverseNormals = options.faces === 'branded' ? normalBuffer() : null;
    this.depthProfile = Float32Array.from({ length: cols }, (_, i) =>
      Math.sin(Math.PI * Math.pow(i / segU, 0.85)),
    );

    const stbdPlanar = computeSailPlanarFrame(tack, head, clew, 'starboard');
    const portPlanar = computeSailPlanarFrame(tack, head, clew, 'port');
    this.brandingMeta = { stbdTri: stbdPlanar.triUV, portTri: portPlanar.triUV };

    const restLuff = new THREE.Vector3();
    const restLeech = new THREE.Vector3();
    const restChord = new THREE.Vector3();
    const restPt = new THREE.Vector3();

    const resolveMaterial = (face: 'starboard' | 'port' | 'double'): THREE.Material => {
      if ('starboard' in options.material) {
        return face === 'port' ? options.material.port : options.material.starboard;
      }
      return options.material;
    };

    const makeFace = (face: 'starboard' | 'port' | 'double') => {
      const planar = face === 'port' ? portPlanar : stbdPlanar;
      const uvs: number[] = [];
      const indices: number[] = [];
      for (let iv = 0; iv <= segV; iv++) {
        const v = iv / segV;
        restLuff.lerpVectors(tack, head, v);
        restLeech.lerpVectors(clew, head, v);
        restChord.subVectors(restLeech, restLuff).multiplyScalar(1 + roach * Math.sin(Math.PI * v));
        for (let iu = 0; iu <= segU; iu++) {
          const s = iu / segU;
          restPt.copy(restLuff).addScaledVector(restChord, s);
          const [pu, pv] = planar.toUV(restPt);
          uvs.push(pu, pv);
        }
      }
      for (let iv = 0; iv < segV; iv++) {
        for (let iu = 0; iu < segU; iu++) {
          const a = iv * cols + iu;
          const b = a + 1;
          const c = a + cols;
          const d = c + 1;
          if (face === 'starboard') indices.push(a, c, b, b, c, d);
          else indices.push(a, b, c, b, d, c);
        }
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', this.position);
      geom.setAttribute('normal', face === 'port' ? this.reverseNormals! : this.normals);
      geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      geom.setIndex(indices);
      const mesh = new THREE.Mesh(geom, resolveMaterial(face));
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      this.geometries.push(geom);
      this.meshes.push(mesh);
    };

    if (options.faces === 'branded') {
      makeFace('starboard');
      makeFace('port');
    } else {
      makeFace('double');
    }

    this.update({ time: 0, trim: 0.3, twist: 0.12, lee: -1, flutter: 0, luff: 0, power: 1, hoist: 1 });
  }

  update(f: SailFrame): void {
    const { kind, tack, head, clew, camber, roach, segU, segV } = this.opts;
    const arr = this.position.array as Float32Array;
    const hoist = THREE.MathUtils.clamp(f.hoist, 0.002, 1);
    const lee = f.lee < 0 ? -1 : 1;
    const omega = 15.5;
    const t = f.time;

    const reef = kind === 'boom' ? THREE.MathUtils.clamp(f.reef ?? 0, 0, 0.46) : 0;
    this.headEff.lerpVectors(tack, head, kind === 'boom' ? hoist * (1 - reef) : 1);
    const chordScale = kind === 'stay' ? hoist : 1 - reef;

    let k = 0;
    for (let iv = 0; iv <= segV; iv++) {
      // A slab reef lowers the head and takes up cloth at the foot. Keep the
      // original UVs so the sewn panels and marks retain their scale aloft.
      const clothV = iv / segV;
      const v = Math.max(0, (clothV - reef) / (1 - reef));
      const fold = THREE.MathUtils.smoothstep(reef - clothV, 0, 0.04);
      this.luffPt.lerpVectors(tack, this.headEff, v);
      this.leechPt.lerpVectors(clew, this.headEff, v);
      this.chord
        .subVectors(this.leechPt, this.luffPt)
        .multiplyScalar(chordScale * (1 + roach * Math.sin(Math.PI * Math.max(clothV, reef))));
      this.chord.applyAxisAngle(UP, lee * (f.trim + f.twist * Math.pow(v, 1.25)));
      const chordLen = this.chord.length();

      // Horizontal unit vector perpendicular to the chord, pointing to leeward
      let px = lee * this.chord.z;
      let pz = -lee * this.chord.x;
      const pl = Math.hypot(px, pz) || 1;
      px /= pl;
      pz /= pl;

      const heightProfile =
        kind === 'boom'
          ? (0.45 + 0.55 * THREE.MathUtils.smoothstep(v, 0, 0.22)) * (1 - 0.3 * v)
          : 1 - 0.35 * v;
      const sinV = Math.sin(Math.PI * v);

      for (let iu = 0; iu <= segU; iu++) {
        const s = iu / segU;
        const depth = f.power * camber * chordLen * this.depthProfile[iu] * heightProfile;
        const s2 = s * s;
        const flutter =
          f.flutter *
          sinV *
          (0.03 * s2 * s * Math.sin(omega * t - v * 7.0 + s * 2.0) +
            0.012 * s2 * Math.sin(omega * 1.7 * t + v * 11.0));
        const inv = 1 - s;
        const luffing = f.luff * 0.07 * s * inv * inv * inv * sinV * Math.sin(omega * 1.3 * t + v * 5.0);
        const off =
          depth * (1 - 0.6 * f.luff * inv * inv) +
          flutter +
          luffing +
          fold * (iv % 2 ? 0.047 : -0.047) * Math.sin(Math.PI * s);

        arr[k++] = this.luffPt.x + this.chord.x * s + px * off;
        arr[k++] = this.luffPt.y + this.chord.y * s - 0.1 * Math.max(0, reef - clothV);
        arr[k++] = this.luffPt.z + this.chord.z * s + pz * off;
      }
    }

    const clewIdx = segU * 3;
    this.clewPoint.set(arr[clewIdx], arr[clewIdx + 1], arr[clewIdx + 2]);
    this.headPoint.copy(this.headEff);

    this.position.needsUpdate = true;
    // Tangents of the regular cloth grid give one normal per vertex. The
    // reverse face shares positions and has the exact opposite normal.
    const norm = this.normals.array as Float32Array;
    const stride = (segU + 1) * 3;
    const sign = this.reverseNormals ? 1 : -1;
    for (let y = 0; y < segV; y++) {
      for (let x = 0; x <= segU; x++) {
        const i = y * stride + 3 * x;
        const l = x === 0 ? i : i - 3,
          r = x === segU ? i : i + 3,
          d = y === 0 ? i : i - stride,
          u = i + stride;
        const ax = arr[u] - arr[d],
          ay = arr[u + 1] - arr[d + 1],
          az = arr[u + 2] - arr[d + 2];
        const bx = arr[r] - arr[l],
          by = arr[r + 1] - arr[l + 1],
          bz = arr[r + 2] - arr[l + 2];
        const nx = ay * bz - az * by,
          ny = az * bx - ax * bz,
          nz = ax * by - ay * bx;
        const inv = sign / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        norm[i] = nx * inv;
        norm[i + 1] = ny * inv;
        norm[i + 2] = nz * inv;
      }
    }
    // The top row collapses into the head; borrow the last nonzero tangent.
    norm.copyWithin(segV * stride, (segV - 1) * stride, segV * stride);
    this.normals.needsUpdate = true;
    if (this.reverseNormals) {
      const reverse = this.reverseNormals.array;
      for (let i = 0; i < norm.length; i++) reverse[i] = -norm[i];
      this.reverseNormals.needsUpdate = true;
    }
  }

  set visible(v: boolean) {
    for (const m of this.meshes) m.visible = v;
  }
}
