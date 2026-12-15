export interface SampleSponsorEmblem {
  id: string;
  brandName: string;
  label: string;
  dataUrl: string;
}

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export const SAMPLE_SPONSOR_EMBLEMS: SampleSponsorEmblem[] = [
  {
    id: 'euskadi-minnehaha',
    brandName: 'MINNEHAHA EUSKADI',
    label: 'Euskadi · Minnehaha',
    dataUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="54" fill="#112A4A" stroke="#F0C97E" stroke-width="5"/>
        <path d="M18,74 A46,46 0 0,0 102,74" fill="none" stroke="#C8283B" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M24,84 A40,40 0 0,0 96,84" fill="none" stroke="#22A868" stroke-width="5.5" stroke-linecap="round"/>
        <polygon points="60,14 67,48 98,52 67,58 60,92 53,58 22,52 53,48" fill="#F4F1EA"/>
        <polygon points="60,22 64,49 88,52 64,56 60,82 56,56 32,52 56,49" fill="#F0C97E"/>
        <circle cx="60" cy="52" r="5" fill="#112A4A" stroke="#F4F1EA" stroke-width="2"/>
      </svg>
    `),
  },
  {
    id: 'basque-country',
    brandName: 'BASQUE COUNTRY GGR',
    label: 'Ikurriña · Euskadi',
    dataUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 160 160">
        <defs>
          <clipPath id="ikurClip">
            <circle cx="80" cy="80" r="68"/>
          </clipPath>
        </defs>
        <circle cx="80" cy="80" r="75" fill="#0B1D36" stroke="#D4A253" stroke-width="5"/>
        <g clip-path="url(#ikurClip)">
          <rect x="8" y="8" width="144" height="144" fill="#C8102E"/>
          <path d="M10,10 L150,150 M150,10 L10,150" stroke="#00843D" stroke-width="22" stroke-linecap="square"/>
          <path d="M80,8 L80,152 M8,80 L152,80" stroke="#F8F6F0" stroke-width="20" stroke-linecap="square"/>
        </g>
        <circle cx="80" cy="80" r="68" fill="none" stroke="#F0C97E" stroke-width="3.5"/>
        <circle cx="80" cy="80" r="14" fill="#0B1D36" stroke="#F0C97E" stroke-width="2.5"/>
        <polygon points="80,68 83.5,80 80,92 76.5,80" fill="#F0C97E"/>
        <polygon points="68,80 80,76.5 92,80 80,83.5" fill="#F0C97E"/>
      </svg>
    `),
  },
  {
    id: 'euskadi-bbk',
    brandName: 'MINNEHAHA EUSKADI BBK',
    label: 'Modelo Euskadi · BBK',
    dataUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 120 120">
        <rect x="8" y="8" width="104" height="104" rx="24" fill="#0F2922" stroke="#D4A253" stroke-width="4.5"/>
        <path d="M18,40 L102,40 M18,80 L102,80" stroke="#C8102E" stroke-width="4.5"/>
        <path d="M60,16 L84,56 L60,62 L36,56 Z" fill="#F4F1EA"/>
        <path d="M36,62 L84,62 L60,104 Z" fill="#D4A253"/>
        <circle cx="60" cy="60" r="8" fill="#00843D" stroke="#F4F1EA" stroke-width="2.5"/>
      </svg>
    `),
  },
  {
    id: 'chronos',
    brandName: 'CHRONOS MARINE',
    label: 'Sponsor Privado',
    dataUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="52" fill="#0B1D36" stroke="#D4A253" stroke-width="6"/>
        <circle cx="60" cy="60" r="38" fill="none" stroke="#F0C97E" stroke-width="2.5" stroke-dasharray="6 4"/>
        <polygon points="60,16 68,54 60,60 52,54" fill="#D4A253"/>
        <polygon points="60,104 68,66 60,60 52,66" fill="#F4F1EA"/>
        <circle cx="60" cy="60" r="6" fill="#E85D2A"/>
      </svg>
    `),
  },
];

export const DEFAULT_GENOA_EMBLEM = SAMPLE_SPONSOR_EMBLEMS[1];
