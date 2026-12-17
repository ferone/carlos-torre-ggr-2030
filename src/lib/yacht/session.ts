import * as THREE from 'three';
import { createScene, type Paint, type View } from './scene';
import type { Surface } from './surface';
import type { YachtModelId } from './types';
import { CAMERA_PRESETS } from './cameras';

export type StudioInit = {
  canvas: Surface;
  model: YachtModelId;
  paint: Paint;
  highQuality: boolean;
};

export type StudioRequest =
  | { kind: 'open'; init: StudioInit }
  | { kind: 'resize'; width: number; height: number }
  | { kind: 'paint'; paint: Paint }
  | { kind: 'frame'; view: View }
  | { kind: 'focus'; x: number; y: number }
  | { kind: 'capture'; view: View; pdf: boolean };

export type StudioReply =
  | { kind: 'prepared'; maxSize: number; software: boolean }
  | { kind: 'size'; width: number; height: number }
  | { kind: 'frame'; speed: number; heel: number }
  | { kind: 'focus'; x: number; y: number; z: number }
  | { kind: 'capture'; file: Blob | null }
  | { kind: 'failed'; reason: string };

export type Notify = (reply: StudioReply) => void;

/** One implementation serves the GPU worker and browsers without transferable canvases. */
export async function begin({ canvas, model, paint, highQuality }: StudioInit, notify: Notify) {
  // Choose the context before allocating its multisample buffer. A software
  // adapter can spend longer resolving 4x MSAA than shading the entire hull.
  let software = false;
  if (typeof OffscreenCanvas !== 'undefined') {
    const probe = new OffscreenCanvas(2, 2).getContext('webgl2', { powerPreference: 'high-performance' });
    const info = probe?.getExtension('WEBGL_debug_renderer_info');
    if (probe && info)
      software = /swiftshader|llvmpipe|software renderer|basic render driver/i.test(
        probe.getParameter(info.UNMASKED_RENDERER_WEBGL),
      );
    probe?.getExtension('WEBGL_lose_context')?.loseContext();
  }
  const engine = createScene(canvas, model, paint, highQuality && !software);
  const gl = engine.renderer.getContext();
  const maxSize = Math.min(
    gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number,
    engine.renderer.capabilities.maxTextureSize,
    ...(gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array),
  );
  const raycaster = new THREE.Raycaster();
  const gpu = gl as WebGL2RenderingContext;
  let active = true;
  let first = true,
    lift = 0;
  let previous = paint;
  const lost = (event: Event) => {
    event.preventDefault();
    notify({ kind: 'failed', reason: 'Context lost' });
  };
  canvas.addEventListener('webglcontextlost', lost);
  await engine.prepare();
  notify({ kind: 'prepared', maxSize, software });

  function release(p: Paint) {
    for (const image of [p.logo, p.genoa]) if (image && 'close' in image) image.close();
  }
  function capture(view: View, pdf: boolean) {
    const w = canvas.width,
      h = canvas.height;
    const type = pdf ? 'image/jpeg' : 'image/png';
    try {
      const width = Math.min(maxSize, pdf ? 3072 : 3840);
      engine.resize(width, Math.round((width * 9) / 16));
      if (pdf)
        engine.renderProposal({
          ...view,
          delta: 0,
          orbit: CAMERA_PRESETS.hero,
          progress: 1,
          explode: 0,
          cut: 0,
        });
      else engine.render({ ...view, delta: 0 });
      const done = (file: Blob | null) => notify({ kind: 'capture', file });
      if ('convertToBlob' in canvas)
        void canvas.convertToBlob({ type, quality: 0.96 }).then(done, () => done(null));
      else canvas.toBlob(done, type, 0.96);
    } catch {
      notify({ kind: 'capture', file: null });
    } finally {
      engine.resize(w, h);
      engine.render({ ...view, delta: 0 });
    }
  }
  function send(request: StudioRequest) {
    switch (request.kind) {
      case 'resize': {
        engine.resize(request.width, request.height);
        notify({ kind: 'size', width: gl.drawingBufferWidth, height: gl.drawingBufferHeight });
        break;
      }
      case 'paint':
        engine.repaint(request.paint);
        release(previous);
        previous = request.paint;
        break;
      case 'frame': {
        const meter = engine.render(request.view);
        lift = meter.lift;
        if (first) {
          first = false;
          if (gl.getError() !== gl.NO_ERROR) throw Error('Could not render first frame');
        }
        const done = () => notify({ kind: 'frame', speed: meter.speed, heel: meter.heel });
        // CPU rasterizers can queue several expensive frames and present only
        // the last one. Apply backpressure until the preceding frame is complete.
        const fence = software && gpu.fenceSync(gpu.SYNC_GPU_COMMANDS_COMPLETE, 0);
        if (fence) {
          gpu.flush();
          const start = performance.now();
          const wait = () => {
            if (
              active &&
              performance.now() - start < 140 &&
              gpu.clientWaitSync(fence, 0, 0) === gpu.TIMEOUT_EXPIRED
            ) {
              setTimeout(wait, 3);
            } else {
              gpu.deleteSync(fence);
              if (active) done();
            }
          };
          setTimeout(wait, 4);
        } else done();
        break;
      }
      case 'focus': {
        raycaster.setFromCamera(new THREE.Vector2(request.x, request.y), engine.camera);
        const hit = raycaster.intersectObjects(engine.yacht.children, true).find(({ object }) => {
          for (let node: THREE.Object3D | null = object; node; node = node.parent)
            if (!node.visible) return false;
          return true;
        });
        if (hit) notify({ kind: 'focus', x: hit.point.x, y: hit.point.y - lift, z: hit.point.z });
        break;
      }
      case 'capture':
        capture(request.view, request.pdf);
        break;
    }
  }
  function dispose() {
    active = false;
    canvas.removeEventListener('webglcontextlost', lost);
    release(previous);
    engine.dispose();
  }
  return { send, dispose };
}
