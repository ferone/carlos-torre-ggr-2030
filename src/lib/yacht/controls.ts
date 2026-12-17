import * as THREE from 'three';
import type { Orbit } from './timeline';

export function orbitControls(
  domEl: HTMLCanvasElement,
  camera: THREE.Camera,
  yachtGroup: THREE.Group,
  orbit: Orbit,
  lift: () => number,
  zoomEnabled: () => boolean,
) {
  let dragMode: 'none' | 'orbit' | 'pan' = 'none';
  let prevX = 0;
  let prevY = 0;
  let pinchDist = 0;
  const activeTouches = new Map<number, { x: number; y: number }>();

  const raycaster = new THREE.Raycaster();

  const onContextMenu = (e: MouseEvent) => e.preventDefault();

  const onPointerDown = (e: PointerEvent) => {
    activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activeTouches.size === 2) {
      const pts = [...activeTouches.values()];
      pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      dragMode = 'none';
      return;
    }
    prevX = e.clientX;
    prevY = e.clientY;
    dragMode = e.button === 2 || e.shiftKey ? 'pan' : 'orbit';
    domEl.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: PointerEvent) => {
    if (activeTouches.has(e.pointerId)) {
      activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (activeTouches.size === 2) {
      const pts = [...activeTouches.values()];
      const nextDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (pinchDist > 0) {
        const delta = (pinchDist - nextDist) * 0.04;
        orbit.radius = THREE.MathUtils.clamp(orbit.radius + delta, 1.45, 42);
      }
      pinchDist = nextDist;
      return;
    }
    if (dragMode === 'none' || !activeTouches.has(e.pointerId)) return;

    const dx = e.clientX - prevX;
    const dy = e.clientY - prevY;
    prevX = e.clientX;
    prevY = e.clientY;

    if (dragMode === 'pan') {
      const panScale = Math.max(0.003, orbit.radius * 0.0012);
      const forward = new THREE.Vector3();
      camera.getWorldDirection(forward);
      const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
      const up = camera.up.clone().normalize();
      orbit.targetX = THREE.MathUtils.clamp(
        orbit.targetX - right.x * dx * panScale + up.x * dy * panScale,
        -6.5,
        7.0,
      );
      orbit.targetY = THREE.MathUtils.clamp(
        orbit.targetY - right.y * dx * panScale + up.y * dy * panScale,
        -1.2,
        12.0,
      );
      orbit.targetZ = THREE.MathUtils.clamp(orbit.targetZ - right.z * dx * panScale, -3.0, 3.0);
    } else {
      const rotSpeed = THREE.MathUtils.clamp(0.003 + orbit.radius * 0.00025, 0.0035, 0.0085);
      orbit.theta -= dx * rotSpeed;
      orbit.phi = THREE.MathUtils.clamp(orbit.phi - dy * rotSpeed * 0.85, 0.22, 1.84);
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    activeTouches.delete(e.pointerId);
    if (activeTouches.size < 2) pinchDist = 0;
    dragMode = 'none';
    if (domEl.hasPointerCapture(e.pointerId)) {
      domEl.releasePointerCapture(e.pointerId);
    }
  };

  const onWheel = (e: WheelEvent) => {
    if (!zoomEnabled()) return;
    e.preventDefault();
    const step = e.deltaY * Math.max(0.0022, orbit.radius * 0.00055);
    orbit.radius = THREE.MathUtils.clamp(orbit.radius + step, 1.45, 42);
  };

  const onDoubleClick = (e: MouseEvent) => {
    const rect = domEl.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
    );
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(yachtGroup.children, true).filter(({ object }) => {
      for (let node: THREE.Object3D | null = object; node; node = node.parent)
        if (!node.visible) return false;
      return true;
    });
    if (hits.length > 0) {
      const pt = hits[0].point;
      orbit.targetX = THREE.MathUtils.clamp(pt.x, -6.5, 7.0);
      orbit.targetY = THREE.MathUtils.clamp(pt.y - lift(), -1.2, 12.0);
      orbit.targetZ = THREE.MathUtils.clamp(pt.z, -2.5, 2.5);
      orbit.radius = Math.max(1.85, Math.min(orbit.radius * 0.42, 3.6));
    }
  };

  domEl.addEventListener('contextmenu', onContextMenu);
  domEl.addEventListener('pointerdown', onPointerDown);
  domEl.addEventListener('pointermove', onPointerMove);
  domEl.addEventListener('pointerup', onPointerUp);
  domEl.addEventListener('pointercancel', onPointerUp);
  domEl.addEventListener('wheel', onWheel, { passive: false });
  domEl.addEventListener('dblclick', onDoubleClick);

  return () => {
    domEl.removeEventListener('contextmenu', onContextMenu);
    domEl.removeEventListener('pointerdown', onPointerDown);
    domEl.removeEventListener('pointermove', onPointerMove);
    domEl.removeEventListener('pointerup', onPointerUp);
    domEl.removeEventListener('pointercancel', onPointerUp);
    domEl.removeEventListener('wheel', onWheel);
    domEl.removeEventListener('dblclick', onDoubleClick);
  };
}
