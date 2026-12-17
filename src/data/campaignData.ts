/// <reference types="vite/client" />
import { edition } from '../../edition.json';
import { copy, formatEur, type Lang } from '../lib/i18n';

export const basque =
  import.meta.env.MODE === 'euskadi' || (import.meta.env.MODE !== 'international' && edition === 'euskadi');
export const site = basque ? 'https://ct2.ikutu.app' : 'https://cte2.ikutu.app';
export const sources = {
  profile: 'https://goldengloberace.com/skippers/carlos-torre/',
  nor: 'https://goldengloberace.com/wp-content/uploads/2025/12/GGR2030-pre-NOR-20251217.pdf',
  media: 'https://goldengloberace.com/downloads/GGR%202022%20Media%20Analysis_Nov23.pdf',
  cutter: 'https://capegeorgecutters.com/_boat-designs/cape-george-cutter-36/',
  ketch: 'https://www.devalk.nl/en/brochure_full/201918/ENDURANCE-35-KETCH.html',
  vendee: 'https://www.vendeeglobe.org/sites/default/files/2024-02/DP_VG2024_EN_0.pdf#page=129',
  elcano: 'https://armada.defensa.gob.es/archivo/rgm/2009/06/cap11.pdf',
  instagram: 'https://www.instagram.com/carlosgoldenglobe/',
  youtube: 'https://www.youtube.com/@carlosgoldenglobe',
};
export const FUNDING_PLAN = {
  totalEur: 2_500_000,
  years: 3,
  titleMinEur: 1_500_000,
  titlePositions: 1,
  principalEur: 500_000,
  principalPositions: 1,
  sailPartnerEur: 100_000,
  sailPartnerPositions: 5,
  supportingMinEur: 10_000,
  supportingMaxEur: 50_000,
  // Preliminary Notice of Race E.5, per entrant by full payment year.
  supplementEur: { 2026: 13000, 2027: 14000, 2028: 15000, 2029: 16000, 2030: 17000 },
  contributionOptions: [5, 25, 50, 100],
  nauticalMileEur: 10,
} as const;
const F = FUNDING_PLAN;
export const packageIds = ['title', 'principal', 'programme', 'support', 'supplier', 'institution'] as const;
export type Tier = (typeof packageIds)[number];

export function packages(lang: Lang) {
  const t = copy(lang);
  const price = (n: number) => formatEur(n, lang);
  const brief = t('By agreement', 'A convenir', 'Adosteko');
  return [
    {
      id: 'title',
      count: F.titlePositions,
      amount: F.titleMinEur,
      title: t('Title partner', 'Patrocinador titular', 'Babesle nagusia'),
      price: price(F.titleMinEur) + '+',
      detail: t(
        'One lead partner. Proposed naming rights, category exclusivity, a launch event and a three-year content programme.',
        'Un socio titular. Proponemos derechos de denominación, exclusividad de categoría, un acto de presentación y contenidos durante tres años.',
        'Babesle nagusi bakarra. Izena emateko eskubidea, sektoreko esklusibotasuna, aurkezpen ekitaldia eta hiru urteko eduki programa proposatzen ditugu.',
      ),
    },
    {
      id: 'principal',
      count: F.principalPositions,
      amount: F.principalEur,
      title: t('Principal partner', 'Socio estratégico', 'Bazkide estrategikoa'),
      price: price(F.principalEur),
      detail: t(
        'Lead a workstream such as the refit or sea trials, with filmed updates, a team visit and a skipper briefing.',
        'Lidera una fase como la reforma o las pruebas de mar, con vídeos, una visita de equipo y una sesión con el patrón.',
        'Ontzia berritzeko lanak edo itsas probak babestu. Bideoak, talde bisita bat eta patroiarekin saio bat proposatzen ditugu.',
      ),
    },
    {
      id: 'programme',
      count: F.sailPartnerPositions,
      amount: F.sailPartnerEur,
      title: t('Sail partner', 'Socio de vela', 'Bela bazkidea'),
      price: price(F.sailPartnerEur),
      detail: t(
        'Support a sail, training block or documentary chapter. Includes a proposed story credit and guest event. Sail space is subject to approval.',
        'Apoya una vela, un ciclo de entrenamiento o un capítulo documental. Proponemos mención y evento para invitados. La presencia en las velas requiere autorización.',
        'Sustatu bela bat, entrenamendu ziklo bat edo dokumentalaren atal bat. Aipamena eta gonbidatuentzako ekitaldia proposatzen ditugu. Beletako irudiek baimena behar dute.',
      ),
    },
    {
      id: 'support',
      count: 0,
      amount: F.supportingMinEur,
      title: t('Supporting partner', 'Colaborador', 'Laguntzailea'),
      price: price(F.supportingMinEur) + ' – ' + price(F.supportingMaxEur),
      detail: t(
        'Fund a specific piece of equipment or a community activity, with recognition in campaign updates and an end-of-project report.',
        'Financia material o una actividad local, con reconocimiento en las comunicaciones y un informe final.',
        'Ekipamendua edo tokiko jarduera bat finantzatu. Aipamena komunikazioetan eta amaierako txostena jasoko dituzu.',
      ),
    },
    {
      id: 'supplier',
      count: 0,
      amount: 0,
      title: t('Technical supplier', 'Proveedor técnico', 'Hornitzaile teknikoa'),
      price: brief,
      detail: t(
        'Provide equipment, yard time, transport or professional services. Agree scope, valuation, testing and acknowledgement before supply.',
        'Aporta material, horas de astillero, transporte o servicios. Acordaremos alcance, valoración, pruebas y reconocimiento antes de la entrega.',
        'Materiala, ontziolako orduak, garraioa edo zerbitzuak eskaini. Eremua, balioa, probak eta aitorpena aurrez adostuko ditugu.',
      ),
    },
    {
      id: 'institution',
      count: 0,
      amount: 0,
      title: t('Institutional partnership', 'Alianza institucional', 'Erakundeen lankidetza'),
      price: brief,
      detail: t(
        'Design a public programme with the team. Agree educational outcomes, local participation, accessibility, reporting and review dates.',
        'Diseña un programa público con el equipo. Acordaremos objetivos educativos, participación local, accesibilidad, informes y fechas de revisión.',
        'Taldearekin batera programa publiko bat diseinatu. Hezkuntza helburuak, tokiko parte-hartzea, irisgarritasuna, txostenak eta berrikuspen datak adostuko ditugu.',
      ),
    },
  ] as const;
}
export function budget(lang: Lang) {
  const t = copy(lang);
  return [
    [
      t('Yacht & refit', 'Barco y reforma', 'Ontzia eta berritzea'),
      t(
        'Survey, purchase, structural work, rigging, sails and self-steering.',
        'Peritaje, compra, estructura, jarcia, velas y piloto de viento.',
        'Ikuskapena, erosketa, egitura, aparailua, belak eta haize-lema.',
      ),
    ],
    [
      t('Safety & trials', 'Seguridad y pruebas', 'Segurtasuna eta probak'),
      t(
        'Safety gear, training, offshore trials, repairs and solo qualification.',
        'Equipo de seguridad, formación, pruebas en alta mar, reparaciones y clasificación en solitario.',
        'Segurtasun ekipoak, prestakuntza, itsas probak, konponketak eta bakarkako sailkapena.',
      ),
    ],
    [
      t('Full-time preparation', 'Dedicación profesional', 'Lanaldi osoko prestaketa'),
      t(
        'Three years of skipper preparation and project coordination.',
        'Tres años de preparación del patrón y coordinación del proyecto.',
        'Hiru urteko prestaketa, patroiaren dedikazioa eta proiektuaren koordinazioa.',
      ),
    ],
    [
      t('Race & logistics', 'Regata y logística', 'Estropada eta logistika'),
      t(
        'Entry, sponsor supplement, insurance, provisions and transport.',
        'Inscripción, suplemento de patrocinio, seguros, provisiones y transporte.',
        'Izen-ematea, babesagatiko gehigarria, aseguruak, hornigaiak eta garraioa.',
      ),
    ],
    [
      t('Media & outreach', 'Comunicación y divulgación', 'Komunikazioa eta dibulgazioa'),
      t(
        'Film production, partner events, translation and educational resources.',
        'Producción audiovisual, actos, traducción y recursos educativos.',
        'Ikus-entzunezkoak, ekitaldiak, itzulpenak eta hezkuntza baliabideak.',
      ),
    ],
    [
      t('Contingency', 'Contingencias', 'Ezustekoak'),
      t(
        'Reserve for findings during refit, weather delays and critical spares.',
        'Reserva para imprevistos de obra, demoras meteorológicas y repuestos críticos.',
        'Berritze lanetako ezustekoetarako, eguraldiaren atzerapenetarako eta ordezko piezetarako funtsa.',
      ),
    ],
  ];
}
export function milestones(lang: Lang) {
  const t = copy(lang);
  return [
    [
      '2027',
      t('Find the boat', 'Elegir el barco', 'Ontzia aukeratu'),
      t(
        'Survey both designs. Aim to acquire the yacht and start refitting by year-end, preferably in Spain.',
        'Examinar ambos diseños. El objetivo es comprar el barco y empezar la reforma antes de fin de año, preferiblemente en España.',
        'Bi diseinuak aztertu. Urtea amaitu baino lehen ontzia erosi eta berritzen hastea da asmoa, ahal bada Espainian.',
      ),
    ],
    [
      '2028',
      t('Rebuild & test', 'Reformar y probar', 'Berritu eta probatu'),
      t(
        'Test the rig and windvane offshore. Update the programme when the organiser confirms the course and host port.',
        'Probar la jarcia y el piloto de viento en alta mar. Ajustar el programa cuando se confirmen el recorrido y el puerto.',
        'Aparailua eta haize-lema itsas zabalean probatu. Ibilbidea eta portua baieztatzean programa egokitu.',
      ),
    ],
    [
      '2029',
      t('Qualify offshore', 'Clasificación oceánica', 'Itsasoko sailkapena'),
      t(
        'Plan an approved 4,000-mile solo, non-stop qualifying voyage within 18 months of the start. Log celestial sights.',
        'Planificar una travesía clasificatoria autorizada de 4.000 millas en solitario y sin escalas en los 18 meses previos a la salida. Registrar observaciones astronómicas.',
        'Irteeraren aurreko 18 hilabeteetan 4.000 miliako bakarkako sailkapen bidaia prestatu, baimenarekin eta geldialdirik gabe. Astro behaketak erregistratu.',
      ),
    ],
    [
      '2030–31',
      t('Race & return', 'Regata y regreso', 'Estropada eta itzulera'),
      t(
        'Complete inspections. Target the 8 September 2030 start, then share the logbook, film and partner report after the voyage.',
        'Completar las inspecciones. Salida prevista el 8 de septiembre de 2030. Al regreso, compartir el diario, el documental y el informe para socios.',
        'Ikuskapenak amaitu. Aurreikusitako irteera 2030eko irailaren 8an. Itzuleran egunkaria, dokumentala eta bazkideen txostena partekatu.',
      ),
    ],
  ];
}
export const pdfPath = (lang: Lang, brief = false) =>
  '/dossiers/' + (basque ? 'euskadi' : 'international') + '-' + lang + (brief ? '-brief' : '') + '.pdf';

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
