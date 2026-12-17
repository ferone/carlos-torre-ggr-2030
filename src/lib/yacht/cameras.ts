import type { LocalizedText } from '../i18n';
export type CameraPreset =
  | 'hero'
  | 'sailCrest'
  | 'genoaFlag'
  | 'hullLogo'
  | 'portSide'
  | 'cockpit'
  | 'interior'
  | 'stern'
  | 'bow';

export interface OrbitState {
  theta: number;
  phi: number;
  radius: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

export const CAMERA_PRESETS: Record<CameraPreset, { label: LocalizedText } & OrbitState> = {
  hero: {
    label: { es: '3/4 Mar', eu: '3/4 Itsasoa', en: '3/4 Ocean' },
    theta: .51,
    phi: 1.65,
    radius: 25.6,
    targetX: 0.35,
    targetY: 6.85,
    targetZ: 0,
  },
  sailCrest: {
    label: { es: 'Vela Mayor', eu: 'Bela Nagusia', en: 'Main Sail' },
    theta: 0.08,
    phi: 1.44,
    radius: 11.2,
    targetX: -1.15,
    targetY: 7.7,
    targetZ: 0,
  },
  genoaFlag: {
    label: { es: 'Génova', eu: 'Genova', en: 'Genoa' },
    theta: 0.14,
    phi: 1.45,
    radius: 10.6,
    targetX: 3.15,
    targetY: 4.85,
    targetZ: 0.25,
  },
  hullLogo: {
    label: { es: 'Nombre Casco', eu: 'Krosko Izena', en: 'Hull Logo' },
    theta: 0.08,
    phi: 1.42,
    radius: 8.6,
    targetX: 0.65,
    targetY: 0.48,
    targetZ: 0,
  },
  portSide: {
    label: { es: 'Babor Exterior', eu: 'Ababor Kanpoa', en: 'Port View' },
    theta: 2.94,
    phi: 1.34,
    radius: 26.1,
    targetX: 0.2,
    targetY: 6.75,
    targetZ: 0,
  },
  cockpit: {
    label: { es: 'Timón y Bañera', eu: 'Lema eta Bainera', en: 'Cockpit Macro' },
    theta: -0.92,
    phi: 1.02,
    radius: 3.95,
    targetX: -2.85,
    targetY: 1.16,
    targetZ: 0.05,
  },
  interior: {
    label: { es: 'Corte Interior', eu: 'Barne Ebakidura', en: 'Interior Cutaway' },
    theta: 0.14,
    phi: 1.32,
    radius: 8.6,
    targetX: 0.25,
    targetY: 0.56,
    targetZ: 0,
  },
  stern: {
    label: { es: 'Veleta Popa', eu: 'Popa Veleta', en: 'Windvane' },
    theta: -0.95,
    phi: 1.24,
    radius: 11.5,
    targetX: -3.1,
    targetY: 1.85,
    targetZ: 0,
  },
  bow: {
    label: { es: 'Proa y Ancla', eu: 'Branka eta Aingura', en: 'Bow Macro' },
    theta: 0.92,
    phi: 1.24,
    radius: 6.4,
    targetX: 4.75,
    targetY: 1.32,
    targetZ: 0,
  },
};

interface InteriorStation extends OrbitState {
  id: string;
  label: LocalizedText;
  detail: LocalizedText;
}

export const INTERIOR_STATIONS: InteriorStation[] = [
  {
    id: 'vberth',
    label: { es: '01 · Litera Proa y Pozo', eu: '01 · Brankako Ohea', en: '01 · V-Berth & Chain' },
    detail: {
      es: 'Litera doble en V adaptada a la amura, cajoneras, tanque de agua proel y mamparo estanco de colisión para la cadena.',
      eu: 'Brankako V formako ohe bikoitza, tiraderak, aurreko ur-depositua eta katearen konpartimentu estankoa.',
      en: 'Hull-fitted bow V-berth double bed with drawers, forward reserve water tank & watertight collision chain locker.',
    },
    theta: 0.22,
    phi: 1.28,
    radius: 3.6,
    targetX: 3.2,
    targetY: 0.48,
    targetZ: 0,
  },
  {
    id: 'head',
    label: { es: '02 · Aseo y Armario Agua', eu: '02 · Komuna eta Armairua', en: '02 · Head & Wet Locker' },
    detail: {
      es: 'Inodoro marino manual con bomba de bronce a babor, lavabo inox y armario ventilado de ropa de aguas a estribor.',
      eu: 'Brontzezko ponpa eskuzko komun marino bat ababorrean eta ur-arropen armairua istriborrean.',
      en: 'Manual bronze-pump marine head & stainless basin to port, with ventilated oilskin wet locker opposite to starboard.',
    },
    theta: 0.18,
    phi: 1.3,
    radius: 3.2,
    targetX: 1.85,
    targetY: 0.52,
    targetZ: -0.05,
  },
  {
    id: 'saloon',
    label: { es: '03 · Salón y Techo', eu: '03 · Aretoa eta Sabaia', en: '03 · Saloon & Ceiling' },
    detail: {
      es: 'Techo interior abovedado con baos de teca, portillos de bronce, mesa abatible, estanterías curvas y tanque de agua bajo el suelo.',
      eu: 'Tekazko habedun sabai gangatua, brontzezko portilloak, mahai tolesgarria, apal kurbatuak eta zolako ur-depositua.',
      en: 'Vaulted Herreshoff deckhead with teak beams, oval bronze portlights, drop-leaf saloon table, settees, curved stowage shelves & bilge water tank.',
    },
    theta: 0.14,
    phi: 1.32,
    radius: 3.7,
    targetX: 0.45,
    targetY: 0.52,
    targetZ: 0,
  },
  {
    id: 'galley',
    label: { es: '04 · Cocina Basculante', eu: '04 · Sukalde Baskulatzailea', en: '04 · Offshore Galley' },
    detail: {
      es: 'Cocina en L ceñida al casco a babor con fogón cardán, fregadero y tubería de agua dulce ajustada a la curva del casco.',
      eu: 'Ababorreko kroskora itsatsitako L-sukaldea cardan labearekin, harraskarekin eta kroskoaren kurba jarraitzen duen ur-hodiarekin.',
      en: 'Port L-galley tucked close to the hull with gimballed 2-burner stove, crash bar, stainless sink & hull-hugging brass hand-pump water line.',
    },
    theta: 0.18,
    phi: 1.3,
    radius: 3.2,
    targetX: -0.82,
    targetY: 0.56,
    targetZ: -0.35,
  },
  {
    id: 'nav',
    label: { es: '05 · Cartas y Radio SSB', eu: '05 · Kartak eta SSB Irratia', en: '05 · Chart & SSB Radio' },
    detail: {
      es: 'Mesa de cartas compacta a estribor con consola vertical de radio HF/SSB y VHF hasta el casco, reloj, barómetro y luz roja.',
      eu: 'Istriborreko karta-mahai trinkoa eta kroskoraino doan HF/SSB + VHF irrati-kontsola bertikala, erlojua eta barometroa.',
      en: 'Compact starboard chart desk & full-depth hull-conforming HF/SSB + VHF radio console, brass clock, barometer & red night lamp.',
    },
    theta: -0.24,
    phi: 1.28,
    radius: 3.1,
    targetX: -0.8,
    targetY: 0.58,
    targetZ: 0.48,
  },
  {
    id: 'engine',
    label: { es: '06 · Motor', eu: '06 · Motorra', en: '06 · Engine' },
    detail: {
      es: 'Mamparo de 3 puertas: dos camarotes individuales de popa con puertas de pie flanqueando la sala central aislada del motor diésel y gasoil.',
      eu: '3 ateko trenkada: zutik sartzeko popako bi banakako ganbera, erdiko diesel motor eta erregai gela isolatuaren alboetan.',
      en: '3-door aft bulkhead: twin standing walk-through single-bed aft cabins flanking the isolated central 3-cylinder marine diesel & fuel bay.',
    },
    theta: 0.22,
    phi: 1.3,
    radius: 4.0,
    targetX: -2.62,
    targetY: -0.02,
    targetZ: 0,
  },
];
