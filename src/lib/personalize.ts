import { PDFDocument } from 'pdf-lib';
import { basque, pdfPath } from '../data/campaignData';
import { copy, type Lang } from './i18n';

// Page 12 has an exact 178 mm-wide 16:9 window. Privacy by design: the
// uploaded image and the resulting PDF never leave the browser.
type Plate = [
  image: ArrayBuffer,
  name: string,
  boat: string,
  layout: 'race' | 'concept',
  mark?: HTMLImageElement,
];
type WithPublication = [publication: ArrayBuffer, ...Plate];

// Tabs opened before parallel PDF fetching still send the original five
// arguments. Resolve their language-specific base PDF on demand.
function hasPublication(args: Plate | WithPublication): args is WithPublication {
  return typeof args[1] !== 'string';
}
export async function personalize(lang: Lang, ...args: Plate | WithPublication) {
  async function original(): Promise<ArrayBuffer> {
    const response = await fetch(pdfPath(lang));
    if (!response.ok) throw Error('Missing publication');
    return response.arrayBuffer();
  }
  const input: WithPublication = hasPublication(args) ? args : [await original(), ...args];
  const [publication, image, name, boat, layout, mark] = input;
  const doc = await PDFDocument.load(publication);
  const page = doc.getPage(11);
  const cover = doc.getPage(0);
  const mm = page.getWidth() / 210;
  const t = copy(lang);
  const target = name.trim();
  const who = t('Prepared for', 'Propuesta para', 'Proposamena') + ' · ' + target;
  const picture = await doc.embedJpg(image);
  const width = 178 * mm,
    height = (width * 9) / 16;
  page.drawImage(picture, { x: 16 * mm, y: page.getHeight() - 73 * mm - height, width, height });
  const label = document.createElement('canvas');
  label.width = 2100;
  label.height = 120;
  const ctx = label.getContext('2d')!;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, label.width, label.height);
  ctx.fillStyle = '#122f40';
  ctx.textBaseline = 'middle';
  ctx.font = '700 41px "Manrope Variable", Arial';
  const caption =
    layout === 'concept'
      ? t(
          'Concept only · Includes placements outside race limits',
          'Concepto · Incluye ubicaciones fuera del reglamento',
          'Kontzeptua · Arauditik kanpoko kokapenak ditu',
        )
      : t('Race study', 'Propuesta de regata', 'Estropadarako proposamena');
  ctx.fillText(
    caption + '   /   ' + boat + '   /   ' + (target || (basque ? 'Euskadi' : 'Carlos Torre')),
    0,
    60,
    2050,
  );
  page.drawImage(await doc.embedPng(label.toDataURL()), {
    x: 16 * mm,
    y: page.getHeight() - 184.5 * mm,
    width,
    height: 10 * mm,
  });
  if (target || mark) {
    // Leave the live index and page furniture intact in all languages.
    ctx.clearRect(0, 0, label.width, label.height);
    ctx.font = '700 54px "Manrope Variable", Arial';
    ctx.fillStyle = '#175953';
    ctx.fillText(target ? who : boat, 0, 60, mark ? 1570 : 2060);
    if (mark) {
      const ratio = Math.min(450 / mark.naturalWidth, 108 / mark.naturalHeight);
      const w = mark.naturalWidth * ratio,
        h = mark.naturalHeight * ratio;
      ctx.drawImage(mark, label.width - w, 60 - h / 2, w, h);
    }
    cover.drawImage(await doc.embedPng(label.toDataURL()), {
      x: 16 * mm,
      y: cover.getHeight() - 245.5 * mm,
      width,
      height: 10 * mm,
    });
  }
  doc.setTitle('Carlos Torre · 2030 · ' + (target || boat));
  const result = await doc.save();
  return URL.createObjectURL(new Blob([new Uint8Array(result)], { type: 'application/pdf' }));
}
