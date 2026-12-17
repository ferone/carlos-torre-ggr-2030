// Regenerate every edition from the same React components used for browser printing.
// Requires local Chrome and FFmpeg. Fails before writing a PDF if anything overflows.
import { createServer } from 'vite';
import { mkdirSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { browser } from './chrome.mjs';
import { PDFDocument } from 'pdf-lib';

const inspect = process.argv.includes('--inspect');
const directory = inspect ? '.local-work/dossiers' : 'public/dossiers';
mkdirSync(directory, { recursive: true });
const chrome = await browser();
const problems = [];
try {
  for (const [edition, languages] of [
    ['international', ['en']],
    ['euskadi', ['es', 'eu', 'en']],
  ]) {
    const server = await createServer({
      mode: edition,
      cacheDir: 'node_modules/.vite-dossiers-' + edition,
      server: { host: '127.0.0.1', port: 5422, watch: null, hmr: false },
    });
    await server.listen();
    try {
      const page = await chrome.newPage({ viewport: { width: 1020, height: 1200 } });
      page.on('pageerror', (err) => problems.push(err.message));
      // Chromium embeds decoded WebP as raw RGB in PDFs. Keep printed photos
      // at source resolution and use JPEG compression only during export.
      await page.route('**/images/art/*.webp', async (route) => {
        const original = await route.fetch();
        const jpg = spawnSync(
          'ffmpeg',
          [
            '-v',
            'error',
            '-i',
            'pipe:0',
            '-frames:v',
            '1',
            '-c:v',
            'mjpeg',
            '-q:v',
            '3',
            '-f',
            'image2pipe',
            'pipe:1',
          ],
          {
            input: await original.body(),
            windowsHide: true,
            maxBuffer: 8000000,
          },
        );
        if (jpg.status !== 0) return route.fulfill({ response: original });
        return route.fulfill({ contentType: 'image/jpeg', body: jpg.stdout });
      });
      await page.emulateMedia({ media: 'print' });
      for (const lang of languages)
        for (const brief of [false, true]) {
          const count = brief ? 2 : 16;
          const id = edition + '-' + lang + (brief ? '-brief' : '');
          await page.goto(
            server.resolvedUrls.local[0] + '?print=' + (brief ? 'brief' : 'full') + '&lang=' + lang,
          );
          await page.waitForSelector('.sheet', { timeout: 15000 });
          const report = await page.evaluate(async () => {
            await Promise.all([...document.images].map((img) => img.decode()));
            await document.fonts.ready;
            const errs = [];
            const mm = 96 / 25.4;
            const gaps = [...document.querySelectorAll('.sheet')].map((el, i) => {
              const sheet = el.getBoundingClientRect();
              const bottom = el.querySelector('footer,.cover-foot').getBoundingClientRect().top;
              let max = 0;
              for (const node of el.querySelectorAll('*:not(footer,.cover-foot)')) {
                if (node.closest('footer,.cover-foot,svg')) continue;
                const bounds = node.getBoundingClientRect();
                if (!bounds.width || !bounds.height) continue;
                if (bounds.left < sheet.left + 14 * mm || bounds.right > sheet.right - 14 * mm)
                  errs.push([i + 1, 'margin', node.outerHTML.slice(0, 60)]);
                max = Math.max(max, bounds.bottom);
              }
              const gap = (bottom - max) / mm;
              if (gap < 2.8) errs.push([i + 1, 'footer', gap.toFixed(1) + 'mm']);
              if (
                el.querySelector('.study-caption') &&
                el.querySelector('p.lead').getBoundingClientRect().bottom >= sheet.top + 71 * mm
              )
                errs.push([i + 1, 'caption']);
              return +gap.toFixed(1);
            });
            return { errs, gaps, lang: document.documentElement.lang };
          });
          console.log(id, report.gaps.join(' '));
          if (report.lang !== lang || report.gaps.length !== count || report.errs.length)
            problems.push([id, report.errs]);
          if (report.errs.length && !inspect) continue;
          const name = directory + '/' + id;
          if (!brief) {
            const cover = await page.locator('.sheet').first().screenshot();
            const ff = spawnSync(
              'ffmpeg',
              [
                '-y',
                '-loglevel',
                'error',
                '-i',
                'pipe:0',
                '-frames:v',
                '1',
                '-c:v',
                'libwebp',
                '-quality',
                '88',
                name + '.webp',
              ],
              { windowsHide: true, input: cover },
            );
            if (ff.status !== 0) throw Error('FFmpeg cover generation failed ' + ff.stderr);
          }
          const data = await page.pdf({
            printBackground: true,
            preferCSSPageSize: true,
            format: 'A4',
            tagged: true,
            outline: true,
          });
          const doc = await PDFDocument.load(data, { updateMetadata: false });
          if (doc.getPageCount() !== count)
            problems.push([id, 'expected ' + count + ' pages, got ' + doc.getPageCount()]);
          if (
            doc
              .getPages()
              .some((p) => Math.abs(p.getWidth() - 595.28) > 1.5 || Math.abs(p.getHeight() - 841.89) > 1.5)
          )
            problems.push([id, 'Non-A4 page']);
          const title = {
            en: brief ? 'Executive summary' : 'Partnership dossier',
            es: brief ? 'Resumen ejecutivo' : 'Dosier de patrocinio',
            eu: brief ? 'Laburpen exekutiboa' : 'Babesletza txostena',
          }[lang];
          doc.setTitle(
            'Carlos Torre · ' +
              (edition === 'euskadi' ? 'Euskadi · ' : '') +
              'Golden Globe Race 2030 · ' +
              title,
          );
          doc.setAuthor('Carlos Torre · Golden Globe Race 2030');
          doc.setLanguage(lang);
          writeFileSync(name + '.pdf', await doc.save());
        }
      await page.close();
    } finally {
      await server.close();
    }
  }
} finally {
  await chrome.close();
}
if (problems.length) {
  console.error(JSON.stringify(problems));
  process.exitCode = 1;
}
