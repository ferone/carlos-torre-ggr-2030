// Build an entirely local presentation folder from a strict list of public
// files. No API connection, local settings or uploaded logos are included.
import { createServer } from 'vite';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import QRCode from 'qrcode';

const out = '.local-work/meeting/Carlos-Torre-2030';
for (const dir of ['media', 'dossiers']) mkdirSync(join(out, dir), { recursive: true });
const copyFile = (path, destination = path.split('/').pop()) => copyFileSync(path, join(out, destination));
for (const file of ['index.html', 'show.js', 'meeting.css']) copyFile('scripts/meeting/' + file);
for (const file of [
  'favicon.svg',
  'images/art/atlantic.webp',
  'images/carlos/carlos-helm.webp',
  'images/art/sextant-chartroom.webp',
  'images/yachts/george-dawn.jpg',
  'video/ggr-route-poster.webp',
  'video/ggr-route.mp4',
  'video/assembly-george.mp4',
  'video/assembly-george-33.webp',
  'video/assembly-endurance.mp4',
  'video/assembly-endurance-33.webp',
])
  copyFile('public/' + file, 'media/' + file.split('/').pop());
for (const [family, style] of [
  ['newsreader', 'normal'],
  ['newsreader', 'italic'],
  ['manrope', 'normal'],
]) {
  const file = family + '-latin-wght-' + style + '.woff2';
  copyFile('node_modules/@fontsource-variable/' + family + '/files/' + file, 'media/' + file);
}
for (const family of ['newsreader', 'manrope'])
  copyFile('node_modules/@fontsource-variable/' + family + '/LICENSE', 'media/LICENSE-' + family + '.txt');

const vite = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true, include: [] },
});
try {
  const { FUNDING_PLAN, packages, milestones, budget } =
    await vite.ssrLoadModule('/src/data/campaignData.ts');
  const { formatEur, localNumber } = await vite.ssrLoadModule('/src/lib/i18n.ts');
  const { designs } = await vite.ssrLoadModule('/src/lib/yacht/lines.ts');
  const editions = {};
  for (const id of ['euskadi-es', 'euskadi-eu', 'euskadi-en', 'international-en']) {
    const [scope, lang] = id.split('-');
    const regional = scope === 'euskadi';
    const site = (regional ? 'ct2' : 'cte2') + '.ikutu.app';
    for (const suffix of ['.pdf', '-brief.pdf'])
      copyFile('public/dossiers/' + id + suffix, 'dossiers/' + id + suffix);
    await QRCode.toFile(join(out, 'media', id + '.svg'), 'https://' + site + '/?lang=' + lang + '#partners', {
      type: 'svg',
      margin: 4,
      errorCorrectionLevel: 'M',
      color: { dark: '#071c2a' },
    });
    editions[id] = {
      site,
      lang,
      regional,
      goal: formatEur(FUNDING_PLAN.totalEur, lang),
      miles: localNumber(43500, lang),
      distance: localNumber(30000, lang),
      solo: localNumber(10000, lang),
      packages: packages(lang),
      costs: budget(lang).map(([item]) => item),
      milestones: milestones(lang),
      boats: ['cape-george-36', 'endurance-35'].map((key) => {
        const d = designs[key];
        return [d.length, d.maxBeam, d.draft].map((n) => localNumber(Number(n.toFixed(2)), lang) + ' m');
      }),
    };
  }
  writeFileSync(join(out, 'editions.js'), 'window.editions = ' + JSON.stringify(editions) + ';\n');
  console.log('Open ' + join(out, 'index.html') + ' with a browser.');
} finally {
  await vite.close();
}
