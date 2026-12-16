import { FUNDING_PLAN, formatEur } from '../data/campaignData';

export type Lang = 'es' | 'eu' | 'en';

export interface LocalizedText {
  es: string;
  eu: string;
  en: string;
}

export function t(obj: LocalizedText, lang: Lang): string {
  return obj[lang];
}

export const UI_COPY = {
  nav: {
    brandSubtitle: {
      es: 'Carlos Torre · Euskadi GGR 2030',
      eu: 'Carlos Torre · Euskadi GGR 2030',
      en: 'Carlos Torre · Euskadi Pitch 2030',
    },
    links: {
      lineage: { es: 'Estela', eu: 'Ondarea', en: 'Lineage' },
      build: { es: 'Evolución', eu: 'Eraikuntza', en: 'The Build' },
      yacht3d: { es: 'Velero 3D', eu: '3D Belaontzia', en: '3D Yacht' },
      route: { es: 'Ruta', eu: 'Ibilbidea', en: 'The Route' },
      skipper: { es: 'Patrón', eu: 'Patroia', en: 'Skipper' },
      sponsorship: { es: 'Alianza Euskadi', eu: 'Euskadi Aliantza', en: 'Euskadi Alliance' },
    },
    cta: {
      es: 'Dossier Euskadi',
      eu: 'Euskadi Dossierra',
      en: 'Euskadi Dossier',
    },
    mobileCta: {
      es: 'Alianza Institucional Euskadi',
      eu: 'Euskadi Erakunde Aliantza',
      en: 'Euskadi Institutional Alliance',
    },
    voyageLog: { es: 'DERROTA', eu: 'NABIGAZIOA', en: 'VOYAGE LOG' },
  },
  hero: {
    eyebrow: {
      es: 'Propuesta Institucional · Euskadi · Golden Globe Race 2030',
      eu: 'Erakunde Proposamena · Euskadi · Golden Globe Race 2030',
      en: 'Institutional Proposal · Basque Country · Golden Globe Race 2030',
    },
    titleLine1: {
      es: 'De Elcano y Ugarte',
      eu: 'Elkano eta Ugartetik',
      en: 'From Elcano & Ugarte',
    },
    titleLine2: {
      es: 'a la Nueva Gesta de Euskadi.',
      eu: 'Euskadiren Balentria Berrira.',
      en: 'to Euskadi’s Next Epic.',
    },
    description: {
      es: 'Treinta y siete años después de que José Luis de Ugarte diera la vuelta al mundo en solitario con el Euskadi Europa 93 BBK, Carlos Torre propone llevar la estela de Elcano a la Golden Globe Race 2030: 30.000 millas sin escalas, diseño anterior a 1988 y pura tecnología de 1968.',
      eu: 'José Luis de Ugartek Euskadi Europa 93 BBK ontzian munduari bira bakarrik eman eta hogeita hamazazpi urtera, Carlos Torrek Elkanoren arrastoa 2030eko Golden Globe Racera eramateko proposamena aurkezten du: 30.000 milia eskalatzarik gabe, 1988 aurreko kroskoa eta 1968ko teknologia hutsa.',
      en: 'Thirty-seven years after José Luis de Ugarte’s historic solo circumnavigation aboard Euskadi Europa 93 BBK, Carlos Torre carries Elcano’s maritime legacy into the 2030 Golden Globe Race: 30,000 non-stop miles, a pre-1988 full-keel hull, and strictly 1968-era technology.',
    },
    campaignLabelPrefix: {
      es: 'Propuesta de Pabellón:',
      eu: 'Ontziaren Proposamena:',
      en: 'Flagship Campaign:',
    },
    primaryCta: {
      es: 'Explorar Alianza Euskadi',
      eu: 'Euskadi Aliantza Arakatu',
      en: 'Explore Euskadi Alliance',
    },
    secondaryCta: {
      es: 'Ver Estela 1522 · 1993 · 2030',
      eu: 'Ikusi 1522 · 1993 · 2030 Ondarea',
      en: 'Explore 1522 · 1993 · 2030 Lineage',
    },
    startGun: {
      es: "Salida Oficial · Les Sables-d'Olonne",
      eu: "Irteera Ofiziala · Les Sables-d'Olonne",
      en: "Start Gun · Les Sables-d'Olonne",
    },
    countdown: {
      days: { es: 'DÍAS', eu: 'EGUN', en: 'DAYS' },
      hrs: { es: 'HRS', eu: 'ORD', en: 'HRS' },
      min: { es: 'MIN', eu: 'MIN', en: 'MIN' },
      sec: { es: 'SEG', eu: 'SEG', en: 'SEC' },
    },
    kpis: [
      {
        value: '30,000 NM',
        label: { es: 'En Solitario Sin Escalas', eu: 'Bakarrik Gelditu Gabe', en: 'Non-Stop Solo' },
        sub: { es: 'Tres Grandes Cabos', eu: 'Hiru Lurmutur Handiak', en: 'Three Great Capes' },
      },
      {
        value: '1968 Tech',
        label: { es: 'Tecnología Original GGR', eu: '1968ko Teknologia', en: 'Original 1968 Tech' },
        sub: { es: 'Casco Diseñado Pre-1988', eu: '1988 Aurreko Kroskoa', en: 'Pre-1988 Hull Design' },
      },
      {
        value: '€213M PR',
        label: { es: 'Valor Mediático 2022–23', eu: '2022–23 Hedabide Balioa', en: '2022–23 PR Value' },
        sub: { es: '+30% · Audiencia 2026 en auge', eu: '+%30 · 2026an gora doa', en: '+30% · Surging in 2026' },
      },
      {
        value: '1522 · 1993',
        label: { es: 'Continuidad Histórica', eu: 'Jarraipen Historikoa', en: 'Basque Continuity' },
        sub: { es: 'Elcano → Ugarte → 2030', eu: 'Elkano → Ugarte → 2030', en: 'Elcano → Ugarte → 2030' },
      },
    ],
  },
  lineage: {
    eyebrow: {
      es: 'CINCO SIGLOS DE ESTELA VASCA · 1522 · 1993 · 2030',
      eu: 'BOST MENDEKO EUSKAL ITSAS ESTELA · 1522 · 1993 · 2030',
      en: 'FIVE CENTURIES OF BASQUE OCEAN HERITAGE · 1522 · 1993 · 2030',
    },
    headline1: {
      es: 'De Elcano a Ugarte.',
      eu: 'Elkanotik Ugartera.',
      en: 'From Elcano to Ugarte.',
    },
    headline2: {
      es: 'De Euskadi Europa 93 a Minnehaha Euskadi.',
      eu: 'Euskadi Europa 93tik Minnehaha Euskadira.',
      en: 'From Euskadi Europa 93 to Minnehaha Euskadi.',
    },
    subtitle: {
      es: 'La historia oceánica de Euskadi se explica en tres capítulos irrepetibles: la primera circunnavegación del planeta con Elcano, el hito en solitario de José Luis de Ugarte respaldado por Gobierno Vasco y BBK en la Vendée Globe 92–93, y el regreso en 2030 al mismo puerto francés bajo la pureza náutica de 1968.',
      eu: 'Euskadiren ozeano-historia hiru mugarritan laburbiltzen da: Elkanoren munduko lehen itzulia, José Luis de Ugartek Eusko Jaurlaritzaren eta BBKren babesarekin 92–93ko Vendée Globen lortutako balentria bakarlari historikoa, eta 2030ean Les Sables-d’Olonneko kai beretara 1968ko nabigazio garbiarekin itzultzea.',
      en: 'Basque ocean history spans three landmark chapters: Elcano’s first circumnavigation of the globe, José Luis de Ugarte’s 1992–93 solo non-stop Vendée Globe feat backed by the Basque Government & BBK, and the 2030 return to the very same French port under 1968 celestial seamanship.',
    },
    labels: {
      origin: { es: 'RAÍZ Y PUERTO', eu: 'JATORRIA ETA PORTUA', en: 'ROOTS & PORT' },
      vessel: { es: 'EMBARCACIÓN', eu: 'ITSASONTZIA', en: 'VESSEL' },
      navigation: { es: 'NAVEGACIÓN Y REGLA', eu: 'NABIGAZIO ARAUA', en: 'NAVIGATION ERA' },
      backing: { es: 'IMPULSO INSTITUCIONAL', eu: 'ERAKUNDE BABESA', en: 'INSTITUTIONAL BACKING' },
      legacy: { es: 'LEGADO PERMANENTE', eu: 'ONDARE IRAUNKORRA', en: 'CULTURAL LEGACY' },
    },
    sharedPortCallout: {
      title: {
        es: 'Mismo Puerto. Mismo Desafío Sin Escalas. 37 Años Después.',
        eu: 'Portu Bera. Eskalatzarik Gabeko Erronka Bera. 37 Urte Geroago.',
        en: 'Same Departure Channel. Same Non-Stop Solo Test. 37 Years On.',
      },
      body: {
        es: 'Tanto la Vendée Globe 1992–93 de José Luis de Ugarte (Euskadi Europa 93 BBK) como la Golden Globe Race 2030 zarpan y regresan a Les Sables-d’Olonne. Además, en 2004–2006 el propio Ugarte capitaneó la réplica de la Nao Victoria alrededor del mundo, uniendo explícitamente a Elcano con la vela oceánica vasca contemporánea.',
        eu: 'José Luis de Ugarteren 1992–93ko Vendée Globe (Euskadi Europa 93 BBK) eta 2030eko Golden Globe Race bi-biak Les Sables-d’Olonnen hasi eta amaitzen dira. Gainera, 2004–2006an Ugartek berak gidatu zuen Nao Victoria ontziaren erreplika munduan zehar, Elkano eta gaur egungo euskal belagintza ozeanikoa lotuz.',
        en: 'Both José Luis de Ugarte’s 1992–93 Vendée Globe (Euskadi Europa 93 BBK) and the 2030 Golden Globe Race start and finish in Les Sables-d’Olonne. Even more remarkably, Ugarte later captained the Nao Victoria replica around the world (2004–2006), personally uniting Elcano and Basque solo ocean racing.',
      },
      civicProof: {
        es: 'El Euskadi Europa 93 BBK original sigue expuesto hoy en Itsasmuseum Bilbao: prueba de que un proyecto oceánico deja patrimonio cultural durante décadas.',
        eu: 'Jatorrizko Euskadi Europa 93 BBK belaontzia Itsasmuseum Bilbaon dago ikusgai gaur egun: itsas proiektu batek hamarkadetako ondarea uzten duenaren froga.',
        en: 'The original Euskadi Europa 93 BBK stands permanently at Itsasmuseum Bilbao—proof that an ocean circumnavigation builds multi-decade civic pride.',
      },
    },
  },
  morph: {
    badgePrefix: { es: 'Morfología 2.5D', eu: '2.5D Morfologia', en: '2.5D Depth Morph' },
    loadingPlates: { es: '· Cargando láminas HD…', eu: '· HD irudiak kargatzen…', en: '· Loading HD plates…' },
    customizeBtn: { es: 'Personalizar en 3D', eu: '3Dn Pertsonalizatu', en: 'Customize in 3D' },
    hint: {
      es: 'Mueve el cursor y haz scroll para paralaje 2.5D · Siguiente: Estudio 3D',
      eu: 'Mugitu kurtsorea eta egin scroll 2.5D paralajerako · Hurrengoa: 3D Estudioa',
      en: 'Move pointer & scroll for 2.5D parallax · Next: 3D Yacht Studio',
    },
  },
  studio3d: {
    eyebrow: {
      es: 'Estudio Naval Interactivo 3D · Casco Pre-1988',
      eu: '3D Ontzi-Arkitektura Estudioa · 1988 Aurreko Kroskoa',
      en: 'Interactive 3D Naval Studio · Pre-1988 Hull Architecture',
    },
    headline1: { es: 'Sube tu Escudo o Marca.', eu: 'Igo Zure Ikurra edo Marka.', en: 'Preview Your Institutional Crest.' },
    headline2: { es: 'Visualiza el Minnehaha Euskadi.', eu: 'Ikusi Minnehaha Euskadi Nabigatzen.', en: 'See Minnehaha Euskadi Under Sail.' },
    modelLabels: {
      'cape-george-36': {
        es: 'Cape George 36 (ej. Minnehaha)',
        eu: 'Cape George 36 (adib. Minnehaha)',
        en: 'Cape George 36 (e.g. Minnehaha)',
      },
      'endurance-35': {
        es: 'Endurance 35 Ketch',
        eu: 'Endurance 35 Ketch',
        en: 'Endurance 35 Ketch',
      },
    },
    dragOrbit: {
      es: 'Arrastra: Orbitar · Rueda: Zoom Macro · Doble clic: Enfocar',
      eu: 'Arrastatu: Biratu · Gurpila: Zoom · Klik bikoitza: Enfokatu',
      en: 'Drag: Orbit · Wheel: Macro Zoom · Double-Click: Focus',
    },
    wheelZoomOn: { es: 'Rueda: Zoom 3D', eu: 'Gurpila: 3D Zoom', en: 'Wheel: 3D Zoom' },
    wheelZoomOff: { es: 'Rueda: Scroll Web', eu: 'Gurpila: Orria', en: 'Wheel: Page Scroll' },
    fullscreenEnter: { es: 'Pantalla Completa', eu: 'Pantaila Osoa', en: 'Fullscreen' },
    fullscreenExit: { es: 'Salir', eu: 'Irten', en: 'Exit' },
    genoaCardTitle: {
      es: '2.º Emblema en Génova (Vela de Proa)',
      eu: '2. Ikurra Genovan (Brankako Bela)',
      en: '2nd Emblem on Genoa (Headsail)',
    },
    genoaBadge: { es: 'IKURRIÑA / PROA', eu: 'IKURRIÑA / BRANKA', en: 'BOW SAIL / FLAG' },
    genoaDropSub: {
      es: 'Renderizado en ambas caras de la génova sin deformación',
      eu: 'Genovaren bi aldeetan deformaziorik gabe ikusgai',
      en: 'Rendered distortion-free on both faces of the Genoa',
    },
    genoaNoLogo: { es: 'Sin emblema', eu: 'Ikurrik gabe', en: 'None' },
    autoAssemble: { es: 'Auto-Ensamblar', eu: 'Auto-Muntatu', en: 'Auto-Assemble' },
    pause: { es: 'Pausar', eu: 'Gelditu', en: 'Pause' },
    exploded: { es: 'Plano Explosivo', eu: 'Plano Lehertua', en: 'Exploded Blueprint' },
    bareHull: { es: 'Casco Desnudo', eu: 'Krosko Hutsa', en: 'Bare Hull' },
    readyToSail: { es: 'Listo para Zarpar', eu: 'Nabigatzeko Prest', en: 'Ready to Sail' },
    assemblyPct: { es: 'ENSAMBLAJE:', eu: 'MUNTAKETA:', en: 'ASSEMBLY:' },
    liveLiveryTitle: { es: 'Librea Exterior Oficial', eu: 'Kanpoko Librea Ofiziala', en: 'Live Exterior Livery' },
    exteriorBadge: { es: 'SOLO EXTERIOR Y VELA', eu: 'KANPOALDEA ETA BELA', en: 'EXTERIOR HULL & SAIL' },
    brandInputLabel: {
      es: 'Nombre Institucional en Casco y Mayor',
      eu: 'Erakunde Izena Kroskoan eta Belan',
      en: 'Campaign Title on Hull & Mainsail',
    },
    uploadLabel: { es: 'Subir Escudo / Logo (PNG / SVG)', eu: 'Igo Ikurra / Logoa (PNG / SVG)', en: 'Upload Emblem / Logo (PNG / SVG)' },
    clear: { es: 'Limpiar', eu: 'Garbitu', en: 'Clear' },
    dropDefault: { es: 'Haz clic o arrastra un escudo', eu: 'Egin klik edo arrastatu ikurra', en: 'Click or drop crest here' },
    dropSubDefault: {
      es: 'PNG transparente o SVG nítido recomendado',
      eu: 'PNG gardena edo SVG garbia gomendatzen da',
      en: 'Transparent PNG or crisp SVG recommended',
    },
    dropSubActive: {
      es: 'Aplicado en ambos costados exteriores y ambas caras de la mayor',
      eu: 'Bi kanpo-alboetan eta bela nagusiaren bi aldeetan aplikatua',
      en: 'Rendered on both exterior sides & both mainsail faces',
    },
    trySample: { es: 'Conceptos Euskadi:', eu: 'Euskadi ereduak:', en: 'Basque presets:' },
    logoScale: { es: 'Escala del Emblema', eu: 'Ikurraren Eskala', en: 'Crest Scale' },
    hullFinish: { es: 'ACABADO CASCO', eu: 'KROSKO AKABERA', en: 'HULL FINISH' },
    sailFinish: { es: 'ACABADO VELA', eu: 'BELA AKABERA', en: 'SAIL FINISH' },
    showTextToggle: {
      es: 'Mostrar nombre junto al escudo',
      eu: 'Erakutsi izena ikurraren ondoan',
      en: 'Show campaign title beside crest',
    },
    paletteLabel: { es: 'Paleta de Obra Muerta', eu: 'Kroskoaren Kolorea', en: 'Hull Topsides Palette' },
    claimBtn: {
      es: 'Reservar Pabellón en este Velero',
      eu: 'Erreserbatu Pabelloia Ontzi Honetan',
      en: 'Reserve Flagship Naming on This Yacht',
    },
    provenanceBox: {
      badge: {
        es: 'TRADICIÓN MARINERA · CASO MINNEHAHA',
        eu: 'ITSAS TRADIZIOA · MINNEHAHA KASUA',
        en: 'MARITIME HERITAGE · THE MINNEHAHA PRINCIPLE',
      },
      title: {
        es: '¿Por qué “Minnehaha Euskadi”?',
        eu: 'Zergatik “Minnehaha Euskadi”?',
        en: 'Why “Minnehaha Euskadi”?',
      },
      copy: {
        es: 'Si se adquiere un casco histórico ya vencedor —como el Cape George 36 Minnehaha (1988), ganador de la GGR 2022–23 con Kirsten Neuschäfer—, la ética marinera aconseja no borrar su nombre original. Sumar el apellido institucional crea Minnehaha Euskadi, evocando al mítico Euskadi Europa 93 BBK.',
        eu: 'Irabazle historiko bat eskuratzen bada —adibidez, 2022–23ko GGRa irabazi zuen Cape George 36 Minnehaha (1988)—, itsas tradizioak dio ez dela ontziaren jatorrizko izena ezabatu behar. Erakundearen izena gehituta sortzen da Minnehaha Euskadi, Euskadi Europa 93 BBK mitikoaren oihartzunez.',
        en: 'If Carlos acquires a proven champion hull like Minnehaha (the 1988 Cape George 36 that won the 2022–23 GGR under Kirsten Neuschäfer), deep-sea tradition honors keeping her birth name—joining it as Minnehaha Euskadi in the spirit of Euskadi Europa 93 BBK.',
      },
    },
  },
  route: {
    eyebrow: {
      es: '30.000 Millas Náuticas · Vuelta al Mundo Sin Escalas',
      eu: '30.000 Itsas Milia · Munduari Bira Eskalatzarik Gabe',
      en: '30,000 Nautical Miles · Non-Stop East-About',
    },
    headline1: { es: 'El Recorrido Oceánico y', eu: 'Ozeano Ibilbidea eta', en: 'The Race Course &' },
    headline2: { es: 'los Tres Grandes Cabos', eu: 'Hiru Lurmutur Handiak', en: 'The Great Southern Capes' },
    stats: [
      { val: '250+ Days', es: 'Travesía Estimada', eu: 'Aurreikusitako Iraupena', en: 'Estimated Voyage' },
      { val: '3 Capes', es: 'Buena Esperanza · Leeuwin · Hornos', eu: 'Itxaropen Ona · Leeuwin · Hornos', en: 'Good Hope · Leeuwin · Horn' },
      { val: '90 Min', es: 'Puertas de Cine Sin Contacto', eu: 'Kontakturik Gabeko Ateak', en: 'No-Contact Film Gates' },
    ],
    playFilm: { es: 'Reproducir Ruta HD', eu: 'Ibilbide Bideoa Ikusi', en: 'Play Course Film' },
    pauseFilm: { es: 'Pausar Vídeo', eu: 'Bideoa Gelditu', en: 'Pause Course Film' },
    fullscreen: { es: 'Pantalla Completa', eu: 'Pantaila Osoa', en: 'Fullscreen' },
    telemetryNote: {
      es: 'Loop Telemetría HD 28s · Líneas de Costa Natural Earth',
      eu: '28s HD Telemetria Begizta · Natural Earth Kostaldeak',
      en: '28s HD Telemetry Loop · Natural Earth Coastlines',
    },
    mapTitle: {
      es: 'Mapa Vectorial Interactivo · Haz clic en cada punto',
      eu: 'Mapa Bektorial Interaktiboa · Sakatu puntu bakoitzean',
      en: 'Interactive Route Map · Click Any Waypoint',
    },
    antarcticaRule: {
      es: 'Antártida siempre a estribor (rumbo este)',
      eu: 'Antartika beti eskuinetara (ekialderantz)',
      en: 'Antarctica Kept to Starboard (Capes to Port)',
    },
    cumulative: { es: 'NM Acumuladas', eu: 'NM Metatuak', en: 'NM Cumulative' },
    coordinates: { es: 'Coordenadas', eu: 'Koordenatuak', en: 'Coordinates' },
    windSystem: { es: 'Régimen de Vientos', eu: 'Haize Sistema', en: 'Wind System' },
    seaState: { es: 'Estado de la Mar', eu: 'Itsasoaren Egoera', en: 'Sea State' },
    prevSector: { es: '← Tramo Anterior', eu: '← Aurreko Zatia', en: '← Prev Sector' },
    nextSector: { es: 'Siguiente Tramo →', eu: 'Hurrengo Zatia →', en: 'Next Sector →' },
    lesSablesStrip: {
      es: 'Continuidad Histórica de Puerto: Les Sables-d’Olonne fue el puerto de salida y llegada de José Luis de Ugarte en la Vendée Globe 1992–93 (Euskadi Europa 93 BBK) y volverá a ser el kilómetro cero de Carlos Torre en 2030.',
      eu: 'Portu Jarraipen Historikoa: Les Sables-d’Olonne izan zen José Luis de Ugarteren 1992–93ko Vendée Globeko irteera- eta helmuga-portua (Euskadi Europa 93 BBK), eta Carlos Torreren 2030eko zero kilometroa izango da berriro.',
      en: 'Shared Home Port: Les Sables-d’Olonne hosted José Luis de Ugarte’s start and finish in the 1992–93 Vendée Globe (Euskadi Europa 93 BBK) and will launch Carlos Torre’s 2030 circumnavigation.',
    },
    rulesEyebrow: {
      es: 'Reglamento Golden Globe · La Regla Dual Real',
      eu: 'Golden Globe Araudia · Arau Bikoitz Erreala',
      en: 'Golden Globe Rules · The True Dual-Era Mandate',
    },
    rulesHeadline: {
      es: 'Casco Anterior a 1988 · Tecnología Estricta de 1968',
      eu: '1988 Aurreko Kroskoa · 1968ko Teknologia Zorrotza',
      en: 'Pre-1988 Hull Design · Strictly 1968-Era Technology',
    },
    rulesSubtitle: {
      es: 'El reglamento combina dos épocas concretas: la arquitectura naval debe estar diseñada antes de 1988, pero todo equipo de navegación, gobierno o comunicación a bordo se ciñe al año de la carrera original, 1968 — ni siquiera tecnología de los años 80.',
      eu: 'Araudiak bi garai bereizten ditu zorrotz: ontziaren diseinua 1988 aurrekoa izan behar da, baina nabigazio-, lema- eta komunikazio-ekipamendu guztia jatorrizko 1968ko lasterketako teknologiara mugatzen da — ezta 80ko hamarkadako elektronikarik ere.',
      en: 'The GGR mandates two distinct historical lines: boat design must pre-date 1988, while all onboard navigation, steering, and routing gear is locked strictly to 1968—the year of Sir Robin Knox-Johnston’s original race.',
    },
    rulesBadge: {
      es: '1988 Diseño · 1968 Electrónica Cero',
      eu: '1988 Diseinua · 1968ko Elektronika Zero',
      en: 'Pre-1988 Hull · 1968 Analog Tech',
    },
    allowed: { es: 'Permitido (1968 / Pre-88):', eu: 'Baimendua:', en: 'Allowed:' },
    banned: { es: 'Prohibido:', eu: 'Debekatua:', en: 'Banned:' },
  },
  skipper: {
    eyebrow: {
      es: 'El Patrón · Pedigrí Oceánico Contrastado',
      eu: 'Patroia · Ozeanoetako Esperientzia Egiaztatua',
      en: 'The Skipper · Authentic Ocean Pedigree',
    },
    headline1: { es: 'Forjado en 43.500 Millas', eu: '43.500 Miliatan Zaildua', en: 'Forged Across 43,500 Miles' },
    headline2: { es: 'De los Alisios al Hielo Ártico', eu: 'Alisioetatik Artiko Izotzera', en: 'From Trade Winds to Pack Ice' },
    badgePhoto: { es: 'España · 49 Años en la Salida 2030', eu: '49 Urte 2030eko Irteeran', en: 'Spain · Age 49 at Race Start' },
    qilakCaption: {
      es: 'Expediciones Árticas y Mar de Barents · Primer Oficial en Qilak',
      eu: 'Artikoko eta Barentseko Espedizioak · Lehen Ofiziala Qilak ontzian',
      en: 'Arctic & Barents Sea Expeditions · First Mate aboard Qilak',
    },
    metrics: [
      { val: '43,500 NM', es: 'Millas Oceánicas', eu: 'Ozeano Miliak', en: 'Ocean & Passages' },
      { val: '10,000 NM', es: 'En Solitario', eu: 'Bakarrik Nabigatua', en: 'Single-Handed' },
      { val: '30,000 NM', es: 'Charter y Expedición', eu: 'Txarter eta Espedizioak', en: 'Charter & Expedition' },
    ],
    bioParagraph: {
      es: 'Inspirado desde joven por Moitessier, Knox-Johnston, Vito Dumas, Joshua Slocum y —en la tradición vasca— por Elcano y José Luis de Ugarte, Carlos vivió cinco años a bordo de Gaia (Dufour Arpège 30 de 1969) y cruzó el Atlántico en solitario en 2014. Desde entregas en el Pacífico hasta expediciones árticas en Svalbard y una travesía de 2.000 millas en Hobie Cat 15 con mástil de bambú, su trayectoria demuestra solvencia extrema.',
      eu: 'Gaztetatik Moitessier, Knox-Johnston, Vito Dumas eta euskal itsas tradizioko Elkano nahiz José Luis de Ugarte inspirazio hartuta, Carlos bost urtez bizi izan zen Gaia ontzian (1969ko Dufour Arpège 30) eta 2014an Atlantikoa bakarrik zeharkatu zuen. Pazifikotik Svalbardeko izotzetara eta banbu-mastako Hobie Cat bateko 2.000 miliatara, bere ibilbideak gaitasun paregabea erakusten du.',
      en: 'Inspired by Moitessier, Knox-Johnston, Vito Dumas, Joshua Slocum—and the Basque lineage of Elcano and José Luis de Ugarte—Carlos lived five years aboard Gaia (a 1969 Dufour Arpège 30) and crossed the Atlantic solo in 2014. From Pacific deliveries to Arctic Svalbard voyages and a 2,000-mile Hobie Cat 15 passage with a bamboo mast, his career proves total self-reliance.',
    },
    quote1: {
      es: '“Solo en el mar doy mi mejor versión. Conectado a los elementos. Sin espacio para quejas ni excusas. Solo la honestidad de hacer lo que hay que hacer.”',
      eu: '“Itsasoan bakarrik ematen dut nire bertsiorik onena. Elementuekin bat eginda. Kexa edo aitzakiarik gabe. Behar dena egiteko zintzotasun hutsa.”',
      en: '“Alone at sea I am at my best. Connected to the elements. No room for complaints or excuses. Just the honesty of doing what needs to be done.”',
    },
    quote2: {
      es: '“Llegar a la línea de salida de la Golden Globe ya se sentirá como una victoria. Una vez conseguido, dar la vuelta al mundo será un premio bien merecido.”',
      eu: '“Golden Globeko irteera-lerrora iristea garaipena izango da jada. Behin lortuta, munduari bira ematea merezitako saria izango da.”',
      en: '“Making it to the start line of the Golden Globe will already feel like victory. Once this is accomplished, sailing around the world feels like a prize well deserved.”',
    },
    profileLink: { es: 'Perfil Oficial GGR', eu: 'GGR Profil Ofiziala', en: 'Official GGR Profile' },
    roadmapTitle: { es: 'Hoja de Ruta Realista · Presupuesto, Relato y Barco', eu: 'Bide-Orri Errealista · Aurrekontua, Kontakizuna eta Ontzia', en: 'Staged Execution Roadmap · Budget, Media & Vessel' },
    roadmapBadge: { es: 'Fase 0 en curso: Presupuesto Detallado + Web Personal', eu: '0. Fasea martxan: Aurrekontua + Web Pertsonala', en: 'Phase 0 Active: Audited Budget + Personal Chronicle' },
  },
  media: {
    eyebrow: {
      es: 'Visibilidad Online Disparada · Datos Auditados Meltwater + Edición 2026',
      eu: 'Online Ikusgarritasuna Goraka · Meltwater Datuak + 2026ko Edizioa',
      en: 'Surging Global Audience · Audited Meltwater + 2026 Live Edition',
    },
    headline1: { es: 'Más Público que Nunca:', eu: 'Inoiz Baino Ikusle Gehiago:', en: 'Larger Audience Than Ever:' },
    headline2: { es: 'Curva Ascendente Hacia 2030', eu: '2030era Begira Hazkunde Geldiezina', en: 'Compounding Digital Momentum Toward 2030' },
    intro: {
      es: 'La Golden Globe Race ha multiplicado su impacto digital edición tras edición: de los $185M en PR de 2018 a €213M en valor publicitario (+30%) y el doble de visitantes en Les Sables-d’Olonne en 2022–23, hasta el auge en directo de la edición 2026 con el nuevo canal “GGR Window”.',
      eu: 'Golden Globe Racek bere eragin digitala biderkatu du edizioz edizio: 2018ko $185M PR baliotik 2022–23ko €213M-ra (+%30) eta Les Sables-d’Olonnen bisitari kopuru bikoitzera, eta 2026ko edizioan inoizko jarraipen handiena lortzen ari da “GGR Window” zuzeneko kanal berriarekin.',
      en: 'Every edition of the Golden Globe Race has smashed the prior benchmark: growing from $185M PR value in 2018 to €213M (+30%) and 2× Race Village attendance in 2022–23, and accelerating again during the live 2026 race with the 24/7 “GGR Window” onboard broadcast.',
    },
    trajectoryTitle: {
      es: 'Trayectoria Documentada de Audiencia y Valor Mediático (2018 → 2022–23 → 2026 → 2030)',
      eu: 'Audientzia eta Hedabide-Balioaren Bilakaera (2018 → 2022–23 → 2026 → 2030)',
      en: 'Documented Media Value & Audience Growth Trajectory (2018 → 2022–23 → 2026 → 2030)',
    },
    phasesTitle: {
      es: 'Motor Narrativo en 4 Fases · De los Primeros Pasos al Regreso a Casa',
      eu: '4 Fasetako Kontakizun Motorra · Aurrekontutik Helmugara',
      en: '4-Phase Content Engine · From Budget & Refit to Finish-Line Legacy',
    },
    phasesBadge: {
      es: 'MODELO INSTITUCIONAL EUSKADI',
      eu: 'EUSKADI ERAKUNDE EREDUA',
      en: 'EUSKADI INSTITUTIONAL MODEL',
    },
  },
  sponsorship: {
    eyebrow: {
      es: 'Arquitectura de Alianza Institucional · Euskadi / Eusko Jaurlaritza',
      eu: 'Erakunde Aliantzaren Arkitektura · Euskadi / Eusko Jaurlaritza',
      en: 'Institutional Partnership Architecture · Euskadi / Basque Government',
    },
    headline1: { es: 'Una Alianza Histórica para', eu: 'Aliantza Historiko Bat', en: 'An Iconic Flagship Alliance' },
    headline2: { es: 'Proyectar Euskadi al Mundo', eu: 'Euskadi Mundura Zabaltzeko', en: 'to Project Euskadi Globally' },
    subtitle: {
      es: `En 1992, el respaldo conjunto del Gobierno Vasco y BBK convirtió al Euskadi Europa 93 BBK en un símbolo nacional inolvidable. Hoy proponemos reeditar aquella visión con una campaña presupuestada en ${formatEur(FUNDING_PLAN.totalEur, 'es')}, que cubre ${FUNDING_PLAN.years} años de preparación y la regata, financiada entre varios socios y con retorno cultural y turístico durante años.`,
      eu: `1992an Eusko Jaurlaritzaren eta BBKren babesak Euskadi Europa 93 BBK herri-ikur ahaztezin bihurtu zuen. Gaur ikuspegi hura berritzea proposatzen dugu: kanpaina bat (aurrekontua: ${formatEur(FUNDING_PLAN.totalEur, 'eu')}; ${FUNDING_PLAN.years} urteko prestaketa eta lasterketa), hainbat bazkideren artean finantzatua, urte luzeetako itzulera kultural eta turistikoarekin.`,
      en: `In 1992, the joint backing of the Basque Government and BBK turned Euskadi Europa 93 BBK into a defining national symbol. Today we propose to renew that vision with a campaign budgeted at ${formatEur(FUNDING_PLAN.totalEur, 'en')}, covering ${FUNDING_PLAN.years} years of preparation and the race, funded by several partners together, with a cultural and tourism return that lasts for years.`,
    },
    flagshipBadge: {
      es: 'PROPUESTA PRINCIPAL · PATRONATO EUSKADI ODYSSEY',
      eu: 'PROPOSAMEN NAGUSIA · EUSKADI ODYSSEY BABESLETZA',
      en: 'FLAGSHIP PROPOSAL · EUSKADI ODYSSEY ALLIANCE',
    },
    flagshipTitle: {
      es: 'Alianza “Minnehaha Euskadi” · Pabellón Oficial',
      eu: '“Minnehaha Euskadi” Aliantza · Pabelloi Ofiziala',
      en: '“Minnehaha Euskadi” Flagship Institutional Partnership',
    },
    flagshipDesc: {
      es: 'Una inversión pública o público-privada que hace posible una campaña completa: la compra y puesta a punto del barco, las pruebas de mar, la regata y su relato. Vincula el nombre de Euskadi con Elcano, José Luis de Ugarte y la aventura humana más exigente del océano, desde el primer día de refit hasta la línea de llegada.',
      eu: 'Kanpaina oso bat ahalbidetzen duen inbertsio publiko edo publiko-pribatua: ontzia erostea eta prestatzea, itsas probak, lasterketa eta haren kontakizuna. Euskadiren izena Elkano, José Luis de Ugarte eta itsas abentura gorenarekin lotzen du, refitaren lehen egunetik helmugaraino.',
      en: 'A public or public-private investment that makes a complete campaign possible: buying and preparing the boat, the sea trials, the race and its story. It links Euskadi’s name with Elcano, José Luis de Ugarte and the most demanding human adventure on the ocean, from the first day of the refit to the finish line.',
    },
    previewLabel: {
      es: 'Pabellón Oficial en Clasificación GGR y Casco (editable en vivo)',
      eu: 'GGR Sailkapeneko eta Kroskoko Izen Ofiziala',
      en: 'Official GGR Leaderboard & Hull Name Preview',
    },
    edit3dLink: {
      es: 'Editar escudo y ver en 3D en el casco exterior →',
      eu: 'Editatu ikurra eta ikusi 3Dn kanpoko kroskoan →',
      en: 'Edit crest & preview in 3D on the exterior hull →',
    },
    investmentTitle: {
      es: 'Inversión Alianza Título',
      eu: 'Izenburu Aliantzaren Inbertsioa',
      en: 'Title Alliance Investment',
    },
    // "From" the title minimum: the trailing plus sign is the "from".
    investmentRange: {
      es: `${formatEur(FUNDING_PLAN.titleMinEur, 'es')}+`,
      eu: `${formatEur(FUNDING_PLAN.titleMinEur, 'eu')}+`,
      en: `${formatEur(FUNDING_PLAN.titleMinEur, 'en')}+`,
    },
    investmentNote: {
      es: 'Más suplemento obligatorio GGR de patrocinador (AU$14.000 estándar / AU$22.000 tardío). Actualmente en fase de cierre del presupuesto detallado partida por partida antes de la adquisición del casco.',
      eu: 'Gehi GGR babesle-tasa ofiziala (AU$14.000 / AU$22.000 berandututa). Une honetan ontzia erosi aurreko aurrekontu zehatzaren lanketa-fasean.',
      en: 'Plus mandatory GGR Sponsor Supplement (AU$14,000 standard / AU$22,000 late). Currently finalizing an item-by-item campaign budget and Carlos’s personal storytelling hub ahead of hull acquisition.',
    },
    requestDossierBtn: {
      es: 'Solicitar Dossier y Presupuesto Detallado',
      eu: 'Eskatu Dossierra eta Aurrekontu Zehatza',
      en: 'Request Institutional Dossier & Detailed Budget',
    },
    pillarsHeading: {
      es: '7 Activos Institucionales para Euskadi, Cultura y Turismo',
      eu: 'Euskadi, Kultura eta Turismoarentzako 7 Aktibo Nagusi',
      en: '7 Institutional Value Pillars for Euskadi',
    },
    precedentCard: {
      eyebrow: {
        es: 'PRECEDENTE HISTÓRICO COMPROBADO · 1992–1993',
        eu: 'AURREKARI HISTORIKO FROGATUA · 1992–1993',
        en: 'PROVEN INSTITUTIONAL PRECEDENT · 1992–1993',
      },
      title: {
        es: 'La Fórmula Gobierno Vasco + BBK (Euskadi Europa 93)',
        eu: 'Eusko Jaurlaritza + BBK Formula (Euskadi Europa 93)',
        en: 'The Basque Government + BBK Co-Anchor Model',
      },
      body: {
        es: 'El modelo más sólido evita que una única institución asuma el 100%: un pilar institucional (Gobierno Vasco / Basque Country) unido a una entidad financiera o industrial vasca de referencia (modelo BBK / Kutxabank / clúster naval) y proveedores técnicos del país.',
        eu: 'Eredurik sendoenak ez dio zama osoa erakunde bakarrari ezartzen: zutabe instituzionala (Eusko Jaurlaritza / Basque Country), euskal finantza- edo industria-erakunde nagusi batekin (BBK / Kutxabank eredua) eta euskal hornitzaile teknikoekin uztartua.',
        en: 'Instead of one entity carrying 100% of the budget, a public anchor (Basque Government / Basque Country) co-leads alongside a flagship Basque foundation or industrial champion—mirroring 1992’s Basque Government + BBK alliance.',
      },
    },
    budget: {
      eyebrow: { es: 'Presupuesto de Campaña', eu: 'Kanpainaren Aurrekontua', en: 'Campaign Budget' },
      total: {
        es: formatEur(FUNDING_PLAN.totalEur, 'es'),
        eu: formatEur(FUNDING_PLAN.totalEur, 'eu'),
        en: formatEur(FUNDING_PLAN.totalEur, 'en'),
      },
      duration: {
        es: `${FUNDING_PLAN.years} años de preparación y la regata`,
        eu: `${FUNDING_PLAN.years} urteko prestaketa eta lasterketa`,
        en: `${FUNDING_PLAN.years} years of preparation and the race`,
      },
      fundingHeading: { es: 'Cómo se financia', eu: 'Nola finantzatzen den', en: 'How it is funded' },
      totalLabel: { es: 'Total', eu: 'Guztira', en: 'Total' },
      topUpNote: {
        es: 'Los proveedores oficiales, los socios culturales, municipales y de clubes y las millas náuticas apadrinadas se suman a esta cifra y refuerzan la reserva para imprevistos.',
        eu: 'Hornitzaile ofizialak, kultur bazkideak, udalak eta klubak eta babestutako itsas miliak kopuru horri gehitzen zaizkio, eta ezustekoetarako erreserba indartzen dute.',
        en: 'Official suppliers, cultural, municipal and club partners and sponsored nautical miles come on top of this figure and add to the reserve for unplanned costs.',
      },
      coversHeading: { es: 'Qué cubre el presupuesto', eu: 'Zer estaltzen duen aurrekontuak', en: 'What the budget covers' },
    },
    portfolioEyebrow: { es: 'Co-Financiación Público-Privada', eu: 'Kofinantzaketa Publiko-Pribatua', en: 'Public-Private Co-Anchor Portfolio' },
    portfolioTitle: { es: 'Niveles de Participación para Entidades y Empresas Vascas', eu: 'Euskal Erakunde eta Enpresentzako Partaidetza Mailak', en: 'Structured Tiers for Co-Anchors & Basque Cluster Partners' },
    portfolioNote: { es: 'Presupuesto detallado disponible tras completar auditoría de refit 2026–27', eu: 'Aurrekontu xehatua prest 2026–27ko refit azterketarekin batera', en: 'Category exclusivity open for Basque marine suppliers' },
    patronEyebrow: {
      es: 'Apoyo Popular, Clubes Náuticos y Amigos de la Vela · Base Comunitaria',
      eu: 'Herri Babesa, Klub Nautikoak eta Itsas Zaleak · Oinarri Soziala',
      en: 'Grassroots, Basque Yacht Clubs & Citizen Patronage',
    },
    patronTitle: {
      es: 'Apadrina Millas Náuticas de la Travesía',
      eu: 'Babestu Zeharkaldiko Itsas Miliak',
      en: 'Sponsor Nautical Miles of the Voyage',
    },
    patronDesc: {
      es: 'Incluso antes de cerrar el patronato principal, clubes náuticos, ikastolas, ayuntamientos costeros y aficionados pueden impulsar el equipamiento de seguridad 1968 y la crónica digital previa.',
      eu: 'Babesle nagusia itxi aurretik ere, klub nautikoek, ikastolek, kostaldeko udalek eta zaleek 1968ko segurtasun-ekipamendua eta aurretiazko kronika digitala bultzatu ditzakete.',
      en: 'Basque yacht clubs, coastal municipalities, maritime schools, and supporters can back 1968-compliant safety gear and Carlos’s pre-race chronicle.',
    },
    distanceBacked: { es: 'MILLAS APADRINADAS:', eu: 'BABESTUTAKO MILIAK:', en: 'DISTANCE BACKED:' },
    milestoneUnlocked: { es: 'Hito de Equipamiento 1968 Desbloqueado', eu: '1968ko Ekipamendu Mugarria Desblokeatuta', en: '1968 Equipment Milestone Unlocked' },
    plaqueNote: {
      es: 'Tu nombre o el de tu entidad irá grabado en la placa permanente de la mesa de cartas durante las 30.000 millas.',
      eu: 'Zure edo zure erakundearen izena karta-mahaiko plaka iraunkorrean grabatuta joango da 30.000 milietan zehar.',
      en: 'Your institution or name is inscribed on the permanent chartroom plaque carried 30,000 miles around Cape Horn.',
    },
    backMilesBtn: { es: 'Apadrinar Millas Náuticas', eu: 'Babestu Itsas Miliak', en: 'Back Nautical Miles' },
  },
  modal: {
    eyebrow: { es: 'Mesa de Contacto Institucional · Euskadi GGR 2030', eu: 'Erakunde Harremanetarako Mahaia · Euskadi GGR 2030', en: 'Institutional Partnership Desk · Euskadi GGR 2030' },
    title: { es: 'Generar Dossier y Propuesta Presupuestaria', eu: 'Sortu Dossierra eta Aurrekontu Proposamena', en: 'Commission Campaign Dossier & Budget Brief' },
    previewLabel: { es: 'Identidad Propuesta de Campaña', eu: 'Proposatutako Kanpaina Izena', en: 'Proposed Official Campaign Identity' },
    subReady: { es: 'Presupuesto 2026 · Refit 2027 · Salida 2030', eu: '2026 Aurrekontua · 2027 Refit · 2030 Irteera', en: 'Budget 2026 · Refit 2027 · Start 2030' },
    fieldOrg: { es: 'Institución / Entidad / Marca', eu: 'Erakundea / Enpresa / Marka', en: 'Institution / Organization / Brand' },
    fieldTier: { es: 'Modalidad de Alianza', eu: 'Aliantza Modalitatea', en: 'Partnership Tier' },
    fieldName: { es: 'Nombre y Cargo', eu: 'Izena eta Kargua', en: 'Your Name & Title' },
    fieldEmail: { es: 'Correo Institucional o Corporativo', eu: 'Erakunde edo Enpresa Posta', en: 'Institutional / Corporate Email' },
    fieldNotes: { es: 'Objetivos (Cultura / Itsasmuseum, Turismo Basque Country, Ikastolas, Industria Naval)', eu: 'Helburuak (Kultura / Itsasmuseum, Turismoa, Ikastolak, Itsas Industria)', en: 'Strategic Objectives (Cultural Legacy, Basque Country Tourism, Schools, Maritime R&D)' },
    directNote: { es: 'Contacto directo con la campaña · Sin intermediarios', eu: 'Kanpainarekin harreman zuzena · Bitartekaririk gabe', en: 'Direct campaign contact · No intermediary' },
    printBtn: { es: 'Imprimir PDF', eu: 'PDF Inprimatu', en: 'Print PDF' },
    submitBtn: { es: 'Preparar Dossier Euskadi', eu: 'Prestatu Euskadi Dossierra', en: 'Generate Euskadi Brief' },
    readyTitle: { es: 'Resumen de Dossier Preparado', eu: 'Dossier Laburpena Prest', en: 'Institutional Brief Prepared' },
    copyBtn: { es: 'Copiar Resumen', eu: 'Kopiatu Laburpena', en: 'Copy Executive Brief' },
    copiedBtn: { es: 'Copiado al Portapapeles', eu: 'Arbelera Kopiatuta', en: 'Copied to Clipboard' },
    printSaveBtn: { es: 'Guardar / Imprimir PDF', eu: 'Gorde / Inprimatu PDF', en: 'Print / Save PDF Brief' },
    emailBtn: { es: 'Abrir en Correo', eu: 'Ireki Posta Bezeroan', en: 'Open in Email Client' },
    editDetails: { es: 'Editar datos', eu: 'Editatu datuak', en: 'Edit details' },
  },
  footer: {
    summary: {
      es: 'Propuesta institucional para el Gobierno Vasco y entidades vascas en torno al desafío en solitario de Carlos Torre en la Golden Globe Race 2030. Salida: Les Sables-d’Olonne (Francia) · 8 de septiembre de 2030 · Casco Pre-1988 · Tecnología de 1968.',
      eu: 'Eusko Jaurlaritzari eta euskal erakundeei zuzendutako proposamena, Carlos Torrek 2030eko Golden Globe Racen egingo duen erronka bakarlarirako. Irteera: Les Sables-d’Olonne (Frantzia) · 2030eko irailak 8 · 1988 aurreko kroskoa · 1968ko teknologia.',
      en: 'Institutional partnership showcase for Euskadi / Basque Government backing Carlos Torre’s 2030 Golden Globe Race challenge. Start: Les Sables-d’Olonne, France · September 8, 2030 · Pre-1988 Hull Design · 1968 Technology.',
    },
    ggrLink: { es: 'Perfil Oficial GGR', eu: 'GGR Orri Ofiziala', en: 'Official GGR Page' },
  },
} as const;
