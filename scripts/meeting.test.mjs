import { browser } from './chrome.mjs';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { mkdirSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
const url = pathToFileURL('.local-work/meeting/Carlos-Torre-2030/index.html').href;
const out = '.local-work/meeting/proofs';
mkdirSync(out, { recursive: true });
const b = await browser();
const issues = [];
try {
  for (const [width, height] of [
    [1366, 768],
    [1024, 768],
    [1440, 900],
    [390, 844],
  ]) {
    const ctx = await b.newContext({ viewport: { width, height }, offline: true, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    p.setDefaultTimeout(7500);
    p.on('pageerror', (e) => issues.push(e.message));
    p.on('console', (m) => {
      if (m.type() === 'error') issues.push(m.text().slice(0, 200));
    });
    p.on('request', (req) => {
      if (/^https?:/.test(req.url())) issues.push('External request ' + req.url());
    });
    await p.goto(url);
    await p.evaluate(() => document.fonts.ready);
    for (const id of ['euskadi-es', 'euskadi-eu', 'euskadi-en', 'international-en']) {
      await p.selectOption('#edition', id);
      await p.locator('#edition').blur();
      await p.keyboard.press('Home');
      for (let i = 1; i <= 9; i++) {
        await p.waitForFunction((i) => document.querySelector('#number').textContent.startsWith('0' + i), i);
        if (i >= 3 && i <= 5) await p.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
        const result = await p.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].map((image) => image.decode()));
          const m = document.querySelector('main');
          return {
            size: [m.scrollWidth - m.clientWidth, m.scrollHeight - m.clientHeight],
            body: [document.body.scrollWidth - innerWidth, document.body.scrollHeight - innerHeight],
            docs: Array.from(document.links, (a) => a.href),
          };
        });
        if (result.size[0] > 1 || (width > 840 && result.size[1] > 2) || result.body.some((n) => n > 1))
          issues.push([width, id, i, result.size, result.body]);
        for (const doc of result.docs) assert.ok(existsSync(fileURLToPath(doc)) && doc.includes(id));
        if ((id === 'euskadi-es' && (width === 1366 || width === 390)) || (i === 6 && width === 1024))
          await p.screenshot({ path: out + '/' + id + '-' + width + '-' + i + '.jpg', quality: 90 });
        await p.keyboard.press('ArrowRight');
      }
    }
    await ctx.close();
    console.log(width, 'checked 36 slides');
  }
} finally {
  await b.close();
}
assert.deepEqual(issues, []);
