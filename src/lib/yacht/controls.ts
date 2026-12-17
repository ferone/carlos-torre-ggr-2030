const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(x, lo));
import type { Orbit } from './timeline';

export function orbitControls(
  domEl: HTMLCanvasElement,
  orbit: Orbit,
  focus: (x: number, y: number) => void,
  interactive: (value: boolean) => void,
  zoomEnabled: () => boolean,
) {
  let dragMode: 'none' | 'orbit' | 'pan' = 'none';
  let prevX = 0;
  let prevY = 0;
  let pinchDist = 0;
  const activeTouches = new Map<number, { x: number; y: number }>();

  const onContextMenu = (e: MouseEvent) => e.preventDefault();

  const onPointerDown = (e: PointerEvent) => {
    interactive(true);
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
        orbit.radius = clamp(orbit.radius + delta, 1.45, 42);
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
      // Right and up vectors of the spherical orbit, in world coordinates.
      const ct = Math.cos(orbit.theta),
        st = Math.sin(orbit.theta),
        cp = Math.cos(orbit.phi);
      orbit.targetX = clamp(orbit.targetX + (-ct * dx - st * cp * dy) * panScale, -6.5, 7);
      orbit.targetY = clamp(orbit.targetY + Math.sin(orbit.phi) * dy * panScale, -1.2, 12);
      orbit.targetZ = clamp(orbit.targetZ + (st * dx - ct * cp * dy) * panScale, -3, 3);
    } else {
      const rotSpeed = clamp(0.003 + orbit.radius * 0.00025, 0.0035, 0.0085);
      orbit.theta -= dx * rotSpeed;
      orbit.phi = clamp(orbit.phi - dy * rotSpeed * 0.85, 0.22, 1.84);
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    activeTouches.delete(e.pointerId);
    if (!activeTouches.size) interactive(false);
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
    orbit.radius = clamp(orbit.radius + step, 1.45, 42);
  };

  const onDoubleClick = (e: MouseEvent) => {
    const rect = domEl.getBoundingClientRect();
    focus(
      ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
    );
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
