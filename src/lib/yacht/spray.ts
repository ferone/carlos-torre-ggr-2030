import { surface, type Ink } from './surface';
import * as THREE from 'three';

function createSoftDotTexture(): THREE.CanvasTexture {
  const c = surface();
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d') as Ink;
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Bow spray thrown up when the yacht punches into a sea. Simulated in scene space
 * (the yacht stays at the origin; air and water stream aft past it).
 */
export class SprayParticles {
  readonly points: THREE.Points;
  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.PointsMaterial;
  private readonly texture: THREE.CanvasTexture;
  private readonly pos: Float32Array;
  private readonly col: Float32Array;
  private readonly vel: Float32Array;
  private readonly life: Float32Array;
  private readonly maxLife: Float32Array;
  private readonly count: number;
  private cursor = 0;
  private alive = 0;

  constructor(
    count = 520,
    private readonly random = Math.random,
  ) {
    this.count = count;
    this.pos = new Float32Array(count * 3);
    this.col = new Float32Array(count * 4);
    this.vel = new Float32Array(count * 3);
    this.life = new Float32Array(count);
    this.maxLife = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      this.pos[i * 3 + 1] = -100;
      this.col[i * 4] = 0.93;
      this.col[i * 4 + 1] = 0.96;
      this.col[i * 4 + 2] = 0.99;
    }
    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage),
    );
    this.geometry.setAttribute(
      'color',
      new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage),
    );
    this.texture = createSoftDotTexture();
    this.material = new THREE.PointsMaterial({
      size: 0.115,
      map: this.texture,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
    this.points.visible = false;
  }

  emit(origin: THREE.Vector3, velocity: THREE.Vector3, jitter: number): void {
    this.points.visible = true;
    const i = this.cursor;
    this.cursor = (this.cursor + 1) % this.count;
    const r = () => (this.random() * 2 - 1) * jitter;
    this.pos[i * 3] = origin.x + r() * 0.15;
    this.pos[i * 3 + 1] = origin.y + this.random() * 0.1;
    this.pos[i * 3 + 2] = origin.z + r() * 0.15;
    this.vel[i * 3] = velocity.x + r();
    this.vel[i * 3 + 1] = velocity.y + r() * 0.8;
    this.vel[i * 3 + 2] = velocity.z + r();
    const l = 0.9 + this.random() * 0.9;
    this.life[i] = l;
    this.maxLife[i] = l;
  }

  /** air = wind velocity relative to the yacht (m/s), killY = level below which drops vanish. */
  update(dt: number, air: THREE.Vector3, killY: number): void {
    if (!this.points.visible) return;
    const drag = Math.min(1, dt * 1.6);
    let alive = 0;
    for (let i = 0; i < this.count; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const k = i * 3;
      this.vel[k] += (air.x - this.vel[k]) * drag;
      this.vel[k + 1] += -9.81 * dt + (air.y - this.vel[k + 1]) * drag * 0.15;
      this.vel[k + 2] += (air.z - this.vel[k + 2]) * drag;
      this.pos[k] += this.vel[k] * dt;
      this.pos[k + 1] += this.vel[k + 1] * dt;
      this.pos[k + 2] += this.vel[k + 2] * dt;
      if (this.life[i] <= 0 || this.pos[k + 1] < killY) {
        this.life[i] = 0;
        this.pos[k + 1] = -100;
        this.col[i * 4 + 3] = 0;
        continue;
      }
      alive++;
      const t = this.life[i] / this.maxLife[i];
      this.col[i * 4 + 3] = Math.min(1, t * 1.6) * 0.8;
    }
    if (alive > 0 || this.alive > 0) {
      this.geometry.attributes.position.needsUpdate = true;
      this.geometry.attributes.color.needsUpdate = true;
    }
    this.alive = alive;
    this.points.visible = alive > 0;
  }

  dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
    this.texture.dispose();
  }
}
