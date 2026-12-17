import type { begin, StudioInit, StudioRequest, StudioReply, Notify } from './session';
import type { Paint, View } from './scene';
import type { BrandImage } from './surface';

export { orbitControls } from './controls';

async function bitmap(image: BrandImage | null) {
  if (!image) return null;
  // Rasterize SVG in the page first so no private paths or external image
  // references pass to the worker. Constrain large customer files in memory.
  const scale = Math.min(1, 2048 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height);
  return createImageBitmap(canvas);
}
async function encodePaint(paint: Paint) {
  const [logo, genoa] = await Promise.all([bitmap(paint.logo), bitmap(paint.genoa)]);
  return { ...paint, logo, genoa };
}

export function createPlayer(
  el: HTMLCanvasElement,
  init: Omit<StudioInit, 'canvas'>,
  notify: Notify,
  fallback: boolean,
) {
  let worker: Worker | undefined;
  let local: Awaited<ReturnType<typeof begin>> | undefined;
  let active = true,
    prepared = false,
    frames = 0,
    revision = 0;
  let capture: ((file: Blob | null) => void) | undefined;
  let applied = init.paint;
  // A browser can accept a worker and never finish its first WebGL context.
  // Allow the caller to switch to the page renderer instead of waiting forever.
  const startup = window.setTimeout(
    () => {
      if (active && !prepared) fail('Renderer startup timed out');
    },
    fallback ? 22000 : 12000,
  );
  const receive = (event: StudioReply) => {
    if (!active) return;
    if (event.kind === 'prepared') {
      clearTimeout(startup);
      prepared = true;
    }
    if (event.kind === 'frame') frames--;
    if (event.kind === 'capture') {
      capture?.(event.file);
      capture = undefined;
    }
    if (event.kind === 'failed') {
      clearTimeout(startup);
      capture?.(null);
      capture = undefined;
    }
    notify(event);
  };
  function fail(e: unknown) {
    receive({ kind: 'failed', reason: String(e) });
  }
  async function connect() {
    if (
      !fallback &&
      typeof Worker !== 'undefined' &&
      typeof OffscreenCanvas !== 'undefined' &&
      typeof createImageBitmap === 'function' &&
      typeof el.transferControlToOffscreen === 'function'
    ) {
      worker = new Worker(new URL('./render.worker.ts', import.meta.url), {
        type: 'module',
        name: 'Yacht studio',
      });
      worker.onmessage = ({ data }: MessageEvent<StudioReply>) => receive(data);
      worker.onerror = (event) => {
        event.preventDefault();
        fail(event.message);
      };
      const paint = await encodePaint(init.paint);
      if (!active) return;
      const canvas = el.transferControlToOffscreen();
      el.dataset.engine = 'worker';
      const msg: StudioRequest = { kind: 'open', init: { ...init, paint, canvas } };
      worker.postMessage(msg, [canvas, ...[paint.logo, paint.genoa].filter((x): x is ImageBitmap => !!x)]);
    } else {
      el.dataset.engine = 'main';
      const lib = await import('./session');
      if (!active) return;
      let prepared: StudioReply | undefined;
      local = await lib.begin({ ...init, canvas: el }, (msg) => {
        if (msg.kind === 'prepared') prepared = msg;
        else receive(msg);
      });
      if (!active) {
        local.dispose();
        return;
      }
      if (prepared) receive(prepared);
    }
  }
  function send(message: StudioRequest, transfer: Transferable[] = []) {
    if (!active) return;
    try {
      if (worker) worker.postMessage(message, transfer);
      else local?.send(message);
    } catch (e) {
      fail(e);
    }
  }
  async function repaint(next: Paint) {
    if (!prepared) return;
    if (
      applied.name === next.name &&
      applied.options === next.options &&
      applied.logo === next.logo &&
      applied.genoa === next.genoa &&
      applied.swatch === next.swatch
    )
      return;
    const token = ++revision;
    if (worker) {
      const paint = await encodePaint(next);
      if (!active || token !== revision) {
        paint.logo?.close();
        paint.genoa?.close();
        return;
      }
      send(
        { kind: 'paint', paint },
        [paint.logo, paint.genoa].filter((x): x is ImageBitmap => !!x),
      );
    } else send({ kind: 'paint', paint: next });
    applied = next;
  }
  function snapshot(view: View, pdf: boolean) {
    return new Promise<Blob>((resolve, reject) => {
      if (!active || capture) {
        reject(Error('Renderer busy'));
        return;
      }
      capture = (file) => (file ? resolve(file) : reject(Error('Image capture failed')));
      send({ kind: 'capture', view, pdf });
    });
  }
  function dispose() {
    active = false;
    clearTimeout(startup);
    capture?.(null);
    worker?.terminate();
    local?.dispose();
  }
  // Start after React has attached the controls. A transferred canvas can
  // only be claimed once, so ignore immediately superseded mounts.
  queueMicrotask(() => {
    if (active) void connect().catch(fail);
  });
  return {
    dispose,
    send,
    snapshot,
    repaint,
    // Two in flight overlaps a render with presentation of the preceding
    // image. The software renderer acknowledges frames only after a fence.
    get saturated() {
      return frames >= 2;
    },
    frame(view: View) {
      frames++;
      send({ kind: 'frame', view });
    },
  };
}
