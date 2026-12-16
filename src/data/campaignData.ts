// Type-only on purpose: src/lib/i18n.ts value-imports this module, so a value
// import in the other direction would create a runtime cycle.
import type { Lang, LocalizedText } from '../lib/i18n';

export interface MorphStage {
  id: number;
  code: string;
  tag: LocalizedText;
  title: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  specs: LocalizedText[];
  image: string;
  nauticalMilestone: LocalizedText;
  sponsorNote?: LocalizedText;
}

export interface YachtSpec {
  id: 'cape-george-36' | 'endurance-35';
  name: string;
  designer: string;
  yearDesigned: LocalizedText;
  rig: LocalizedText;
  heritage: LocalizedText;
  loa: string;
  lwl: string;
  beam: string;
  draft: string;
  displacement: string;
  ballast: string;
  sailArea: string;
  keelType: LocalizedText;
  summary: LocalizedText;
  strengths: LocalizedText[];
}

export interface RouteLeg {
  id: number;
  name: LocalizedText;
  region: LocalizedText;
  distanceNm: number;
  cumulativeNm: number;
  estDays: LocalizedText;
  coordinates: string;
  lat: number;
  lon: number;
  videoTimestampSec: number;
  windSystem: LocalizedText;
  seaState: LocalizedText;
  gateType?: 'start' | 'film-gate' | 'waypoint' | 'cape' | 'finish';
  brief: LocalizedText;
}

export interface SponsorshipBenefit {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  icon: string;
  detail: LocalizedText;
  highlight: LocalizedText;
}

export type SupportingTierId =
  | 'co-anchor-bbk'
  | 'sail-partner'
  | 'basque-cluster-supplier'
  | 'cultural-institutional-partner';

export interface SupportingTier {
  id: SupportingTierId;
  name: LocalizedText;
  badge: LocalizedText;
  /** Cash amount, built from FUNDING_PLAN. Absent for the in-kind tier. */
  price?: LocalizedText;
  /** Short terms shown with the price, or instead of it for the in-kind tier. */
  terms: LocalizedText;
  /** How many of these partnerships exist, built from FUNDING_PLAN. Absent when not limited. */
  availability?: LocalizedText;
  /** One line for lists and the inquiry form: "price · terms", or the terms alone. */
  allocation: LocalizedText;
  summary: LocalizedText;
  deliverables: LocalizedText[];
  accent: 'brass' | 'chalk' | 'flare' | 'mist';
}

export interface FundingShare {
  id: 'title' | 'principal' | 'sail';
  label: LocalizedText;
  amount: LocalizedText;
  eur: number;
  /** Share of FUNDING_PLAN.totalEur, in whole percent. */
  pct: number;
  share: LocalizedText;
}

export interface LineageChapter {
  id: 'elcano' | 'ugarte' | 'carlos';
  eraCode: string;
  years: string;
  sailor: string;
  origin: LocalizedText;
  vessel: string;
  raceOrExpedition: LocalizedText;
  navigationStandard: LocalizedText;
  institutionalBacking: LocalizedText;
  culturalLegacy: LocalizedText;
  keyStat: { val: string; label: LocalizedText };
  headline: LocalizedText;
  narrative: LocalizedText;
  image: string;
  accentHex: string;
}

export interface MediaGrowthEra {
  era: string;
  badge: LocalizedText;
  prValue: LocalizedText;
  villageVisitors: LocalizedText;
  digitalHighlight: LocalizedText;
  barPct: number;
}

export const CAMPAIGN_META = {
  skipperName: 'Carlos Torre',
  nationality: 'Spain · Euskadi Lineage',
  ageAtStart: 49,
  raceName: 'Golden Globe Race 2030',
  status: '2030: Provisional',
  startPort: "Les Sables-d'Olonne, France",
  startDateIso: '2030-09-08T12:00:00Z',
  startDateLabel: 'September 8, 2030',
  refitDeadline: 'End of 2027 · Detailed Budget & Hull Refit',
  totalMiles: 30000,
  estimatedDays: '250+',
  ggrProfileUrl: 'https://goldengloberace.com/skippers/carlos-torre/',
  instagramUrl: 'https://www.instagram.com/carlosgoldenglobe/',
  youtubeUrl: 'https://www.youtube.com/@carlosgoldenglobe',
};

/**
 * The funding plan. Every sponsorship price and count shown on the site is
 * derived from this object: change a figure here and the tier cards, the
 * budget block, the inquiry form, its summary and the print brief follow.
 * Nautical-mile pledges are separate (NAUTICAL_MILE_MILESTONES).
 */
export const FUNDING_PLAN = {
  /** What the campaign must raise in total. */
  totalEur: 2_500_000,
  /** Years of full-time campaign work that total pays for. */
  years: 3,
  /** Seasons of sea trials before the start. */
  seaTrialSeasons: 3,
  /** Tier 1 · Title alliance: the minimum asked ("from"). */
  titleMinEur: 1_500_000,
  /** Tier 2 · Co-anchor partner. */
  principalEur: 500_000,
  principalPositions: 1,
  /** Tier 3 · Sail partners: amount for each position. */
  sailPartnerEur: 100_000,
  sailPartnerPositions: 5,
  /** Tier 5 · Cultural, municipal and club partners. */
  supportingMinEur: 10_000,
  supportingMaxEur: 50_000,
} as const;

// Number notation, per language, as the copy in this file already writes it:
// Spanish and English euro amounts group thousands with a comma, Basque with a
// dot; Spanish and Basque write decimals with a comma ("1,2M"), English with a
// point. Change a separator here and every amount on the site follows.
const NUMBER_NOTATION: Record<Lang, { group: string; decimal: string }> = {
  es: { group: '.', decimal: ',' },
  eu: { group: '.', decimal: ',' },
  en: { group: ',', decimal: '.' },
};

/**
 * Formats a euro amount in the notation of the given language.
 * 'full' writes every digit ("€1,234,000" in English); 'short' abbreviates
 * from one million up ("€1.2M") and is meant for narrow labels.
 */
export function formatEur(amount: number, lang: Lang, style: 'full' | 'short' = 'full'): string {
  const { group, decimal } = NUMBER_NOTATION[lang];
  if (style === 'short' && amount >= 1_000_000) {
    const millions = Math.round(amount / 100_000) / 10;
    return `€${String(millions).replace('.', decimal)}M`;
  }
  return `€${String(Math.round(amount)).replace(/\B(?=(\d{3})+(?!\d))/g, group)}`;
}

/** Builds a text in the three languages from one template. */
function perLang(build: (lang: Lang) => string): LocalizedText {
  return { es: build('es'), eu: build('eu'), en: build('en') };
}

function availabilityText(positions: number): LocalizedText {
  return {
    es: positions === 1 ? '1 plaza disponible' : `${positions} plazas disponibles`,
    eu: positions === 1 ? 'Leku bakarra eskuragarri' : `${positions} leku eskuragarri`,
    en: `${positions} available`,
  };
}

export const BASQUE_LINEAGE: LineageChapter[] = [
  {
    id: 'elcano',
    eraCode: '01 · 1519–1522',
    years: '1519 – 1522',
    sailor: 'Juan Sebastián Elcano',
    origin: {
      es: 'Getaria, Gipuzkoa · Primera Vuelta al Mundo',
      eu: 'Getaria, Gipuzkoa · Munduko Lehen Bira',
      en: 'Getaria, Gipuzkoa · First Circumnavigation of Earth',
    },
    vessel: 'Nao Victoria',
    raceOrExpedition: {
      es: 'Expedición de la Especiería · Retorno por Índico y Buena Esperanza',
      eu: 'Espezieriarako Espedizioa · Indiako eta Itxaropen Oneko Bidea',
      en: 'First Global Circumnavigation · Primus Circumdedisti Me',
    },
    navigationStandard: {
      es: 'Astrolabio, ballestilla, ampolleta y cartografía manuscrita',
      eu: 'Astrolabioa, balestilla, harea-erlojua eta eskuzko kartografia',
      en: 'Astrolabe, cross-staff, sandglass & dead reckoning',
    },
    institutionalBacking: {
      es: 'Maestranza naval vasca de Getaria y armadores cantábricos',
      eu: 'Getariako euskal itsasgintza maisuak eta Kantauriko ontzigileak',
      en: 'Basque shipbuilding mastery from Gipuzkoa & Bizkaia yards',
    },
    culturalLegacy: {
      es: 'Símbolo universal de determinación marítima preservado por Elkano Fundazioa',
      eu: 'Elkano Fundazioak zaintzen duen itsas determinazioaren ikur unibertsala',
      en: 'Enduring global seamanship emblem championed by Elkano Fundazioa',
    },
    keyStat: {
      val: '1522',
      label: { es: 'Primus Circumdedisti Me', eu: 'Munduko Lehen Itzulia', en: 'First Known Circumnavigation' },
    },
    headline: {
      es: 'El Origen de la Estela Oceánica Vasca',
      eu: 'Euskal Ozeano-Tradizioaren Sorburua',
      en: 'The Birthplace of Global Circumnavigation',
    },
    narrative: {
      es: 'Hace más de cinco siglos, un marino guipuzcoano asumió el mando de una nao castigada en el Pacífico y completó lo que nadie había logrado: dar la primera vuelta completa al planeta. Aquella cultura de astilleros, acero templado y navegación astronómica definió la identidad marítima de Euskadi para siempre.',
      eu: 'Duela bost mende baino gehiago, Getariako itsasgizon batek Pazifikoan zigortutako ontziaren lema hartu eta inork inoiz lortu gabekoa bete zuen: planetari lehen bira osoa ematea. Ontziolen eta astronomia-nabigazioaren kultura hark Euskadiren nortasuna markatu zuen.',
      en: 'Over five centuries ago, the navigator from Getaria took command of a battered carrack across empty oceans and achieved the impossible: the first full circumnavigation of the globe, cementing Basque seamanship into world history.',
    },
    image: '/images/art/lineage-elcano-victoria.webp',
    accentHex: '#D4A253',
  },
  {
    id: 'ugarte',
    eraCode: '02 · 1992–1993',
    years: '1992 – 1993',
    sailor: 'José Luis de Ugarte',
    origin: {
      es: 'Las Arenas, Getxo (Bizkaia) · Les Sables-d’Olonne',
      eu: 'Areeta, Getxo (Bizkaia) · Les Sables-d’Olonne',
      en: 'Getxo, Bizkaia · Les Sables-d’Olonne Start & Finish',
    },
    vessel: 'Euskadi Europa 93 · BBK (Open 60)',
    raceOrExpedition: {
      es: 'Vendée Globe 1992–93 (6.º clasificado · 135 días a los 64 años) + Nao Victoria 2004–06',
      eu: '1992–93ko Vendée Globe (6. postua · 135 egun 64 urterekin) + Nao Victoria 2004–06',
      en: '1992–93 Vendée Globe (6th place · 135 solo non-stop days at age 64) + Nao Victoria 2004–06',
    },
    navigationStandard: {
      es: 'Monocasco Open 60 de aluminio Finot · Navegación oceánica en solitario sin escalas',
      eu: 'Finot aluminiozko Open 60a · Bakarkako nabigazioa eskalatzarik eta laguntzarik gabe',
      en: '60ft Finot aluminum Open 60 · Non-stop unassisted Southern Ocean racing',
    },
    institutionalBacking: {
      es: 'Alianza histórica de Gobierno Vasco (Eusko Jaurlaritza) y BBK',
      eu: 'Eusko Jaurlaritzaren eta BBKren babes historiko bateratua',
      en: 'Co-anchored by the Basque Government (Eusko Jaurlaritza) & BBK',
    },
    culturalLegacy: {
      es: 'El barco original permanece expuesto hoy en Itsasmuseum Bilbao; Ugarte capitaneó además la réplica de la Nao Victoria (2004–06)',
      eu: 'Jatorrizko ontzia Itsasmuseum Bilbaon dago ikusgai; geroago Nao Victoriaren erreplika ere gidatu zuen',
      en: 'Preserved permanently at Itsasmuseum Bilbao; Ugarte later skippered the Nao Victoria replica around Earth',
    },
    keyStat: {
      val: '135 Días',
      label: { es: '6.º en la Vendée Globe 92–93', eu: '6.a Vendée Globe 92–93an', en: '6th in 1992–93 Vendée Globe' },
    },
    headline: {
      es: 'Euskadi Europa 93 · BBK: El Hito de los 90',
      eu: 'Euskadi Europa 93 · BBK: 90eko Hamarkadako Balentria',
      en: 'Euskadi Europa 93 · BBK: The 1990s Milestone',
    },
    narrative: {
      es: 'En el invierno austral de 1992–93, con 64 años, José Luis de Ugarte llevó el nombre de Euskadi por los tres grandes cabos a bordo del Euskadi Europa 93 BBK. Fue el primer español en completar la Vendée Globe en solitario sin escalas, recibido de forma multitudinaria en la ría de Bilbao. Años después capitaneó la réplica de la Nao Victoria, uniendo en vida propia a Elcano con la vela oceánica moderna.',
      eu: '1992–93an, 64 urterekin, José Luis de Ugartek Euskadi Europa 93 BBK ontzian hiru lurmutur handiak zeharkatu eta Vendée Globe bakarrik eta eskalatzarik gabe amaitu zuen lehen euskal eta espainiar nabigatzailea izan zen. Bilboko itsasadarrean ongietorri historikoa jaso ondoren, Nao Victoria ontziaren erreplika gidatu zuen munduan zehar.',
      en: 'Backed jointly by Gobierno Vasco and BBK, 64-year-old Basque sailor José Luis de Ugarte sailed Euskadi Europa 93 BBK from Les Sables-d’Olonne to 6th place in the brutal 1992–93 Vendée Globe. Today his yacht anchors Itsasmuseum Bilbao—and he later captained the Nao Victoria replica, personally bridging Elcano and modern Basque solo ocean sailing.',
    },
    image: '/images/art/lineage-ugarte-euskadi93.webp',
    accentHex: '#157A4B',
  },
  {
    id: 'carlos',
    eraCode: '03 · 2030',
    years: '2026 – 2030',
    sailor: 'Carlos Torre',
    origin: {
      es: 'Les Sables-d’Olonne · Mismo puerto que Ugarte',
      eu: 'Les Sables-d’Olonne · Ugarteren kai bera',
      en: 'Les Sables-d’Olonne · Exact Same Port as Ugarte',
    },
    vessel: 'Minnehaha Euskadi (Cape George 36 / Endurance 35)',
    raceOrExpedition: {
      es: 'Golden Globe Race 2030 · 30.000 NM en solitario sin escalas',
      eu: 'Golden Globe Race 2030 · 30.000 NM bakarrik eskalatzarik gabe',
      en: '2030 Golden Globe Race · 30,000 NM Solo Non-Stop Return to 1968',
    },
    navigationStandard: {
      es: 'Casco diseñado pre-1988 · Tecnología estricta de 1968 (sextante, cartas de papel, veleta)',
      eu: '1988 aurreko kroskoa · 1968ko teknologia hutsa (sestantea, paperezko kartak, haize-orratza)',
      en: 'Pre-1988 hull design · Strictly 1968-era technology (sextant, paper charts, windvane)',
    },
    institutionalBacking: {
      es: 'Propuesta abierta de Alianza Euskadi · Gobierno Vasco y co-patronato vasco',
      eu: 'Euskadi Aliantza Irekia · Eusko Jaurlaritza eta euskal ko-babesleak',
      en: 'Proposed Basque Government Flagship & Co-Anchor Public-Private Alliance',
    },
    culturalLegacy: {
      es: 'Devolver el pabellón de Euskadi a Les Sables-d’Olonne y al calendario oceánico mundial rumbo a 2030',
      eu: 'Euskadiko izena Les Sables-d’Olonnera eta munduko ozeano-egutegira itzultzea 2030ean',
      en: 'Returning the Euskadi banner to Les Sables-d’Olonne in 2030 with 5 years of global storytelling',
    },
    keyStat: {
      val: '2030',
      label: { es: 'Regreso al Océano Puro de 1968', eu: '1968ko Ozeano Garbira Itzultzea', en: 'Return to 1968 Pure Seamanship' },
    },
    headline: {
      es: 'Minnehaha Euskadi: El Tercer Capítulo',
      eu: 'Minnehaha Euskadi: Hirugarren Kapitulua',
      en: 'Minnehaha Euskadi: The Third Chapter',
    },
    narrative: {
      es: 'Frente a la electrónica satelital actual, la Golden Globe Race exige regresar al año original de 1968 a bordo de cascos clásicos anteriores a 1988. Si Carlos adquiere el campeón Cape George 36 Minnehaha (vencedor de la edición 2022–23), respetar su nombre histórico sumando Euskadi —Minnehaha Euskadi— reactiva con enorme elegancia la llama encendida en 1993.',
      eu: 'Gaur egungo satelite-elektronikaren aurrean, Golden Globe Racek 1968ko arau garbietara itzultzea eskatzen du, 1988 aurreko diseinuko krosko klasikoetan. 2022–23ko garaile izandako Cape George 36 Minnehaha ontzia eskuratuz gero, bere izen historikoa errespetatu eta Euskadi gehituz —Minnehaha Euskadi—, 1993ko sugarra berpizten da.',
      en: 'Unlike modern satellite-routed foils, the Golden Globe Race locks onboard technology back to 1968 inside pre-1988 full-keel yachts. Pairing a proven hull like champion Cape George 36 Minnehaha with Euskadi—Minnehaha Euskadi—honors maritime tradition while reigniting the 1993 spark for a global audience.',
    },
    image: '/images/sequence/stage-6.webp',
    accentHex: '#9B1B30',
  },
];

export const MEDIA_GROWTH_ERAS: MediaGrowthEra[] = [
  {
    era: '2018',
    badge: { es: 'El Renacimiento Retro', eu: 'Hasiera Modernoa', en: '50th Anniversary Revival' },
    prValue: {
      es: '$185M en Valor PR',
      eu: '$185M PR Balioan',
      en: '$185M PR Value',
    },
    villageVisitors: {
      es: '120.000 visitantes en la Villa',
      eu: '120.000 bisitari Irteera Hirian',
      en: '120,000 Start Village Visitors',
    },
    digitalHighlight: {
      es: '45M de alcance en Facebook y fenómeno documental internacional en 100+ países.',
      eu: '45M irismena Facebooken eta nazioarteko oihartzuna 100+ herrialdetan.',
      en: '45M Facebook users reached; re-established retro solo circumnavigation worldwide.',
    },
    barPct: 58,
  },
  {
    era: '2022–23',
    badge: { es: 'Salto Auditado (+30% Meltwater)', eu: 'Hazkunde Egiaztatua (+%30)', en: 'Verified Surge (+30% Meltwater)' },
    prValue: {
      es: '€213M en Valor PR',
      eu: '€213M PR Balioan',
      en: '€213M PR Value',
    },
    villageVisitors: {
      es: '240.000 visitantes (×2 vs 2018)',
      eu: '240.000 bisitari (×2 2018an)',
      en: '240,000 Visitors (2× vs 2018)',
    },
    digitalHighlight: {
      es: '19M páginas vistas web · 1,2M usuarios en el tracker YB (65K app) · 5,2M impresiones en X · 3,2M+ en YouTube · Victoria histórica de Kirsten Neuschäfer en el Cape George 36 Minnehaha.',
      eu: '19M web-ikuspegi · 1,2M bisitari YB trackerrean (65K app) · 5,2M X-inpresio · 3,2M+ YouTuben · Kirsten Neuschäferren garaipen historikoa Minnehaha ontzian.',
      en: '19M site page views · 1.2M Live Tracker visits (65K app users) · 5.2M X impressions · 3.2M+ YouTube views · Kirsten Neuschäfer wins aboard Cape George 36 Minnehaha.',
    },
    barPct: 82,
  },
  {
    era: '2026 → 2030',
    badge: { es: 'Edición 2026 en Curso · Auge Online', eu: '2026koa Martxan · Gorakada Digitala', en: '2026 Live Edition · Online Surge' },
    prValue: {
      es: '“GGR Window” 24/7 + Tracker',
      eu: '“GGR Window” 24/7 + Trackerra',
      en: '“GGR Window” 24/7 + Tracker',
    },
    villageVisitors: {
      es: 'Horizonte en directo desde Les Sables',
      eu: 'Les Sablesetik zuzeneko jarraipena',
      en: 'Les Sables-d’Olonne Live Horizon',
    },
    digitalHighlight: {
      es: 'Desde el 6 de septiembre de 2026 la regata estrena “GGR Window” —ventana unidireccional en directo desde a bordo sin romper las reglas analógicas—, disparando la audiencia digital justo en la ventana de preparación de 2030.',
      eu: '2026ko irailaren 6tik aurrera “GGR Window” zuzeneko ontzi-barneko leihoa estreinatu da arau analogikoak hautsi gabe, jarraipen digitala biderkatuz 2030erako bidean.',
      en: 'Launched Sept 6, 2026 with the world-first “GGR Window” one-way onboard telemetry stream—driving record digital engagement right as Carlos’s 2026–2030 cycle begins.',
    },
    barPct: 100,
  },
];

export const MORPH_STAGES: MorphStage[] = [
  {
    id: 1,
    code: '01 / 06',
    tag: { es: 'FASE 01 · CASCO Y QUILLA', eu: '01. FASEA · KROSKOA ETA GILA', en: 'STAGE 01 · HULL & BALLAST' },
    title: {
      es: 'Arquitectura Anterior a 1988',
      eu: '1988 Aurreko Arkitektura Klasikoa',
      en: 'Pre-1988 Full-Keel Backbone',
    },
    subtitle: {
      es: 'Diseño estructural previo a 1988 forjado para los Mares del Sur',
      eu: 'Hego Ozeanoetarako prestatutako 1988 aurreko diseinu sendotua',
      en: 'Pre-1988 displacement integrity forged for the Southern Ocean',
    },
    description: {
      es: 'El reglamento GGR exige que el diseño del casco sea anterior a 1988 y cuente con quilla corrida completa (32–36 pies): laminado macizo, lastre interno de plomo y mamparos estancos antes de equipar ni un solo cable.',
      eu: 'GGR araudiak 1988 aurreko gila luzeko krosko klasikoak eskatzen ditu (32–36 oin): eskuzko laminatu sendoa, berun-lasta integratua eta konpartimentu estankoak.',
      en: 'Every Golden Globe yacht begins with a pre-1988 heavy-displacement full-keel design (32–36 ft). Reinforced laminate, internal lead ballast, and collision bulkheads form the survival capsule.',
    },
    specs: [
      { es: 'Diseño Casco Pre-1988', eu: '1988 Aurreko Diseinua', en: 'Pre-1988 Hull Design' },
      { es: 'Quilla Corrida Completa', eu: 'Gila Luze Osoa', en: 'Full Long Keel' },
      { es: '+40% Relación Lastre', eu: '%40+ Lasta Proportzioa', en: '40%+ Ballast Ratio' },
      { es: 'Timón Protegido en Skeg', eu: 'Lemari Eutsitako Gila', en: 'Keel-Hung Rudder' },
    ],
    image: '/images/sequence/stage-1.webp',
    nauticalMilestone: {
      es: '00.000 NM · Base de Carenado',
      eu: '00.000 NM · Ontziolako Oinarria',
      en: '00,000 NM · Refit Cradle',
    },
  },
  {
    id: 2,
    code: '02 / 06',
    tag: { es: 'FASE 02 · CUBIERTA Y CABINA', eu: '02. FASEA · BIZKARRA ETA KABINA', en: 'STAGE 02 · DECK & COACHROOF' },
    title: {
      es: 'Cubierta Oceánica Estanca',
      eu: 'Itsaso Zakarrerako Bizkar Estankoa',
      en: 'Storm-Sealed Offshore Deck',
    },
    subtitle: {
      es: 'Bañera profunda autodrenante, teca y portillos de bronce',
      eu: 'Bainera sakon autodrenagarria eta brontzezko leiho sendotuak',
      en: 'Deep self-draining cockpit & bronze storm deadlights',
    },
    description: {
      es: 'Una caseta baja desaloja las olas rompientes de los 50 Aulladores mientras las tapas de tormenta en bronce y brazolas altas protegen al patrón en tumbadas de 50 nudos sin electrónica que falle.',
      eu: 'Kabina baxuak Hego Ozeanoko olatuak kanporatzen ditu, eta brontzezko itxitura trinkoek patroia babesten dute 50 korapiloko ekaitzetan.',
      en: 'A low-profile coachroof sheds boarding Southern Ocean crests while heavy bronze deadlights and high coamings keep the cockpit dry in 50-knot knockdowns.',
    },
    specs: [
      { es: 'Bañera Autodrenante', eu: 'Bainera Autodrenagarria', en: 'Self-Draining Cockpit' },
      { es: 'Portillos de Bronce', eu: 'Brontzezko Portilloak', en: 'Bronze Storm Ports' },
      { es: 'Cubierta de Teca', eu: 'Teka Egurrezko Bizkarra', en: 'Teak Side Decks' },
      { es: 'Mamparo de Colisión', eu: 'Talka-Manpara Estankoa', en: '360° Bow Pulpit' },
    ],
    image: '/images/sequence/stage-2.webp',
    nauticalMilestone: {
      es: '00.000 NM · Carpintería y Cubierta',
      eu: '00.000 NM · Bizkarreko Lana',
      en: '00,000 NM · Deck Joinery',
    },
  },
  {
    id: 3,
    code: '03 / 06',
    tag: { es: 'FASE 03 · APAREJO Y VELETA 1968', eu: '03. FASEA · APAREJUA ETA 1968KO VELETA', en: 'STAGE 03 · 1968 RIG & WINDVANE' },
    title: {
      es: 'Tecnología Pura de 1968',
      eu: '1968ko Teknologia Mekaniko Hutsa',
      en: 'Pure 1968 Mechanical Engineering',
    },
    subtitle: {
      es: 'Cero pilotos eléctricos · Veleta de viento y jarcia sobredimensionada',
      eu: 'Piloto elektrikorik gabe · Haize-veleta eta jarcia indartua',
      en: 'No electric autopilots · Mechanical windvane & cutter spars',
    },
    description: {
      es: 'Mientras el barco puede ser un diseño previo a 1988, la tecnología a bordo se retrotrae estrictamente a 1968: sin GPS ni piloto automático eléctrico. Una veleta mecánica de popa gobierna el rumbo las 24 horas usando únicamente la fuerza del viento.',
      eu: 'Kroskoa 1988 aurrekoa izan daiteke, baina ontzi barruko teknologia guztia 1968ko lasterketaren arauetara mugatzen da: ez GPSrik, ez piloto elektrikorik. Popako haize-veleta mekanikoa da 24 orduko lemazaina.',
      en: 'While hull design may date up to 1988, onboard technology obeys the original 1968 race: electric autopilots and GPS are banned. An oversized keel-stepped mast and mechanical windvane steer 24/7 by wind power alone.',
    },
    specs: [
      { es: 'Regla Tecnológica 1968', eu: '1968ko Teknologia Araua', en: '1968 Tech Standard' },
      { es: 'Veleta Mecánica 24/7', eu: 'Haize-Veleta Mekanikoa', en: 'Mechanical Windvane' },
      { es: 'Palo Pasante a Quilla', eu: 'Gilatik Pasatako Masta', en: 'Keel-Stepped Spar' },
      { es: 'Botalón Oceánico', eu: 'Ozeano Botaloia', en: 'Offshore Bowsprit' },
    ],
    image: '/images/sequence/stage-3.webp',
    nauticalMilestone: {
      es: '00.000 NM · Jarcia y Gobierno 1968',
      eu: '00.000 NM · 1968ko Jarcia',
      en: '00,000 NM · 1968 Gear & Rig',
    },
  },
  {
    id: 4,
    code: '04 / 06',
    tag: { es: 'FASE 04 · PABELLÓN EUSKADI', eu: '04. FASEA · EUSKADI PABELLOIA', en: 'STAGE 04 · EUSKADI LIVERY & SAILS' },
    title: {
      es: 'Minnehaha Euskadi en Casco y Mayor',
      eu: 'Minnehaha Euskadi Krosko eta Belan',
      en: 'Identity on Hull & Mainsail',
    },
    subtitle: {
      es: 'Respeto al nombre original y proyección global durante 250+ días',
      eu: 'Jatorrizko izenarekiko errespetua eta 250+ eguneko oihartzuna',
      en: 'Respecting champion hull provenance across 250+ solo ocean days',
    },
    description: {
      es: 'Si el barco elegido conserva su nombre histórico ganador —como Minnehaha Euskadi, en continuidad directa con Euskadi Europa 93 BBK—, cada puerta fotográfica y toma aérea de la regata proyecta el nombre de Euskadi alrededor del mundo.',
      eu: 'Hautatutako ontziak bere izen historikoa mantentzen badu —Minnehaha Euskadi gisa, Euskadi Europa 93 BBKren jarraipen zuzen bezala—, mundu osoko prentsak Euskadiren irudia jasoko du.',
      en: 'Painted topsides and crisp Dacron sails carry Minnehaha Euskadi—preserving vessel heritage while turning every film-gate arrival and Southern Ocean photograph into an emblem of Euskadi.',
    },
    specs: [
      { es: 'Pabellón Minnehaha Euskadi', eu: 'Minnehaha Euskadi Izena', en: 'Minnehaha Euskadi Hull' },
      { es: 'Emblema en Vela Mayor', eu: 'Ikurra Bela Nagusian', en: 'Mainsail Emblem' },
      { es: 'Dacron Oceánico Pesado', eu: 'Ozeano Dacron Sendoa', en: 'Heavy Dacron Cutter' },
      { es: 'Serie Documental', eu: 'Dokumental Saila', en: 'Co-Skipper Series' },
    ],
    image: '/images/sequence/stage-4.webp',
    nauticalMilestone: {
      es: '00.000 NM · Abanderamiento Euskadi',
      eu: '00.000 NM · Euskadi Bedeinkapena',
      en: '00,000 NM · Commissioning',
    },
    sponsorNote: {
      es: 'Vista previa viva en Casco Exterior',
      eu: 'Zuzeneko aurrebista Kanpoko Kroskoan',
      en: 'Live Exterior Livery Preview Active',
    },
  },
  {
    id: 5,
    code: '05 / 06',
    tag: { es: 'FASE 05 · SALIDA EN LES SABLES', eu: '05. FASEA · LES SABLES-D’OLONNE', en: 'STAGE 05 · ATLANTIC DEPARTURE' },
    title: {
      es: 'Zarpando del Mismo Puerto que Ugarte',
      eu: 'Ugarteren Kai Beretik Itsasoratzen',
      en: "Setting Sail From Les Sables-d'Olonne",
    },
    subtitle: {
      es: '8 de septiembre de 2030 · Sextante, cronómetro y cartas de papel',
      eu: '2030eko irailak 8 · Sestantea, kronometroa eta paperezko kartak',
      en: 'September 8, 2030 · Pure 1968 celestial navigation',
    },
    description: {
      es: 'Cruzando la bocana de Les Sables-d’Olonne —el mismo puerto francés desde el que José Luis de Ugarte zarpó en 1992—, Carlos Torre pone rumbo sur hacia los alisios y los Cuarenta Rugientes sin GPS ni asistencia externa.',
      eu: 'José Luis de Ugarte 1992an abiatu zen portu beretik —Les Sables-d’Olonne—, Carlos Torrek hegoalderantz hartzen du alisioen eta Berrogei Orrokolarien bila, GPSik eta kanpoko laguntzarik gabe.',
      en: 'Crossing the Les Sables-d’Olonne start channel—the exact harbor where José Luis de Ugarte launched Euskadi Europa 93 BBK—Carlos transitions to sextants, paper charts, and zero outside assistance.',
    },
    specs: [
      { es: "Les Sables-d'Olonne", eu: "Les Sables-d'Olonne", en: "Les Sables-d'Olonne" },
      { es: 'Sextante y Cronómetro 1968', eu: '1968ko Sestantea', en: '1968 Sextant & Watch' },
      { es: 'Parte Meteorológico SSB', eu: 'SSB Irrati Bidezko Eguraldia', en: 'SSB Weather Fax' },
      { es: 'Cero Asistencia Externa', eu: 'Kanpo Laguntza Zero', en: 'Zero Outside Help' },
    ],
    image: '/images/sequence/stage-5.webp',
    nauticalMilestone: {
      es: '03.400 NM · Alisios del Atlántico',
      eu: '03.400 NM · Atlantikoko Alisioak',
      en: '03,400 NM · Atlantic Trades',
    },
  },
  {
    id: 6,
    code: '06 / 06',
    tag: { es: 'FASE 06 · CABO DE HORNOS', eu: '06. FASEA · HORNOS LURMUTURRA', en: 'STAGE 06 · CAPE HORN & BEYOND' },
    title: {
      es: 'Del Océano Austral al Regreso a Casa',
      eu: 'Hego Ozeanotik Etxerako Bidera',
      en: 'Roaring Forties to Cape Horn',
    },
    subtitle: {
      es: 'Resistencia humana pura en la estela de Elcano y Ugarte',
      eu: 'Giza erresistentzia hutsa Elkanoren eta Ugarteren estelan',
      en: 'Pure human endurance carrying Euskadi around all three capes',
    },
    description: {
      es: 'Con 23.000 millas en la estela, rizos de capa y escoltado solo por albatros errantes, el velero dobla el Cabo de Hornos rumbo al Atlántico norte para cerrar el círculo cinco siglos después de Elcano.',
      eu: '23.000 milia atzean utzita eta albatrosen laguntzarekin bakarrik, belaontziak Hornos lurmuturra igarotzen du Ipar Atlantikorantz, Elkanok hasitako zirkulua berriro itxiz.',
      en: 'Twenty-three thousand miles down-track, reefed down beneath storm skies and escorted only by wandering albatross, the yacht drives past Cape Horn before turning north for home.',
    },
    specs: [
      { es: '55°58′S Cabo de Hornos', eu: '55°58′S Hornos Lurmuturra', en: '55°58′S Cape Horn' },
      { es: 'Rachas de 60+ Nudos', eu: '60+ Korapiloko Ufadak', en: '60-Knot Squalls' },
      { es: '2.688 km de Tierra', eu: 'Lurretik 2.688 km-ra', en: '2,688 km From Land' },
      { es: 'Meta Sin Escalas', eu: 'Helmuga Eskalatzarik Gabe', en: 'Non-Stop Finish' },
    ],
    image: '/images/sequence/stage-6.webp',
    nauticalMilestone: {
      es: '22.900 NM · Cabo de Hornos',
      eu: '22.900 NM · Hornos Lurmuturra',
      en: '22,900 NM · Cape Horn',
    },
  },
];

export const YACHT_SPECS: Record<YachtSpec['id'], YachtSpec> = {
  'cape-george-36': {
    id: 'cape-george-36',
    name: 'Cape George 36 (ej. Minnehaha Euskadi)',
    designer: 'Ed Monk / William Atkin Lines · Cape George Marine',
    yearDesigned: {
      es: 'Diseño Pre-1988 (Casco 1988 Campeón GGR)',
      eu: '1988 Aurreko Diseinua (GGR Irabazlea)',
      en: 'Pre-1988 Design Rule (1988 Winning Hull Heritage)',
    },
    rig: {
      es: 'Cúter de Desplazamiento Pesado',
      eu: 'Desplazamendu Handiko Kuterra',
      en: 'Heavy-Displacement Ocean Cutter',
    },
    heritage: {
      es: 'Diseño ganador de la GGR 2022–23 (Minnehaha · Kirsten Neuschäfer)',
      eu: '2022–23ko GGR lasterketako ontzi garailea (Minnehaha)',
      en: '2022–23 Golden Globe Race Winning Class (Minnehaha · Langan Refit)',
    },
    loa: '36 ft 0 in (10.97 m)',
    lwl: '31 ft 2 in (9.50 m)',
    beam: '10 ft 6 in (3.20 m)',
    draft: '5 ft 0 in (1.52 m)',
    displacement: '23,500 lbs (10,660 kg)',
    ballast: '10,500 lbs Plomo (44.6%)',
    sailArea: '780 sq ft (72.5 m²)',
    keelType: {
      es: 'Quilla Corrida Completa · Timón en Borde de Salida',
      eu: 'Gila Luze Osoa · Lema Babestua',
      en: 'Full Long Keel · Rudder on Trailing Edge',
    },
    summary: {
      es: 'Ejemplo de barco objetivo: el Cape George 36 demostró su supremacía en el Océano Austral al ganar la GGR 2022–23 con Kirsten Neuschäfer a bordo de Minnehaha (refit estructural Langan Design). Conservar su nombre ganador —Minnehaha Euskadi— honra la tradición marinera y multiplica el gancho mediático.',
      eu: 'Ontzi helburuaren adibidea: Cape George 36ak bere nagusitasuna frogatu zuen Hego Ozeanoan 2022–23ko GGRa irabazita Minnehaha ontziarekin. Bere jatorrizko izena mantentzeak —Minnehaha Euskadi— itsas tradizioa errespetatzen du eta Euskadi Europa 93 BBK oroimena berpizten du.',
      en: 'Benchmark acquisition candidate: Kirsten Neuschäfer proved the Cape George 36’s dominance by winning the 2022–23 GGR aboard Minnehaha. Pairing that legendary hull name with Euskadi—Minnehaha Euskadi—respects deep-sea etiquette while echoing Euskadi Europa 93 BBK.',
    },
    strengths: [
      {
        es: 'Geometría campeona en la última Golden Globe Race (Minnehaha)',
        eu: 'Azken Golden Globe Raceko krosko txapeldunaren geometria',
        en: 'Proven 2022–23 GGR champion hull & Langan-validated rig loads',
      },
      {
        es: 'Respeto al nombre original en casco: “Minnehaha Euskadi”',
        eu: 'Kroskoaren jatorrizko izenarekiko errespetua: “Minnehaha Euskadi”',
        en: 'Honors historic hull naming tradition via “Minnehaha Euskadi”',
      },
      {
        es: 'Bañera oceánica honda y segura para 250+ días bajo tecnología 1968',
        eu: 'Bainera sakon eta lehorra 1968ko teknologiarekin 250+ egunez nabigatzeko',
        en: 'Deep, dry cockpit engineered for 250+ days under 1968-only systems',
      },
    ],
  },
  'endurance-35': {
    id: 'endurance-35',
    name: 'Endurance 35 Ketch / Cutter',
    designer: 'Peter Ibold',
    yearDesigned: {
      es: 'Diseño de 1971 (Cumple Regla Pre-1988)',
      eu: '1971ko Diseinua (1988 Aurreko Araua)',
      en: '1971 Design (Pre-1988 GGR Legal)',
    },
    rig: {
      es: 'Queche / Cúter de Expedición Oceánica',
      eu: 'Ozeano Espedizioko Ketch / Kuterra',
      en: 'Ocean Cruising Ketch / Cutter',
    },
    heritage: {
      es: 'Clásico de Peter Ibold muy accesible en astilleros cantábricos y europeos para refit',
      eu: 'Peter Ibolden klasikoa, Kantauriko eta Europako ontzioletan refita egiteko aproposa',
      en: 'Peter Ibold classic ideal for heavy structural refit in Basque or Spanish yards',
    },
    loa: '35 ft 0 in (10.67 m)',
    lwl: '27 ft 4 in (8.33 m)',
    beam: '11 ft 0 in (3.35 m)',
    draft: '5 ft 2 in (1.57 m)',
    displacement: '19,800 lbs (8,981 kg)',
    ballast: '7,600 lbs Encapsulado (38.4%)',
    sailArea: '740 sq ft (68.7 m²)',
    keelType: {
      es: 'Quilla Corrida de Desplazamiento Pesado',
      eu: 'Desplazamendu Handiko Gila Luzea',
      en: 'Full Heavy-Displacement Bluewater Keel',
    },
    summary: {
      es: 'Si el presupuesto auditado aconseja adquirir una unidad europea para refit integral local, el Endurance 35 de Peter Ibold ofrece gran capacidad de estiba para 250 días de víveres, equilibrio en queche bajo veleta de viento de 1968 y ejecución directa en astilleros vascos o del norte peninsular.',
      eu: 'Aurrekontu zehatzak Europako unitate bat bertako ontziolan berritzea gomendatzen badu, Peter Ibolden Endurance 35ak 250 eguneko hornidurarentzako bolumena eta euskal ontzioletan bertan refit industriala garatzeko aukera bikaina eskaintzen ditu.',
      en: 'Should the detailed campaign budget favor a local yard build, Peter Ibold’s Endurance 35 provides vast 250-day provisioning volume, balanced ketch handling under a 1968 windvane, and direct refit execution in Basque/Iberian boatyards.',
    },
    strengths: [
      {
        es: 'Aparejo repartido ideal para gobierno con veleta mecánica de 1968',
        eu: '1968ko haize-veletarekin oreka bikaina ematen duen apareju banatua',
        en: 'Split ketch rig delivers rock-solid balance under 1968 windvane',
      },
      {
        es: 'Generosa capacidad de estiba para víveres y repuestos en 30.000 millas',
        eu: '250+ eguneko hornidura eta ordezko piezentzako edukiera zabala',
        en: 'Generous stowage volume for 250+ days of solo stores & spare rigging',
      },
      {
        es: 'Viabilidad directa de refit y transferencia técnica en astilleros de Euskadi',
        eu: 'Euskadiko ontzioletan bertan refita eta berrikuntza gauzatzeko egokitasuna',
        en: 'Strong European availability for turnkey refit in Basque maritime yards',
      },
    ],
  },
};

export const HULL_SWATCHES = [
  {
    id: 'cantabrian-navy',
    name: { es: 'Azul Cantábrico', eu: 'Kantauri Urdina', en: 'Cantabrian Navy' },
    hex: '#0B1D36',
    cove: '#D4A253',
  },
  {
    id: 'euskadi-crimson',
    name: { es: 'Carmesí Euskadi', eu: 'Euskadi Gorria', en: 'Euskadi Heritage Crimson' },
    hex: '#6E1420',
    cove: '#F0C97E',
  },
  {
    id: 'basque-emerald',
    name: { es: 'Verde Roble Vasco', eu: 'Berde Ozeanikoa', en: 'Basque Emerald' },
    hex: '#0D3327',
    cove: '#D4A253',
  },
  {
    id: 'carbon-obsidian',
    name: { es: 'Obsidiana Austral', eu: 'Hegoaldeko Beltza', en: 'Storm Obsidian' },
    hex: '#141920',
    cove: '#E85D2A',
  },
  {
    id: 'atlantic-slate',
    name: { es: 'Pizarra Vizcaína', eu: 'Bizkaiko Arbela', en: 'Atlantic Slate' },
    hex: '#1D334A',
    cove: '#F4F1EA',
  },
] as const;

export const ROUTE_LEGS: RouteLeg[] = [
  {
    id: 1,
    name: {
      es: "Les Sables-d'Olonne → Islas Canarias",
      eu: "Les Sables-d'Olonne → Kanariar Uharteak",
      en: "Les Sables-d'Olonne → Canary Islands",
    },
    region: {
      es: 'Golfo de Vizcaya y Atlántico Norte (Puerto de Ugarte 92–93)',
      eu: 'Bizkaiko Golkoa eta Ipar Atlantikoa (Ugartek erabilitako portua)',
      en: 'Bay of Biscay & North Atlantic (Ugarte 92–93 Heritage Channel)',
    },
    distanceNm: 1400,
    cumulativeNm: 1400,
    estDays: { es: 'Días 1 – 14', eu: '1 – 14. Egunak', en: 'Days 1 – 14' },
    coordinates: '46°29′N 01°47′W → 28°08′N 15°25′W',
    lat: 46.5,
    lon: -1.8,
    videoTimestampSec: 1.5,
    windSystem: {
      es: 'Borrascas de Vizcaya → Alisios Portugueses',
      eu: 'Bizkaiko denboraleak → Portugalgo alisioak',
      en: 'Autumn Biscay Gales → Portuguese Trades',
    },
    seaState: {
      es: 'Mar gruesa de plataforma continental',
      eu: 'Plataforma kontinentaleko olatu gogorrak',
      en: 'Steep Continental Shelf Swell',
    },
    gateType: 'start',
    brief: {
      es: 'Salida el 8 de septiembre de 2030 desde el mítico canal de Les Sables-d’Olonne, el mismo puerto de salida y llegada de José Luis de Ugarte en el Euskadi Europa 93 BBK.',
      eu: '2030eko irailaren 8an abiatuko da Les Sables-d’Olonneko kanaletik, José Luis de Ugartek 1992an Euskadi Europa 93 BBK ontzian erabilitako kai beretik.',
      en: 'Departing Les Sables-d’Olonne on September 8, 2030—the exact Vendée channel where José Luis de Ugarte started and finished the 1992–93 Vendée Globe.',
    },
  },
  {
    id: 2,
    name: {
      es: 'Calmas Ecuatoriales y Giro del Atlántico Sur',
      eu: 'Ekuatoreko Barealdia eta Hego Atlantikoa',
      en: 'Doldrums & South Atlantic Gyre',
    },
    region: {
      es: 'Atlántico Ecuatorial → Entrada a los Cuarenta Rugientes',
      eu: 'Ekuatorea → Berrogei Orrokolarien Sarrera',
      en: 'Equatorial Atlantic → Roaring Forties Entry',
    },
    distanceNm: 6200,
    cumulativeNm: 7600,
    estDays: { es: 'Días 15 – 68', eu: '15 – 68. Egunak', en: 'Days 15 – 68' },
    coordinates: '05°00′N 27°00′W → 34°21′S 18°28′E',
    lat: -18.0,
    lon: -28.0,
    videoTimestampSec: 6.2,
    windSystem: {
      es: 'Calmas ZCIT → Alisios del SE → Oestes',
      eu: 'ZCIT barealdiak → HE alisioak → Mendebaldeko haizeak',
      en: 'ITCZ Calms → SE Trades → Westerlies',
    },
    seaState: {
      es: 'Largas marejadas del Atlántico Sur',
      eu: 'Hego Atlantikoko olatu luzeak',
      en: 'Long South Atlantic Rollers',
    },
    gateType: 'waypoint',
    brief: {
      es: 'Con cálculos astronómicos de sextante (tecnología 1968) para rodear el anticiclón de Santa Elena hacia Brasil antes de caer al sur y virar al este.',
      eu: '1968ko sestante-kalkulu hutsez Santa Helenako antizikloia Brasil alderantz inguratu eta hego-ekialderantz jotzeko.',
      en: 'Pure 1968 celestial plotting around the St. Helena High off Brazil before crossing the Equator into the Southern Ocean westerlies.',
    },
  },
  {
    id: 3,
    name: {
      es: 'Puerta de Ciudad del Cabo y Buena Esperanza',
      eu: 'Lurmutur Hiria eta Itxaropen Onaren Atea',
      en: 'Cape Town & Cape of Good Hope Gate',
    },
    region: {
      es: 'Puerta de Entrega de Película en Sudáfrica',
      eu: 'Hegoafrikako Zinema-Bilketako Atea',
      en: 'South Africa Film Drop Gate',
    },
    distanceNm: 2600,
    cumulativeNm: 10200,
    estDays: { es: 'Días 68 – 86', eu: '68 – 86. Egunak', en: 'Days 68 – 86' },
    coordinates: '33°55′S 18°25′E',
    lat: -34.0,
    lon: 18.4,
    videoTimestampSec: 9.5,
    windSystem: {
      es: 'Temporales SE “Cape Doctor” y Corriente de Agulhas',
      eu: 'Cape Doctor denboraleak eta Agulhasko korrontea',
      en: 'Cape Doctor SE Gales & Agulhas Current',
    },
    seaState: {
      es: 'Zona crítica de olas cruzadas y rompientes',
      eu: 'Olatu gurutzatu arriskutsuen eremua',
      en: 'Notorious Steep Rogue-Wave Shelf',
    },
    gateType: 'film-gate',
    brief: {
      es: 'Cita de 90 minutos sin contacto físico ni suministros: entrega de carretes fílmicos, crónicas visuales de Euskadi y entrevistas por radio HF.',
      eu: 'Kontakturik eta hornidurarik gabeko 90 minutuko geldialdia: Euskadirako film-materiala eta HF irrati bidezko kronikak jasotzeko.',
      en: 'Non-contact 90-minute media gate where launches collect 16mm/digital film cans and audio logs showcasing Minnehaha Euskadi under Southern Ocean sail.',
    },
  },
  {
    id: 4,
    name: {
      es: 'Océano Índico · Cuarenta Rugientes',
      eu: 'Indiako Ozeanoa · Berrogei Orrokolariak',
      en: 'Indian Ocean Roaring Forties',
    },
    region: {
      es: 'Corredor de Kerguelen y Océano Austral',
      eu: 'Kerguelen Korridorea eta Hego Ozeanoa',
      en: 'Kerguelen & Southern Ocean Corridor',
    },
    distanceNm: 5900,
    cumulativeNm: 16100,
    estDays: { es: 'Días 87 – 125', eu: '87 – 125. Egunak', en: 'Days 87 – 125' },
    coordinates: '44°00′S 40°E → 43°30′S 146°E',
    lat: -45.0,
    lon: 85.0,
    videoTimestampSec: 13.4,
    windSystem: {
      es: 'Trenes ininterrumpidos de borrascas circumpolares',
      eu: 'Borraska zirkumpolarren etengabeko segida',
      en: 'Unbroken Circumpolar Low-Pressure Trains',
    },
    seaState: {
      es: 'Olas rompientes de 8 a 12 metros por la aleta',
      eu: '8–12 metroko olatu haustunak atzetik',
      en: '8–12 m Breaking Ocean Waves',
    },
    gateType: 'waypoint',
    brief: {
      es: 'Casi 6.000 millas bordeando la zona de exclusión de hielos. Aquí la robustez de los cascos anteriores a 1988 y la veleta de 1968 deciden la supervivencia.',
      eu: 'Ia 6.000 milia izotz-eremuaren ertzetik. Hemen 1988 aurreko kroskoaren sendotasunak eta 1968ko haize-veletak erabakitzen dute segurtasuna.',
      en: 'Nearly 6,000 miles of following gales along the Ice Exclusion Zone where pre-1988 hull integrity and 1968 mechanical windvane discipline decide everything.',
    },
  },
  {
    id: 5,
    name: {
      es: 'Puerta de Hobart / Storm Bay',
      eu: 'Hobart / Storm Bayeko Atea',
      en: 'Hobart / Storm Bay Film Gate',
    },
    region: {
      es: 'Punto de Control en Tasmania',
      eu: 'Tasmaniako Kontrol Puntua',
      en: 'Tasmania Checkpoint',
    },
    distanceNm: 1200,
    cumulativeNm: 17300,
    estDays: { es: 'Días 125 – 134', eu: '125 – 134. Egunak', en: 'Days 125 – 134' },
    coordinates: '42°53′S 147°19′E',
    lat: -42.9,
    lon: 147.3,
    videoTimestampSec: 16.5,
    windSystem: {
      es: 'Chubascos del Estrecho de Bass y frentes del Mar de Tasmania',
      eu: 'Bass itsasarteko zaparradak eta Tasmaniako fronteak',
      en: 'Bass Strait Squalls & Tasman Fronts',
    },
    seaState: {
      es: 'Mar cruzada y confusa de costa',
      eu: 'Kostaldeko itsaso nahasia',
      en: 'Confused Cross-Seas',
    },
    gateType: 'film-gate',
    brief: {
      es: 'Segunda gran puerta multimedia del hemisferio sur, donde se recogen los diarios del Índico y se renueva la narrativa internacional de la campaña.',
      eu: 'Hego hemisferioko bigarren komunikazio-atea, Indiako ozeanoko egunkariak jaso eta nazioarteko jarraipena elikatzeko.',
      en: 'Second southern film gate collecting Indian Ocean survival diaries and driving mid-race international broadcast engagement.',
    },
  },
  {
    id: 6,
    name: {
      es: 'Punto Nemo y Cabo de Hornos',
      eu: 'Nemo Puntua eta Hornos Lurmuturra',
      en: 'Point Nemo & Cape Horn',
    },
    region: {
      es: 'Cincuenta Aulladores · Pacífico Sur a Tierra del Fuego',
      eu: 'Berrogeita Hamar Ulukariak · Hego Pazifikotik Suaren Lurraldera',
      en: 'Furious Fifties · South Pacific to Tierra del Fuego',
    },
    distanceNm: 5600,
    cumulativeNm: 22900,
    estDays: { es: 'Días 135 – 186', eu: '135 – 186. Egunak', en: 'Days 135 – 186' },
    coordinates: '48°52′S 123°23′W → 55°58′S 67°17′W',
    lat: -55.9,
    lon: -67.3,
    videoTimestampSec: 21.0,
    windSystem: {
      es: 'Temporales de 50–65 nudos del Oeste',
      eu: 'Mendebaldeko 50–65 korapiloko ekaitzak',
      en: '50–65 kt Storm-Force Westerlies',
    },
    seaState: {
      es: 'Olas gigantescas de 15 m sobre el talud de Hornos',
      eu: '15 metroko olatu erraldoiak Hornosko ezpondan',
      en: '15 m Mountainous Cape Horn Breakers',
    },
    gateType: 'cape',
    brief: {
      es: 'Paso por el Punto Nemo (2.688 km del ser humano más cercano) antes de doblar el Cabo de Hornos en la estela de Elcano y José Luis de Ugarte.',
      eu: 'Nemo Puntutik igaro (gertueneko gizakitik 2.688 km-ra) Hornos lurmuturra igaro aurretik, Elkano eta Ugarteren bide berean.',
      en: 'Passing Point Nemo (2,688 km from the nearest human) before rounding Cape Horn—where Magallanes-Elcano, Ugarte, and GGR converge.',
    },
  },
  {
    id: 7,
    name: {
      es: 'Remontada Atlántica y Meta en Les Sables',
      eu: 'Atlantikoko Igoera eta Les Sableseko Helmuga',
      en: 'Atlantic Ascent & Les Sables Finish',
    },
    region: {
      es: 'Malvinas → Azores → Regreso al Golfo de Vizcaya',
      eu: 'Malvinak → Azoreak → Bizkaiko Golkora Itzulera',
      en: 'Falklands → Azores → Biscay Return',
    },
    distanceNm: 7100,
    cumulativeNm: 30000,
    estDays: { es: 'Días 187 – 250+', eu: '187 – 250+ Egunak', en: 'Days 187 – 250+' },
    coordinates: '51°41′S 57°51′W → 46°29′N 01°47′W',
    lat: 16.0,
    lon: -33.0,
    videoTimestampSec: 26.2,
    windSystem: {
      es: 'Pampero → Alisios → Golfo de Vizcaya',
      eu: 'Pampero → Alisioak → Bizkaiko Golkoa',
      en: 'Pampero Winds → Trade Winds → Biscay Home',
    },
    seaState: {
      es: 'De las calmas tropicales al mar de fondo primaveral',
      eu: 'Barealdi tropikaletatik udaberriko itsas zabalera',
      en: 'Tropical Heat to Spring Atlantic Swells',
    },
    gateType: 'finish',
    brief: {
      es: 'Siete mil millas finales de regreso por el Atlántico hasta cruzar la meta en Les Sables-d’Olonne y proyectar la llegada triunfal a aguas de Euskadi.',
      eu: 'Azken zazpi mila miliak Les Sables-d’Olonneko helmugaraino, Euskadiko kostaldeko harrera historikoari begira.',
      en: 'Seven thousand miles north through every ocean climate to cross the Les Sables finish line and sail triumphantly home to Basque waters.',
    },
  },
];

export const TECH_RULES: Array<{
  eraTag: LocalizedText;
  category: LocalizedText;
  allowed: LocalizedText;
  banned: LocalizedText;
}> = [
  {
    eraTag: { es: 'TECNOLOGÍA 1968', eu: '1968KO TEKNOLOGIA', en: '1968 TECH RULE' },
    category: { es: 'Navegación Astronómica', eu: 'Astronomia Nabigazioa', en: 'Navigation' },
    allowed: {
      es: 'Sextante marino de latón, cartas náuticas en papel, Almanaque Náutico y cronómetro mecánico (estándar 1968)',
      eu: 'Brontzezko sestantea, paperezko kartak, almanaka nautikoa eta kronometro mekanikoa (1968ko araua)',
      en: 'Brass marine sextant, paper ocean charts, Nautical Almanac & mechanical chronometer (1968 spec)',
    },
    banned: {
      es: 'Plotters GPS, cartas electrónicas digitales, apps de posicionamiento o tecnología posterior a 1968',
      eu: 'GPS ploterrak, karta digitalak edo 1968 osteko nabigazio elektroniko guztia',
      en: 'GPS chartplotters, digital waypoints, electronic chart displays or 1980s digital nav',
    },
  },
  {
    eraTag: { es: 'TECNOLOGÍA 1968', eu: '1968KO TEKNOLOGIA', en: '1968 TECH RULE' },
    category: { es: 'Gobierno y Timón', eu: 'Lemaren Gobernua', en: 'Steering' },
    allowed: {
      es: 'Veleta mecánica de viento (Hydrovane / servo-péndulo) y trimado manual de escotas sin electricidad',
      eu: 'Haize-veleta mekanikoa (Hydrovane / pendulua) eta eskuzko trimatua elektrizitaterik gabe',
      en: 'Pure mechanical windvane self-steering & hand-trimmed sheets (zero electricity)',
    },
    banned: {
      es: 'Pilotos automáticos eléctricos o electrónicos, actuadores hidráulicos o sensores digitales de rumbo',
      eu: 'Piloto automatiko elektrikoak, aktuatzaile hidraulikoak eta norabide-sentsore digitalak',
      en: 'Electric autopilots, hydraulic actuators, or digital fluxgate heading sensors',
    },
  },
  {
    eraTag: { es: 'TECNOLOGÍA 1968', eu: '1968KO TEKNOLOGIA', en: '1968 TECH RULE' },
    category: { es: 'Comunicaciones y Clima', eu: 'Komunikazioak', en: 'Communications' },
    allowed: {
      es: 'Radio de voz HF/SSB, partes meteorológicos por radiofax de voz/audio y baliza de emergencia precintada por GGR HQ',
      eu: 'HF/SSB ahots-irratia, audio bidezko eguraldi parteak eta GGRak zigilatutako segurtasun-baliza',
      en: 'HF/SSB voice radio, weather fax, cassette logs & sealed HQ-only emergency tracker',
    },
    banned: {
      es: 'Internet Starlink, software de routing meteorológico o descarga de ficheros GRIB',
      eu: 'Starlink internet bidezko konexioa, eguraldi routing softwarea edo GRIB artxiboak',
      en: 'Starlink/internet broadband, weather routing software, or GRIB downloads',
    },
  },
  {
    eraTag: { es: 'DISEÑO PRE-1988', eu: '1988 AURREKO DISEINUA', en: 'PRE-1988 HULL RULE' },
    category: { es: 'Arquitectura del Barco', eu: 'Ontziaren Arkitektura', en: 'Vessel Design' },
    allowed: {
      es: 'Cascos de serie en fibra anteriores a 1988, quilla corrida completa y 32–36 pies de eslora (ej. Cape George 36 Minnehaha / Endurance 35)',
      eu: '1988 aurreko diseinuko serieko beira-zuntzezko kroskoak, gila luze osoa eta 32–36 oin (adib. Cape George 36 / Endurance 35)',
      en: 'Pre-1988 full-keel production fiberglass designs, 32–36 ft LOA (e.g. Cape George 36 Minnehaha / Endurance 35)',
    },
    banned: {
      es: 'Foils de carbono, quillas pivotantes, cascos ligeros de regata moderna o planeadores IMOCA',
      eu: 'Karbonozko foilak, gila kulunkariak edo IMOCA motako ontzi arin modernoak',
      en: 'Carbon foils, canting keels, lightweight modern hulls or twin rudders',
    },
  },
];

export const SKIPPER_TIMELINE: Array<{
  period: string;
  title: LocalizedText;
  detail: LocalizedText;
}> = [
  {
    period: '2012 – 2017',
    title: {
      es: 'Cinco Años a Bordo de Gaia (1969)',
      eu: 'Bost Urte Gaia Ontzian (1969)',
      en: 'Five Years Aboard Gaia (1969 Dufour)',
    },
    detail: {
      es: 'Vida a bordo continua navegando en solitario por las Antillas Menores y completando su primer cruce atlántico en solitario en 2014 antes de que el huracán Irma destruyera Gaia en 2017.',
      eu: 'Antilla Txikietan zehar etengabe nabigatzen eta 2014an Atlantikoa bakarrik zeharkatzen, Irma urakanak 2017an ontzia suntsitu aurretik.',
      en: 'Full-time liveaboard single-handing across the Lesser Antilles and completing a solo 2014 Atlantic crossing prior to Hurricane Irma.',
    },
  },
  {
    period: '2017',
    title: {
      es: '2.000 NM en Hobie Cat 15 con Palo de Bambú',
      eu: '2.000 NM Hobie Cat 15ean Banbu-Mastarekin',
      en: '2,000 NM Hobie Cat 15 with Bamboo Mast',
    },
    detail: {
      es: 'Travesía oceánica desde Saint Maarten hasta Nassau en un catamarán de playa armado con mástil de bambú y vela tradicional: ingenio puro en mar abierto.',
      eu: 'Saint Maartenetik Nassaura banbu-mastarekin eta ohiko belarekin egindako zeharkaldia: ozeanoko asmamena egoera zailetan.',
      en: 'Sailed from Saint Maarten to Nassau aboard a beach catamaran rigged with a bamboo mast and crab-claw sail.',
    },
  },
  {
    period: '2018 – 2024',
    title: {
      es: 'Pacífico, Myanmar y Ártico de Svalbard',
      eu: 'Pazifikoa, Myanmar eta Svalbard Artikoa',
      en: 'Pacific Deliveries, Myanmar & Arctic Svalbard',
    },
    detail: {
      es: 'Entregas transoceánicas de Granada a Brisbane vía Panamá, chárter en el archipiélago de Mergui y primer oficial del velero de expedición Qilak por Noruega, Svalbard y el Mar de Barents.',
      eu: 'Grenadatik Brisbanera Pazifikoan zehar, Myanmarren charter lanak eta Qilak espedizio-ontziko lehen ofiziala Svalbard eta Barentseko itsasoan.',
      en: 'Skippered trans-Pacific deliveries from Grenada to Brisbane and served as first mate aboard expedition yacht Qilak across Norway, Svalbard & Barents Sea.',
    },
  },
  {
    period: '2026 – 2027',
    title: {
      es: 'Presupuesto Detallado, Web Personal y Refit',
      eu: 'Aurrekontu Xehatua, Web Pertsonala eta Refita',
      en: 'Audited Budget, Story Engine & Hull Refit',
    },
    detail: {
      es: 'Fase inmediata actual: elaboración del presupuesto completo partida por partida, lanzamiento de la web personal de crónicas y redes sociales, adquisición del barco (ej. Minnehaha / Endurance 35) y refit 1968 antes de fin de 2027.',
      eu: 'Uneko berehalako fasea: partida guztien aurrekontu zehatza, kontakizun web pertsonala eta sare sozialak martxan jartzea, ontzia eskuratzea eta 1968ko araura egokitzea 2027 amaierarako.',
      en: 'Current active stage: finalizing the line-by-line audited budget, launching Carlos’s personal adventure hub & social channels, acquiring the hull (e.g. Minnehaha / Endurance 35), and completing the 1968-spec refit by late 2027.',
    },
  },
  {
    period: '2028 – 2030',
    title: {
      es: 'Calificación Oceánica y Salida 08/09/2030',
      eu: 'Ozeano Frogaldiak eta 2030/09/08ko Irteera',
      en: 'Qualifying Miles & September 8, 2030 Start',
    },
    detail: {
      es: 'Pruebas de mar en el Cantábrico, encuentros culturales en Euskadi (Itsasmuseum, Elkano Fundazioa, ikastolas) y salida oficial de las 30.000 millas en Les Sables-d’Olonne.',
      eu: 'Kantauriko itsas probak, Euskadiko kultur ekitaldiak (Itsasmuseum, Elkano Fundazioa, ikastolak) eta Les Sables-d’Olonneko irteera ofiziala.',
      en: 'Bay of Biscay sea trials, Basque cultural & school activations, VIP hospitality, and crossing the Les Sables-d’Olonne start line.',
    },
  },
];

export const ODYSSEY_BENEFITS: SponsorshipBenefit[] = [
  {
    id: 'campaign-naming',
    title: {
      es: 'Denominación Oficial y Estela Euskadi',
      eu: 'Kanpainaren Izen Ofiziala: Euskadi',
      en: 'Official Basque Campaign Naming',
    },
    subtitle: {
      es: '“Minnehaha Euskadi – Carlos Torre – Golden Globe Race”',
      eu: '“Minnehaha Euskadi – Carlos Torre – Golden Globe Race”',
      en: '“Minnehaha Euskadi – Carlos Torre – Golden Globe Race”',
    },
    icon: 'Award',
    highlight: {
      es: 'Presencia en Clasificación Mundial y Prensa Internacional',
      eu: 'GGR Munduko Sailkapenean eta Nazioarteko Prentsan',
      en: 'Global GGR Leaderboard & International Broadcast Identity',
    },
    detail: {
      es: 'La marca Euskadi encabeza los partes oficiales de la GGR, mapas de seguimiento YB en vivo y despachos en más de 100 países —renovando el eco global de Euskadi Europa 93 BBK.',
      eu: 'Euskadi izenak gidatzen ditu GGRko sailkapen ofizialak, YB jarraipen mapak eta 100 herrialde baino gehiagotako albisteak.',
      en: 'Euskadi leads official race leaderboards, live Yellowbrick tracker feeds, and international press across 100+ nations—reviving Euskadi Europa 93 BBK.',
    },
  },
  {
    id: 'boat-naming',
    title: {
      es: 'Pabellón Respetuoso en Casco y Mayor',
      eu: 'Krosko eta Bela Nagusiko Ikusgarritasuna',
      en: 'Hull & Mainsail Naming Tradition',
    },
    subtitle: {
      es: 'Fórmula Minnehaha Euskadi en ambos costados y vela mayor',
      eu: 'Minnehaha Euskadi formula bi alboetan eta bela nagusian',
      en: 'Minnehaha Euskadi emblazoned on topsides & Dacron main',
    },
    icon: 'Sailboat',
    highlight: {
      es: 'Embajador Flotante 250+ Días en los Tres Océanos',
      eu: '250+ Eguneko Enbaxadore Mugikorra Hiru Ozeanoetan',
      en: '250+ Days Moving Diplomatic Billboard Across 3 Oceans',
    },
    detail: {
      es: 'Al combinar el nombre histórico del casco ganador con Euskadi, el velero se convierte en un icono visual instantáneo en Ciudad del Cabo, Hobart, Cabo de Hornos y Les Sables.',
      eu: 'Ontzi irabazlearen izen historikoa Euskadirekin elkartzean, ikur bisual indartsua bihurtzen da Lurmutur Hirian, Hobarten eta Hornosen.',
      en: 'Combining a winning hull’s historic name with Euskadi ensures respect for maritime heritage while maximizing photography impact across Cape Town, Hobart & Cape Horn.',
    },
  },
  {
    id: 'cultural-trilogy',
    title: {
      es: 'Relato Cultural Elcano · Ugarte · 2030',
      eu: 'Elkano · Ugarte · 2030 Kultur Kontakizuna',
      en: 'Elcano · Ugarte · 2030 Cultural Trilogy',
    },
    subtitle: {
      es: 'Puente vivo con Itsasmuseum Bilbao y Elkano Fundazioa',
      eu: 'Zubia Itsasmuseum Bilbao eta Elkano Fundazioarekin',
      en: 'Living Bridge With Itsasmuseum Bilbao & Elkano Fundazioa',
    },
    icon: 'Compass',
    highlight: {
      es: 'Legado Documental e Historiografía Marítima Vasca',
      eu: 'Euskal Itsasondarearen Dokumental eta Artxiboa',
      en: 'Museum Exhibitions & Centennial Basque Maritime Archive',
    },
    detail: {
      es: 'Exposiciones itinerantes entre Getaria, Getxo, Donostia, Pasaia y Bilbao conectando físicamente el Euskadi Europa 93 BBK con la expedición 2030 y la gesta de Elcano.',
      eu: 'Getaria, Getxo, Donostia, Pasaia eta Bilbo lotuko dituzten erakusketak, Euskadi Europa 93 BBK eta 2030eko erronka uztartuz.',
      en: 'Joint exhibitions linking Getaria, Bilbao’s Itsasmuseum (home of Euskadi Europa 93 BBK), Pasaia, and Les Sables-d’Olonne in one continuous narrative.',
    },
  },
  {
    id: 'co-skipper-media',
    title: {
      es: 'Motor Mediático Multi-Año y “GGR Window”',
      eu: 'Urte Anitzeko Dokumental eta Sare Motorra',
      en: 'Multi-Year Content Engine & “GGR Window”',
    },
    subtitle: {
      es: 'Web de aventuras de Carlos + diarios de refit + directos',
      eu: 'Carlosen abentura-weba + refit egunerokoa + zuzeneko konexioak',
      en: 'Personal Chronicle Hub + Refit Diaries + Monthly Sat Feeds',
    },
    icon: 'Film',
    highlight: {
      es: 'Audiencia GGR en Máximos Históricos Rumbo a 2030',
      eu: 'GGR Audientzia Inoizko Gorenean 2030erantz',
      en: 'Booming Audience Verified by Meltwater & 2026 Live Surge',
    },
    detail: {
      es: 'Desde la web personal previa y vídeos de preparación hasta entregas de cine 16mm en puertas oceánicas y visibilidad internacional en español, euskera e inglés.',
      eu: 'Aurretiazko web pertsonaletik eta prestaketa bideoetatik ozeano-ateetako 16mm-ko entrega zinematografikoetaraino, hiru hizkuntzatan.',
      en: 'Trilingual media pipeline (ES/EU/EN) running from pre-refit stories through 16mm/digital film drops at Cape Town and Hobart.',
    },
  },
  {
    id: 'basque-economy',
    title: {
      es: 'Diplomacia Basque Country e Industria Naval',
      eu: 'Basque Country Diplomazia eta Itsas Industria',
      en: 'Basque Country Diplomacy & Marine Yards',
    },
    subtitle: {
      es: 'Refit en astilleros cantábricos y proyección internacional',
      eu: 'Euskal ontzioletako lana eta nazioarteko turismo-sustapena',
      en: 'Local Yard Execution & Global Destination Positioning',
    },
    icon: 'ShieldCheck',
    highlight: {
      es: 'Retorno Directo al Clúster Marítimo y Turismo de Calidad',
      eu: 'Itsas Klusterrerako eta Kalitatezko Turismoarako Itzulera',
      en: 'Direct Economic Return to Basque Maritime Engineering',
    },
    detail: {
      es: 'Priorizar ingeniería, velería, carpintería de ribera y equipamiento técnico dentro del ecosistema industrial vasco para que cada euro del refit refuerce tejido productivo propio.',
      eu: 'Euskal ontzigintza, belagintza eta ingeniaritza lehenestea refit prozesuan, inbertsioaren zatirik handiena bertan geratzeko.',
      en: 'Anchoring refit craftsmanship, sailmaking, rigging engineering, and expedition provisions inside the Basque maritime ecosystem.',
    },
  },
  {
    id: 'hospitality-start',
    title: {
      es: 'Hospitalidad VIP en Les Sables-d’Olonne y Llegada',
      eu: 'VIP Harrera Les Sables-d’Olonnen eta Euskadin',
      en: 'Les Sables-d’Olonne Diplomatic & Finish Hospitality',
    },
    subtitle: {
      es: 'Mismo escenario francés donde brilló Ugarte hace 37 años',
      eu: 'Duela 37 urte Ugartek distira egin zuen toki bera',
      en: 'Start Line Delegation (240K+ Visitors) & Basque Welcome',
    },
    icon: 'Mic',
    highlight: {
      es: 'Cumbre Empresarial y Cultural en la Villa de Salida',
      eu: 'Erakunde eta Enpresa Ordezkaritza Irteera Herrian',
      en: 'Executive & Diplomatic Hosting at Race Village + Return',
    },
    detail: {
      es: 'Espacio de representación institucional y encuentros comerciales en la Villa GGR (240.000 visitantes en 2022–23), culminando con la escala triunfal en puertos vascos en 2031.',
      eu: 'Ordezkaritza-gunea GGR irteera herrian (240.000 bisitari) eta 2031ko Euskadiko portuetako harrera instituzionala.',
      en: 'Institutional hosting at the 240,000-visitor Race Village alongside Basque business delegations, culminating in a homecoming tour across Basque ports.',
    },
  },
  {
    id: 'ikastolas-youth',
    title: {
      es: 'Programa Educativo en Ikastolas y Eskolak',
      eu: 'Ikastola eta Eskola Sareko Hezkuntza Programa',
      en: 'Youth STEM & Ocean Education (Ikastolak)',
    },
    subtitle: {
      es: 'Astronomía náutica, ciencia climática y valores en euskera',
      eu: 'Itsas astronomia, zientzia eta euskal balioak ikasgeletan',
      en: 'Celestial Math, Ocean Ecology & analog Grit in Classrooms',
    },
    icon: 'HeartHandshake',
    highlight: {
      es: 'Conexión Radio SSB y Material Didáctico Trilingüe',
      eu: 'Irrati Konexioak eta Material Didaktiko Hirueleduna',
      en: 'Classroom SSB Connects & Trilingual Educational Kits',
    },
    detail: {
      es: 'Unidades didácticas sobre Elcano, Ugarte, física de las mareas y cálculo con sextante para centros escolares de Bizkaia, Gipuzkoa y Álava durante todo el curso 2030–31.',
      eu: 'Elkano, Ugarte, mareen fisika eta sestante bidezko kalkulua Bizkaiko, Gipuzkoako eta Arabako ikastetxeetan 2030–31 ikasturtean zehar.',
      en: 'Hands-on curriculum modules on Elcano, Ugarte, ocean meteorology, and sextant geometry for schools across Bizkaia, Gipuzkoa, and Araba.',
    },
  },
];

const CO_ANCHOR_TIER_NAME: LocalizedText = {
  es: 'Co-Patrono “Modelo BBK”',
  eu: 'Ko-Babesle “BBK Eredua”',
  en: 'Co-Anchor Partner (“BBK Model”)',
};

const SUPPORTING_TIER_DEFS: Array<Omit<SupportingTier, 'allocation'>> = [
  {
    id: 'co-anchor-bbk',
    name: CO_ANCHOR_TIER_NAME,
    badge: {
      es: 'ALIANZA HISTÓRICA 1993',
      eu: '1993KO ALIANTZA HISTORIKOA',
      en: 'HISTORIC 1993 ALLIANCE',
    },
    price: perLang((lang) => formatEur(FUNDING_PLAN.principalEur, lang)),
    terms: { es: 'Co-Denominación', eu: 'Ko-Izena', en: 'Co-Naming' },
    availability: availabilityText(FUNDING_PLAN.principalPositions),
    summary: {
      es: 'Al igual que BBK acompañó al Gobierno Vasco en el Euskadi Europa 93 BBK, una fundación, entidad financiera o grupo tractor vasco comparte protagonismo en casco y relato.',
      eu: '1993an BBK-k Eusko Jaurlaritzarekin egin bezala, euskal fundazio edo talde industrial batek protagonismoa partekatzen du kroskoan eta kontakizunean.',
      en: 'Echoing how BBK co-anchored Euskadi Europa 93 BBK alongside Gobierno Vasco, one flagship Basque foundation or industrial group shares hull and media billing.',
    },
    deliverables: [
      {
        es: 'Presencia co-titular en aletas del casco y traje oceánico del patrón',
        eu: 'Kroskoaren atzealdean eta patroiaren ekipoan baterako presentzia',
        en: 'Co-headline placement on aft hull quarters & skipper ocean foulies',
      },
      {
        es: 'Contenido de marca compartida durante toda la campaña: refit, pruebas de mar y regata',
        eu: 'Marka partekatuko edukia kanpaina osoan: refita, itsas probak eta lasterketa',
        en: 'Co-branded content throughout the campaign: refit, sea trials and race',
      },
      {
        es: 'Ciclo conjunto de conferencias y actos en Itsasmuseum Bilbao / Donostia',
        eu: 'Hitzaldi eta ekitaldi zikloa Itsasmuseum Bilbaon eta Donostian',
        en: 'Executive speaking & civic events across Bilbao, Donostia & Vitoria-Gasteiz',
      },
      {
        es: 'Derechos completos de archivo documental en 16mm y fotografía austral',
        eu: '16mm-ko dokumental-artxibo eta ozeano-argazkien eskubide osoak',
        en: 'Full commercial licensing of Southern Ocean photography & refit films',
      },
      {
        es: 'Delegación VIP privada en Les Sables-d’Olonne (salida y llegada)',
        eu: 'VIP ordezkaritza pribatua Les Sables-d’Olonneko irteera eta helmugan',
        en: 'Private VIP hospitality delegation at Les Sables start & finish',
      },
    ],
    accent: 'brass',
  },
  {
    id: 'sail-partner',
    name: {
      es: 'Socio de Vela',
      eu: 'Bela Bazkidea',
      en: 'Sail Partner',
    },
    badge: {
      es: 'VELAMEN',
      eu: 'BELAK',
      en: 'SAIL WARDROBE',
    },
    price: perLang((lang) => formatEur(FUNDING_PLAN.sailPartnerEur, lang)),
    terms: { es: 'Por Socio', eu: 'Bazkide Bakoitzeko', en: 'Per Partner' },
    availability: availabilityText(FUNDING_PLAN.sailPartnerPositions),
    // The sail-logo promise has not been checked against the Notice of Race:
    // every sentence that makes it must keep the organiser's-rules condition.
    summary: {
      es: 'El logotipo del socio va en una de las velas del barco, además de la vela mayor de la Alianza Título y nunca en su lugar, sujeto a las normas de publicidad del organizador de la regata. Se ve en la cobertura de la salida y la llegada, en las imágenes de cine y dron y en los contenidos propios de la campaña.',
      eu: 'Bazkidearen logoa ontziaren beletako batean doa, Izenburu Aliantzaren bela nagusiaz gain eta inoiz ez haren ordez, lasterketaren antolatzailearen publizitate-arauen mende. Irteerako eta helmugako estalduran, zinema- eta drone-irudietan eta kanpainaren beraren edukietan ikusten da.',
      en: 'The partner’s logo is carried on one of the boat’s sails, in addition to the Title Alliance’s mainsail and never replacing it, subject to the race organiser’s advertising rules. It is seen in the start and finish coverage, in film and drone footage and in the campaign’s own content.',
    },
    deliverables: [
      {
        es: 'Logotipo en una vela: vela de proa, trinqueta o vela de portantes, en la posición acordada con la campaña, sujeto a las normas de publicidad del organizador de la regata',
        eu: 'Logoa bela batean: brankako bela, trinketa edo popako haizerako bela, kanpainarekin adostutako kokapenean, lasterketaren antolatzailearen publizitate-arauen mende',
        en: 'Logo on one sail: a headsail, the staysail or a downwind sail, in a position agreed with the campaign, subject to the race organiser’s advertising rules',
      },
      {
        es: 'Logotipo y ficha del socio en la web y las redes sociales de la campaña',
        eu: 'Logoa eta bazkidearen fitxa kanpainaren webgunean eta sare sozialetan',
        en: 'Logo and partner profile on the campaign website and social channels',
      },
      {
        es: 'Invitaciones a la hospitalidad de la campaña en la salida y la llegada, en Les Sables-d’Olonne',
        eu: 'Kanpainaren harrera-ekitaldietarako gonbidapenak Les Sables-d’Olonneko irteeran eta helmugan',
        en: 'Invitations to the campaign’s hospitality at the start and finish in Les Sables-d’Olonne',
      },
      {
        es: 'Derecho a usar una selección de fotografía y vídeo de la campaña en la comunicación propia del socio',
        eu: 'Kanpainako argazki eta bideo sorta bat bazkidearen beraren komunikazioan erabiltzeko eskubidea',
        en: 'Right to use a selection of campaign photography and film in the partner’s own communications',
      },
    ],
    accent: 'chalk',
  },
  {
    id: 'basque-cluster-supplier',
    name: {
      es: 'Proveedor Oficial Clúster Naval Vasco',
      eu: 'Euskal Itsas Klusterraren Hornitzailea',
      en: 'Basque Cluster Official Supplier',
    },
    badge: {
      es: 'EXCLUSIVIDAD DE CATEGORÍA',
      eu: 'KATEGORIA ESKLUSIBOA',
      en: 'CATEGORY EXCLUSIVITY',
    },
    terms: {
      es: 'Equipamiento Técnico / Suministros + Activación',
      eu: 'Ekipamendu Teknikoa / Hornidura + Aktibazioa',
      en: 'Equipment, Sails, Gear or Nutrition + Activation',
    },
    summary: {
      es: 'Exclusividad sectorial para empresas de ingeniería marítima, velería, ropa térmica, herramientas, óptica o alimentación liofilizada probada en condiciones límite de 1968.',
      eu: 'Esklusibotasuna itsas ingeniaritza, arropa tekniko, erreminta edo elikagai-enpresentzat, 1968ko baldintza gogorrenetan probatua.',
      en: 'Sector exclusivity for Basque or international brands supplying foul-weather gear, Dacron sails, mechanical hardware, tools, or expedition nutrition.',
    },
    deliverables: [
      {
        es: 'Sello “Proveedor Técnico Oficial Minnehaha Euskadi GGR 2030”',
        eu: '“Minnehaha Euskadi GGR 2030 Hornitzaile Ofiziala” zigilua',
        en: 'Exclusive “Official Supplier to Minnehaha Euskadi GGR 2030” category lock',
      },
      {
        es: 'Validación extrema R&D documentada a 60 nudos en Cabo de Hornos',
        eu: '60 korapiloko haizeetan frogatutako I+G baliozkotze dokumentala',
        en: 'Documented R&D durability proof recorded through Point Nemo & Cape Horn',
      },
      {
        es: 'Integración en la web personal de Carlos Torre y capítulos de refit',
        eu: 'Carlosen web pertsonalean eta refit bideoetan agerpen teknikoa',
        en: 'Feature case studies in Carlos’s adventure site & YouTube refit episodes',
      },
      {
        es: 'Emblema en escotilla de cubierta y kit técnico oficial',
        eu: 'Emblema ontziko eskotilan eta ekipamendu ofizialean',
        en: 'Logo placement on deck hatch & partner technical dossier',
      },
    ],
    accent: 'flare',
  },
  {
    id: 'cultural-institutional-partner',
    name: {
      es: 'Socio Cultural / Ayuntamientos y Clubes',
      eu: 'Kultur Bazkidea / Udalak eta Klubak',
      en: 'Cultural, Municipal & Maritime Club Partner',
    },
    badge: {
      es: 'RED TERRITORIAL EUSKADI',
      eu: 'LURRALDE SAREA EUSKADI',
      en: 'BASQUE NETWORK TIER',
    },
    price: perLang(
      (lang) =>
        `${formatEur(FUNDING_PLAN.supportingMinEur, lang)} – ${formatEur(FUNDING_PLAN.supportingMaxEur, lang)}`
    ),
    terms: { es: 'Convenio Institucional', eu: 'Erakunde Hitzarmena', en: 'Institutional Accord' },
    summary: {
      es: 'Diseñado para puertos históricos, ayuntamientos costeros, clubes náuticos y entidades culturales que deseen formar parte oficial de la gesta y acoger al barco tras el refit.',
      eu: 'Portu historiko, kostaldeko udal, klub nautiko eta kultur elkarteentzat pentsatua, zeharkaldian eta aurkezpenetan parte hartzeko.',
      en: 'Designed for coastal municipalities, maritime museums, yacht clubs, and cultural institutions hosting sea-trial stopovers and community events.',
    },
    deliverables: [
      {
        es: 'Escudo en el muro oficial de aliados, mapa de ruta y crónicas sociales',
        eu: 'Aliatuen horma ofizialean, mapan eta kronika sozialetan presentzia',
        en: 'Institutional crest across website, route briefs & supporter communications',
      },
      {
        es: 'Encuentro con el patrón y jornada de puertas abiertas antes de partir',
        eu: 'Patroiarekin topaketa eta ate irekiak itsasoratu aurretik',
        en: 'Dedicated skipper appearance & local boat stopover reception',
      },
      {
        es: 'Acceso trimestral al avance del presupuesto auditado y calendario de refit',
        eu: 'Hiruhileko txosten zehatzak aurrekontuaz eta refit egutegiaz',
        en: 'Quarterly campaign audit briefings & Fireside Chat invitations',
      },
      {
        es: 'Conexión educativa exclusiva para escuelas locales del municipio',
        eu: 'Herriko ikastetxeentzako hezkuntza-konexio zuzena',
        en: 'Local school curriculum activation linking town & Southern Ocean',
      },
    ],
    accent: 'mist',
  },
];

export const SUPPORTING_TIERS: SupportingTier[] = SUPPORTING_TIER_DEFS.map((tier) => {
  const { price, terms } = tier;
  return {
    ...tier,
    allocation: price ? perLang((lang) => `${price[lang]} · ${terms[lang]}`) : terms,
  };
});

const fundingShare = (
  id: FundingShare['id'],
  eur: number,
  label: LocalizedText,
  amount: LocalizedText
): FundingShare => {
  const pct = Math.round((eur / FUNDING_PLAN.totalEur) * 100);
  // Percent notation as this file already writes it: "30%" in Spanish and English, "%30" in Basque.
  return { id, eur, label, amount, pct, share: { es: `${pct}%`, eu: `%${pct}`, en: `${pct}%` } };
};

/** The three parts that add up to FUNDING_PLAN.totalEur, in the order they are drawn. */
export const FUNDING_SHARES: FundingShare[] = [
  fundingShare(
    'title',
    FUNDING_PLAN.titleMinEur,
    { es: 'Alianza Título', eu: 'Izenburu Aliantza', en: 'Title Alliance' },
    {
      es: `desde ${formatEur(FUNDING_PLAN.titleMinEur, 'es')}`,
      eu: `gutxienez ${formatEur(FUNDING_PLAN.titleMinEur, 'eu')}`,
      en: `from ${formatEur(FUNDING_PLAN.titleMinEur, 'en')}`,
    }
  ),
  fundingShare(
    'principal',
    FUNDING_PLAN.principalEur,
    CO_ANCHOR_TIER_NAME,
    perLang((lang) => formatEur(FUNDING_PLAN.principalEur, lang))
  ),
  fundingShare(
    'sail',
    FUNDING_PLAN.sailPartnerPositions * FUNDING_PLAN.sailPartnerEur,
    { es: 'Socios de Vela', eu: 'Bela Bazkideak', en: 'Sail Partners' },
    perLang((lang) => `${FUNDING_PLAN.sailPartnerPositions} × ${formatEur(FUNDING_PLAN.sailPartnerEur, lang)}`)
  ),
];

// The three commitments must add up to the campaign total. Change them together.
if (FUNDING_SHARES.reduce((sum, part) => sum + part.eur, 0) !== FUNDING_PLAN.totalEur) {
  console.warn('FUNDING_PLAN: title, co-anchor and sail-partner amounts do not add up to totalEur.');
}

/** What the budget pays for. Categories only: the owner has given no split by category. */
export const BUDGET_COVERS: LocalizedText[] = [
  {
    es: 'La compra del barco y su puesta a punto: refit, aparejo, velas y equipo de seguridad',
    eu: 'Ontzia erostea eta hobetzea: refita, aparailua, belak eta segurtasun-ekipamendua',
    en: 'Buying the boat and upgrading her: refit, rig, sails and safety equipment',
  },
  {
    es: `${FUNDING_PLAN.seaTrialSeasons} temporadas de pruebas de mar: probar y volver a probar antes de la salida`,
    eu: `${FUNDING_PLAN.seaTrialSeasons} denboraldi itsas probetan: probatu eta berriro probatu irteeraren aurretik`,
    en: `${FUNDING_PLAN.seaTrialSeasons} seasons of sea trials: testing and re-testing before the start`,
  },
  {
    es: `El patrón dedicado a la campaña a tiempo completo: ${FUNDING_PLAN.years} años de preparación y la regata`,
    eu: `Patroia kanpainan lanaldi osoz: ${FUNDING_PLAN.years} urteko prestaketa eta lasterketa`,
    en: `The skipper working on the campaign full time: ${FUNDING_PLAN.years} years of preparation, then the race`,
  },
  {
    es: 'La inscripción en la regata, la logística y el relato de la campaña',
    eu: 'Lasterketako izen-ematea, logistika eta kanpainaren kontakizuna',
    en: 'Race entry, logistics and telling the story of the campaign',
  },
  {
    es: 'Una reserva para imprevistos, porque un barco veterano y un recorrido de 30.000 millas siempre traen costes no previstos',
    eu: 'Ezustekoetarako erreserba, ontzi zahar batek eta 30.000 miliako ibilbide batek beti dakartzatelako aurreikusi gabeko kostuak',
    en: 'A contingency reserve, because an old boat and a 30,000-mile course always bring unplanned costs',
  },
];

export const NAUTICAL_MILE_MILESTONES: Array<{
  nm: number;
  eur: number;
  unlocks: LocalizedText;
}> = [
  {
    nm: 25,
    eur: 250,
    unlocks: {
      es: 'Juego de Cartas Oceánicas de Papel y Almanaque Náutico (Regla 1968)',
      eu: 'Paperezko Ozeano-Kartak eta Almanaka Nautikoa (1968ko Araua)',
      en: 'Paper Ocean Charts & Nautical Almanac Set (1968 Standard)',
    },
  },
  {
    nm: 100,
    eur: 1000,
    unlocks: {
      es: 'Escotilla de Tormenta y Portillos Estancos en Bronce',
      eu: 'Ekaitzerako Eskotila eta Brontzezko Portillo Estankoak',
      en: 'Heavy-Duty Storm Hatch & Bronze Deadlight Refit',
    },
  },
  {
    nm: 250,
    eur: 2500,
    unlocks: {
      es: 'Kit de Repuesto para Veleta Mecánica de Viento 1968',
      eu: '1968ko Haize-Veleta Mekanikoarentzako Ordezko Kit Osoa',
      en: '1968 Mechanical Windvane Self-Steering Spare Kit',
    },
  },
  {
    nm: 500,
    eur: 5000,
    unlocks: {
      es: 'Paño Reforzado de Vela Mayor Oceánica con Emblema Euskadi',
      eu: 'Ozeano Bela Nagusiko Oihal Indartua Euskadi Ikurrarekin',
      en: 'Triple-Stitched Heavy-Weather Ocean Mainsail Panel',
    },
  },
  {
    nm: 1000,
    eur: 10000,
    unlocks: {
      es: 'Balsa Salvavidas Oceánica, Radiobaliza Precintada y Seguridad Total',
      eu: 'Salbamendu Baltsa Ozeanikoa eta Segurtasun Ziurtagiri Osoa',
      en: 'Full Offshore Safety, Liferaft & Sealed Emergency Commissioning',
    },
  },
];
