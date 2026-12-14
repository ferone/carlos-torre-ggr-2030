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
    id: 'chronos',
    brandName: 'CHRONOS MARINE',
    label: 'Chronos',
    dataUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="52" fill="none" stroke="#D4A253" stroke-width="6"/>
        <circle cx="60" cy="60" r="38" fill="none" stroke="#F0C97E" stroke-width="2.5" stroke-dasharray="6 4"/>
        <polygon points="60,16 68,54 60,60 52,54" fill="#D4A253"/>
        <polygon points="60,104 68,66 60,60 52,66" fill="#0B1D36"/>
        <circle cx="60" cy="60" r="6" fill="#E85D2A"/>
      </svg>
    `),
  },
  {
    id: 'nordic-peak',
    brandName: 'NORDIC PEAK',
    label: 'Nordic Peak',
    dataUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <polygon points="14,96 48,26 72,72 86,46 108,96" fill="#0E345E" stroke="#D4A253" stroke-width="4" stroke-linejoin="round"/>
        <polygon points="48,26 60,50 40,56" fill="#F4F1EA"/>
        <path d="M12,102 Q60,88 108,102" fill="none" stroke="#E85D2A" stroke-width="6" stroke-linecap="round"/>
      </svg>
    `),
  },
  {
    id: 'solstice',
    brandName: 'SOLSTICE ENERGY',
    label: 'Solstice',
    dataUrl: svgToDataUrl(`
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
        <circle cx="60" cy="54" r="24" fill="#E85D2A"/>
        <path d="M22,82 Q45,68 60,82 T98,82" fill="none" stroke="#D4A253" stroke-width="6" stroke-linecap="round"/>
        <path d="M28,96 Q48,84 60,96 T92,96" fill="none" stroke="#0B1D36" stroke-width="5" stroke-linecap="round"/>
      </svg>
    `),
  },
];
