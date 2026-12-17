/// <reference types="vite/client" />
import regular from '@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2?url';
import mono from '@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2?url';
import { begin, type StudioRequest, type Notify } from './session';

const reply: Notify = (message) => self.postMessage(message);
let session: Awaited<ReturnType<typeof begin>> | undefined;
const fonts = (self as unknown as { fonts?: FontFaceSet }).fonts;
const loadFont = async (family: string, source: string, weight: string) => {
  if (fonts) fonts.add(await new FontFace(family, 'url(' + source + ')', { weight }).load());
};
const typefaces = Promise.allSettled([
  loadFont('Manrope Variable', regular, '200 800'),
  loadFont('IBM Plex Mono', mono, '500'),
]);
self.onmessage = async ({ data }: MessageEvent<StudioRequest>) => {
  try {
    if (data.kind === 'open') {
      // A stalled font request must not block WebGL startup.
      await Promise.race([typefaces, new Promise((resolve) => setTimeout(resolve, 750))]);
      session = await begin(data.init, reply);
    } else session?.send(data);
  } catch (error) {
    reply({ kind: 'failed', reason: String(error) });
  }
};
