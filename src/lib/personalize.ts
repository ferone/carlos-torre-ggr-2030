import { PDFDocument } from 'pdf-lib';
import { pdfPath } from '../data/campaignData';
import { copy, type Lang } from './i18n';

// Page 12 has an exact 178 mm-wide 16:9 window. Privacy by design: the
// uploaded image and the resulting PDF never leave the browser.
export async function personalize(lang: Lang, image: string, name: string, boat: string) {
  const res = await fetch(pdfPath(lang));
  if (!res.ok) throw Error('Missing publication');
  const doc = await PDFDocument.load(await res.arrayBuffer());
  const page = doc.getPage(11);
  const mm = page.getWidth() / 210;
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
  ctx.fillText(
    copy(lang)('Prepared for', 'Propuesta para', 'Proposamena') +
      ' · ' +
      (name.trim() || 'Carlos Torre') +
      '   /   ' +
      boat,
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
  doc.setTitle('Carlos Torre · 2030 · ' + (name.trim() || boat));
  const result = await doc.save();
  return URL.createObjectURL(new Blob([new Uint8Array(result)], { type: 'application/pdf' }));
}
