// Run from the repository root. Renders each frame of the real 3D assembly,
// independent of the display refresh rate. Requires Chrome and FFmpeg.
import { createServer } from 'vite';
import { spawn, execFileSync } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, writeFileSync } from 'node:fs';
import { browser } from './chrome.mjs';
import { indexFilm } from './index-film.mjs';
const preview = process.argv.includes('--preview');
const stills = process.argv.includes('--stills');
const ketch = process.argv.includes('--ketch');
const w = preview ? 960 : stills ? 2880 : 3840;
const id = ketch ? 'endurance' : 'george';
const base = 'public/video/assembly-' + id;
const master = '.local-work/assembly-' + id + '-4k-master.mp4';
const transcode = (...args) =>
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...args], { windowsHide: true, stdio: 'inherit' });
function publish() {
  mkdirSync('public/video', { recursive: true });
  // The UHD stream is offered on request. The scroll film defaults to
  // a smaller, short-GOP stream that responds to frequent random seeks.
  for (const [suffix, width, crf, rate, group] of [
    ['-4k', 3840, 20, 10400, 45],
    ['', 1920, 20, 3900, 15],
    ['-small', 1024, 22, 1450, 12],
  ]) {
    console.log('Encoding', id, width);
    transcode(
      '-i',
      master,
      '-vf',
      'scale=' + width + ':-2:flags=lanczos',
      '-an',
      '-c:v',
      'libx264',
      '-preset',
      width === 3840 ? 'medium' : 'slow',
      '-crf',
      String(crf),
      '-maxrate',
      rate + 'k',
      '-bufsize',
      Math.round(rate * 1.5) + 'k',
      '-g',
      String(group),
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      base + suffix + '.mp4',
    );
    indexFilm(base + suffix + '.mp4');
  }
  // Keep the loading still smaller than the worker needed to replace it.
  transcode(
    '-ss',
    '33',
    '-i',
    master,
    '-frames:v',
    '1',
    '-vf',
    'scale=960:540:flags=lanczos',
    '-c:v',
    'libwebp',
    '-quality',
    '73',
    base + '-loading.webp',
  );
  for (const second of [2, 9, 15, 20, 27, 33]) {
    transcode(
      '-ss',
      String(second),
      '-i',
      master,
      '-frames:v',
      '1',
      '-vf',
      'scale=1920:1080:flags=lanczos',
      '-c:v',
      'libwebp',
      '-quality',
      '87',
      base + '-' + second + '.webp',
    );
  }
}
if (process.argv.includes('--encode-only')) {
  publish();
  process.exit(0);
}
const fps = 30;
const server = await createServer({
  configFile: false,
  server: { host: '127.0.0.1', port: 5428, hmr: false, watch: null },
  optimizeDeps: { include: ['three'] },
});
await server.listen();
const chrome = await browser();
const page = await chrome.newPage({ viewport: { width: w, height: (w * 9) / 16 } });
page.on('console', (m) => {
  if (m.type() !== 'debug') console.log(m.text().substring(0, 1000));
});
page.on('pageerror', console.error);
const dir = '.local-work/review/';
mkdirSync(dir, { recursive: true });
try {
  await page.route('**/movie', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!DOCTYPE html><body style="margin:0"><canvas></canvas></body>',
    }),
  );
  await page.goto(server.resolvedUrls.local[0] + 'movie');
  await page.evaluate(
    async ({ w, ketch, fps }) => {
      const { createScene } = await import('/src/lib/yacht/scene.ts');
      const { filmShot } = await import('/src/lib/yacht/timeline.ts');
      const { DEFAULT_LOGO_OPTIONS } = await import('/src/lib/yacht/types.ts');
      const canvas = document.querySelector('canvas');
      const scene = createScene(
        canvas,
        ketch ? 'endurance-35' : 'cape-george-36',
        {
          name: 'Carlos Torre',
          swatch: { hex: '#113454', cove: '#efaf59' },
          logo: null,
          genoa: null,
          options: DEFAULT_LOGO_OPTIONS,
          basque: false,
        },
        true,
        true,
      );
      const gl = scene.renderer.getContext(),
        ext = gl.getExtension('WEBGL_debug_renderer_info');
      if (ext) console.log(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL));
      scene.resize(w, (w * 9) / 16);
      let time = 0;
      window.frame = (t, { mood = 'dawn', pose, cut = 0, steps = 1 } = {}) => {
        const view = {
          orbit: pose ?? filmShot(t),
          progress: t / 35,
          explode: 0,
          cut,
          mood,
          time: t,
          delta: 1 / fps,
        };
        for (let j = 0; j < steps; j++)
          scene.render({ ...view, time: t + (j - steps + 1) / fps, delta: steps > 1 ? 0.09 : 1 / fps });
        if (t === 0 || Math.floor(t) > time + 4) {
          time = Math.floor(t);
          const info = scene.renderer.info.render;
          console.log(time + 's / ' + info.calls + ' draws / ' + info.triangles + ' triangles');
        }
        return canvas.toDataURL('image/jpeg', 0.965).split(',')[1];
      };
    },
    { w, ketch, fps },
  );
  const get = async (t, options) =>
    Buffer.from(await page.evaluate(([t, opts]) => window.frame(t, opts), [t, options]), 'base64');
  if (stills) {
    const pose = (theta, phi, radius, targetY, targetX = 0) => ({
      theta,
      phi,
      radius,
      targetX,
      targetY,
      targetZ: 0,
    });
    mkdirSync('public/images/yachts', { recursive: true });
    const views = {
      profile: ['drydock', pose(0.001, 1.52, 25.3, 6.65)],
      hull: ['drydock', pose(0.001, 1.55, 11.8, 0.4)],
      interior: ['drydock', pose(0.23, 1.13, 8.35, 0.49), 1],
      dawn: ['dawn', pose(0.47, 1.71, 21.2, 5.1)],
      sunset: ['sunset', pose(0.52, 1.64, 12, 2.4)],
      sea: ['daylight', pose(0.5, 1.67, 25.6, 6.75)],
      storm: ['storm', pose(-0.65, 1.58, 13, 2.2)],
      deck: ['drydock', pose(-0.64, 0.62, 9, 0.78)],
      cockpit: ['daylight', pose(-0.92, 1.02, 3.95, 1.16, -2.85)],
      lights: ['sunset', pose(0.35, 1.26, 6.65, 1.06, 0)],
    };
    for (const [name, [mood, pose, cut]] of Object.entries(views)) {
      const file = id + '-' + name + '.jpg';
      writeFileSync(dir + file, await get(35, { mood, pose, cut, steps: 18 }));
      if ((ketch ? ['profile', 'interior', 'storm'] : ['profile', 'sea', 'deck', 'dawn']).includes(name)) {
        transcode(
          '-i',
          dir + file,
          '-vf',
          'scale=1920:1080:flags=lanczos',
          '-c:v',
          'mjpeg',
          '-q:v',
          '3',
          '-update',
          '1',
          '-frames:v',
          '1',
          'public/images/yachts/' + file,
        );
      }
    }
  } else if (preview) {
    for (const t of [0, 2, 4, 6, 8, 9, 11, 13, 15, 17, 19, 21, 23, 25, 27, 29, 30, 32, 34.9]) {
      writeFileSync(dir + id + '-' + t + '.jpg', await get(t));
    }
  } else {
    const out = master;
    const encoder = spawn(
      'ffmpeg',
      [
        '-hide_banner',
        '-loglevel',
        'error',
        '-y',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-c:v',
        'mjpeg',
        '-i',
        'pipe:0',
        '-an',
        '-c:v',
        'libx264',
        '-preset',
        'fast',
        '-crf',
        '17',
        '-pix_fmt',
        'yuv420p',
        '-g',
        '30',
        '-keyint_min',
        '30',
        '-sc_threshold',
        '0',
        '-movflags',
        '+faststart',
        out,
      ],
      { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] },
    );
    const finished = once(encoder, 'exit');
    try {
      for (let i = 0; i < 35 * fps; i++) {
        const frame = await get(i / fps);
        if (!encoder.stdin.write(frame)) await once(encoder.stdin, 'drain');
      }
    } finally {
      encoder.stdin.end();
    }
    const [exit] = await finished;
    if (exit !== 0) throw new Error('Film encode failed');
  }
} finally {
  await chrome.close();
  await server.close();
}

if (!stills && !preview) publish();
