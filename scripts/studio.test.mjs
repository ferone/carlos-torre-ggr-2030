// Browser checks of live render size, worker fallback, focus, camera, model changes and exports.
// Run against either dev or production builds. No network calls to sponsors or payment providers.
import { browser } from './chrome.mjs';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { PDFDocument } from 'pdf-lib';

const host = (process.argv[2] ?? 'http://localhost:5173').replace(/\/$/, '');
const b = await browser();
const dir = '.local-work/studio-checks';
mkdirSync(dir, { recursive: true });
try {
  for (const fallback of [false, true]) {
    const p = await b.newPage({ viewport: { width: 1440, height: 910 }, deviceScaleFactor: 1.5 });
    p.setDefaultTimeout(25000);
    const errors = [];
    const films = [];
    p.on('request', (r) => {
      if (new URL(r.url()).pathname.endsWith('.mp4')) films.push(r.url());
    });
    p.on('pageerror', (e) => errors.push(String(e)));
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 200));
    });
    if (fallback)
      await p.addInitScript(() => {
        HTMLCanvasElement.prototype.transferControlToOffscreen = undefined;
      });
    if (!fallback)
      await p.addInitScript(() => {
        window.studioFrames = 0;
        const W = window.Worker;
        window.Worker = class extends W {
          constructor(...args) {
            super(...args);
            if (args[1]?.name === 'Yacht studio')
              this.addEventListener('message', ({ data }) => {
                if (data.kind === 'frame') window.studioFrames++;
              });
          }
        };
      });
    const label = fallback ? 'classic' : 'worker';
    await p.goto(host + '/?studio=4k#yacht-studio', { waitUntil: 'domcontentloaded', timeout: 60000 });
    const canvas = p.locator('.viewport canvas'),
      quality = p.locator('.render-mode select');
    const loaded = async () =>
      await p.waitForFunction(
        () =>
          document.querySelector('.viewport canvas') &&
          !document.querySelector('.no-webgl,.studio-poster') &&
          document.querySelector('.render-mode span')?.textContent,
      );
    await loaded();
    assert.equal((await canvas.getAttribute('data-engine')) === 'worker', !fallback);
    const checkSize = async (edge) => {
      await p.waitForFunction(
        (size) =>
          Math.max(...document.querySelector('.render-mode span').textContent.split(' × ').map(Number)) ===
          size,
        edge,
      );
      await p.waitForFunction((size) => {
        const el = document.querySelector('.viewport canvas');
        return Math.max(el.width, el.height) === size;
      }, edge);
    };
    await checkSize(3840);
    for (const [name, edge] of Object.entries({
      basic: 640,
      eco: 960,
      hd: 1280,
      fullhd: 1920,
      high: 2560,
      ultra: 3840,
    })) {
      await quality.selectOption(name);
      await checkSize(edge);
    }
    await quality.selectOption('eco');
    await p.locator('.full-model').selectOption('endurance-35');
    await loaded();
    assert.equal(await canvas.getAttribute('aria-label'), 'Endurance 35 3D');
    await checkSize(960);
    await p.locator('.view-toolbar select').last().selectOption('storm');
    await p.waitForTimeout(1100);
    await p.screenshot({ path: dir + '/' + label + '-storm.jpg', quality: 94 });
    await p.locator('.view-toolbar select').first().selectOption('cockpit');
    await p.waitForTimeout(650);
    await canvas.dblclick({ position: { x: 745, y: 402 } });
    await p.waitForTimeout(500);
    assert.deepEqual(films, [], 'Studio links and yacht changes must not load a movie behind the viewer');
    await p.locator('.view-buttons button').last().click();
    await p.locator('.studio-grid').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    for (const i of [0, 1, 0]) await p.locator('.studio .split-heading button').nth(i).click();
    await loaded();
    assert.equal(await canvas.getAttribute('aria-label'), 'Cape George 36 3D');
    await p.locator('.samples button').first().click();
    await p.locator('.view-toolbar select').last().selectOption('daylight');
    await p.waitForTimeout(700);
    await p.locator('.viewer-help button').last().click();
    await p.waitForTimeout(500);
    const capture = async () => await canvas.screenshot({ type: 'png' });
    const pause = await capture();
    await p.waitForTimeout(420);
    assert.ok(pause.equals(await capture()), 'Motion pause should freeze the sea as well as the yacht');
    await canvas.press('ArrowRight');
    await p.waitForTimeout(410);
    assert.ok(!pause.equals(await capture()), 'Camera must still move while motion is paused');
    for (const [i, ext] of ['png', 'pdf'].entries()) {
      const fileReady = p.waitForEvent('download', {
        timeout: ext === 'pdf' && host.startsWith('https:') ? 60000 : 25000,
      });
      await p.locator('.studio-exports button').nth(i).click();
      const f = await fileReady;
      const path = dir + '/' + label + '.' + ext;
      await f.saveAs(path);
      const file = readFileSync(path);
      if (i === 0) assert.deepEqual([file.readUInt32BE(16), file.readUInt32BE(20)], [3840, 2160]);
      else assert.equal((await PDFDocument.load(file)).getPageCount(), 16);
    }
    assert.equal(new URL(p.url()).searchParams.has('studio'), false);
    await p.reload({ waitUntil: 'domcontentloaded' });
    await p.locator('#yacht-studio').evaluate((el) => el.scrollIntoView({ behavior: 'instant' }));
    await loaded();
    assert.equal(await quality.inputValue(), 'eco');
    await checkSize(960);
    await quality.selectOption('auto');
    await p.waitForTimeout(250);
    if (!fallback) {
      const quiet = async () => {
        await p.waitForTimeout(400);
        const frames = await p.evaluate(() => window.studioFrames);
        await p.waitForTimeout(500);
        assert.equal(
          await p.evaluate(() => window.studioFrames),
          frames,
          'Studio should stop behind a dialog or offscreen',
        );
        return frames;
      };
      await p.locator('.customizer .action.primary').click();
      await p.waitForSelector('.support-modal[open]');
      const before = await quiet();
      assert.ok(before > 0, 'Frame probe must see active rendering before the dialog opens');
      await p.keyboard.press('Escape');
      await p.waitForFunction((count) => window.studioFrames > count + 2, before);
      await p.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
      const stopped = await quiet();
      await canvas.scrollIntoViewIfNeeded();
      await p.waitForFunction((count) => window.studioFrames > count + 2, stopped);
      await p.goto(host + '/?studio=lite&boat=endurance#yacht-studio');
      await loaded();
      await checkSize(640);
      assert.equal(await canvas.getAttribute('aria-label'), 'Endurance 35 3D');
      await p.keyboard.press('Escape');
      await p.locator('.studio-stage.full').waitFor({ state: 'detached' });
    }
    assert.deepEqual(errors, []);
    console.log(label, 'OK. Manual resolutions, 2 models, motion, exports, persistence.');
    await p.close();
  }
  const noGL = await b.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true });
  await noGL.addInitScript(() => {
    HTMLCanvasElement.prototype.transferControlToOffscreen = undefined;
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      return name === 'webgl2' ? null : context.call(this, name, ...args);
    };
  });
  await noGL.goto(host + '/?studio=lite#yacht-studio', { waitUntil: 'domcontentloaded' });
  await noGL.locator('.no-webgl .view-buttons button').tap();
  await noGL.locator('.studio-stage.full').waitFor({ state: 'detached' });
  assert.equal(await noGL.locator('header[inert]').count(), 0);
  await noGL.close();
  console.log('No WebGL. Fullscreen fallback can be dismissed by touch.');
} finally {
  await b.close();
}
