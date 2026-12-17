// Confirm that the inline film and the full player really change encoded streams.
// Check both media state and CSS size. A hidden poster can otherwise mask decoder errors.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { browser } from './chrome.mjs';

const origin = (process.argv[2] ?? 'http://localhost:5173').replace(/\/$/, '');
const b = await browser();
const dir = '.local-work/film-checks';
mkdirSync(dir, { recursive: true });
try {
  for (const mobile of [false, true]) {
    const p = await b.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    });
    const label = mobile ? 'phone' : 'desktop';
    p.setDefaultTimeout(35000);
    const errors = [];
    p.on('pageerror', (e) => errors.push(String(e)));
    const videos = new Set();
    p.on('request', (r) => {
      if (r.url().includes('assembly-') && new URL(r.url()).pathname.endsWith('.mp4')) videos.add(r.url());
    });
    await p.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
    const ready = async (base, width) =>
      await p.waitForFunction(
        ([selector, size]) => {
          const v = document.querySelector(selector + ' video');
          return (
            v && v.readyState >= 2 && v.videoWidth === size && v.videoHeight === (size * 9) / 16 && !v.seeking
          );
        },
        [base, width],
      );
    const inline = '.film-stage';
    const modal = '.film-dialog';
    const defaultSize = mobile ? 1024 : 1920;
    await p.waitForSelector('.play-hero');
    assert.equal(videos.size, 0, 'No movie should start loading on the hero');
    await p.locator('.play-hero').click();
    await ready(modal, defaultSize);
    const choice = p.locator(modal + ' .film-quality');
    await p.locator(modal + ' video').evaluate((v) => {
      v.pause();
      v.currentTime = 16.5;
    });
    await ready(modal, defaultSize);
    await choice.selectOption('-4k');
    await ready(modal, 3840);
    const state = await p.locator(modal + ' video').evaluate((v) => [v.paused, v.currentTime]);
    assert.ok(state[0] && Math.abs(state[1] - 16.5) < 0.2, 'Preserve paused dialog, ' + state);
    await p.locator(modal + ' .close').click();
    await p.locator('#boat-build').evaluate((s) => s.scrollIntoView({ behavior: 'instant' }));
    await ready(inline, defaultSize);
    const play = p.locator('.playbar button').first();
    const quality = p.locator(inline + ' .film-quality');
    const clip = p.locator(inline + ' video');
    assert.equal(await clip.evaluate((v) => v.currentTime), 0, 'No initial byte-range jump');
    if (!mobile) {
      // Moving through the scroll film should reach the precise frame after a fast fling.
      await p.locator('#boat-build').evaluate((s) => {
        for (const fraction of [0.2, 0.9, 0.45]) {
          const top =
            window.scrollY + s.getBoundingClientRect().top + fraction * (s.offsetHeight - innerHeight);
          window.scrollTo({ top, behavior: 'instant' });
        }
      });
      await p.waitForFunction(() => {
        const v = document.querySelector('.film-stage video');
        return v && !v.seeking && Math.abs(v.currentTime - (2 + 32.94 * 0.45)) < 0.1;
      });
      await p.locator('.film-stage img').waitFor({ state: 'detached' });
    }
    assert.equal(await clip.getAttribute('data-delivery'), 'ranges');
    await p.locator('.chapters button').last().click();
    await p.waitForFunction(() => document.querySelector('.film-stage video').currentTime > 29.5);
    await quality.selectOption('-4k');
    await ready(inline, 3840);
    const time = await clip.evaluate((v) => v.currentTime);
    assert.ok(time > 29.5);
    await p.locator(inline + ' img').waitFor({ state: 'detached' });
    const box = await clip.boundingBox();
    assert.ok(
      box.width > 300 && box.height > 160 && Math.abs(box.width / box.height - 16 / 9) < 0.01,
      'Video layout: ' + JSON.stringify(box),
    );
    await p.screenshot({ path: dir + '/' + label + '.jpg', quality: 94 });
    await play.click();
    await p.waitForFunction(
      (time) => document.querySelector('.film-stage video').currentTime > time + 0.05,
      time,
    );
    await quality.selectOption('-small');
    await ready(inline, 1024);
    await p.waitForFunction(() => !document.querySelector('.film-stage video').paused);
    assert.ok((await clip.evaluate((v) => v.currentTime)) > time);
    await play.click();
    const before = await clip.evaluate((v) => v.currentTime);
    await p.locator('#yacht-studio').evaluate((s) => s.scrollIntoView({ behavior: 'instant' }));
    await clip.waitFor({ state: 'detached' });
    await p.locator('#boat-build').evaluate((s) => s.scrollIntoView({ behavior: 'instant' }));
    await ready(inline, 1024);
    const after = await clip.evaluate((v) => [v.currentTime, v.paused]);
    assert.ok(
      after[1] && Math.abs(after[0] - before) < 0.35,
      'Restore film on return: ' + [before, ...after],
    );
    await p.locator('#boat-build .model-tabs button').last().click();
    await ready(inline, 1024);
    assert.ok(new URL(await clip.getAttribute('data-file'), origin).pathname.endsWith('endurance-small.mp4'));
    if (!mobile) {
      await quality.selectOption('-4k');
      await ready(inline, 3840);
      assert.ok(new URL(await clip.getAttribute('data-file'), origin).pathname.endsWith('endurance-4k.mp4'));
    }
    assert.deepEqual(errors, []);
    console.log(
      label,
      'OK. Lazy video, default ' + defaultSize + ', 4K, time, pause, playback, model change.',
    );
    await p.close();
  }
} finally {
  await b.close();
}
