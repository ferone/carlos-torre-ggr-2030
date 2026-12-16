import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import * as THREE from 'three';
import {
  Anchor,
  Compass,
  Flag,
  ImagePlus,
  Layers,
  Maximize2,
  Minimize2,
  Minus,
  Mouse,
  Paintbrush,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sailboat,
  Scissors,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Wind,
} from 'lucide-react';
import { HULL_SWATCHES, YACHT_SPECS } from '../data/campaignData';
import { t, UI_COPY, type Lang, type LocalizedText } from '../lib/i18n';
import { SAMPLE_SPONSOR_EMBLEMS } from '../lib/sponsorEmblems';
import {
  buildComplexYacht,
  createGenoaBrandingTexture,
  createHullBrandingTexture,
  createSailBrandingTexture,
  createTwilightEnvTexture,
  type BuiltYachtMeshes,
  type LogoRenderOptions,
  type YachtCopyOverrides,
  type YachtModelId,
} from '../lib/yachtGeometry';
import { BoatMotion } from '../lib/yacht/boatMotion';
import {
  OceanWaveField,
  SEA_MOODS,
  cloneSeaMood,
  createOceanSurface,
  createSkyDome,
  lerpSeaMood,
  type SeaMoodId,
} from '../lib/yacht/ocean';
import { SprayParticles } from '../lib/yacht/spray';

type LightingMood = SeaMoodId;

const EUSKADI_COPY_OVERRIDES: YachtCopyOverrides = {
  defaultLabel: 'MINNEHAHA EUSKADI',
  hullSubtitleShort: 'CARLOS TORRE · EUSKADI GGR 2030',
  hullSubtitleLong: 'CARLOS TORRE · GOLDEN GLOBE RACE 2030',
  sailSubtitle: 'GGR 2030 · EUSKADI',
};

const STUDIO_FOG = new THREE.Color('#040B14');

const STAGE_WINDOWS = {
  hull: [0.0, 0.14],
  deck: [0.18, 0.32],
  hardware: [0.36, 0.48],
  steering: [0.52, 0.62],
  rig: [0.66, 0.78],
  sails: [0.81, 0.89],
  sea: [0.92, 1.0],
} as const;

interface Yacht3DAssemblyProps {
  lang: Lang;
  brandName: string;
  onBrandNameChange: (name: string) => void;
  sponsorLogoDataUrl: string | null;
  sponsorLogoName: string;
  onSponsorLogoChange: (dataUrl: string | null, fileName: string) => void;
  genoaLogoDataUrl: string | null;
  genoaLogoName: string;
  onGenoaLogoChange: (dataUrl: string | null, fileName: string) => void;
  logoOptions: LogoRenderOptions;
  onLogoOptionsChange: (next: LogoRenderOptions) => void;
  onSponsorClick: () => void;
}

type CameraPreset =
  | 'hero'
  | 'sailCrest'
  | 'genoaFlag'
  | 'hullLogo'
  | 'portSide'
  | 'cockpit'
  | 'interior'
  | 'stern'
  | 'bow';

interface OrbitState {
  theta: number;
  phi: number;
  radius: number;
  targetX: number;
  targetY: number;
  targetZ: number;
}

const CAMERA_PRESETS: Record<CameraPreset, { label: LocalizedText } & OrbitState> = {
  hero: {
    label: { es: '3/4 Mar', eu: '3/4 Itsasoa', en: '3/4 Ocean' },
    theta: 0.56,
    phi: 1.38,
    radius: 24.4,
    targetX: 0.35,
    targetY: 5.5,
    targetZ: 0,
  },
  sailCrest: {
    label: { es: 'Vela Mayor', eu: 'Bela Nagusia', en: 'Main Sail' },
    theta: 0.08,
    phi: 1.44,
    radius: 11.2,
    targetX: -1.15,
    targetY: 5.75,
    targetZ: 0,
  },
  genoaFlag: {
    label: { es: 'Génova · Ikurriña', eu: 'Genova · Ikurriña', en: 'Genoa Flag' },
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
    radius: 21.5,
    targetX: 0.2,
    targetY: 4.65,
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

const ASSEMBLY_STEPS: Array<{ threshold: number; stop: number; label: LocalizedText }> = [
  { threshold: 0.05, stop: 0.16, label: { es: '01 · Casco e Interior', eu: '01 · Kroskoa eta Barnea', en: '01 · Hull & Ribs' } },
  { threshold: 0.18, stop: 0.34, label: { es: '02 · Teca y Portillos', eu: '02 · Teka eta Portilloak', en: '02 · Teak & Ports' } },
  { threshold: 0.36, stop: 0.5, label: { es: '03 · Herrajes y Dorades', eu: '03 · Maniobra', en: '03 · Hardware' } },
  { threshold: 0.52, stop: 0.64, label: { es: '04 · Timón y Veleta 68', eu: '04 · Lema eta 68 Veleta', en: '04 · Helm & Vane' } },
  { threshold: 0.66, stop: 0.9, label: { es: '05 · Palo y Velas', eu: '05 · Masta eta Belak', en: '05 · Spars & Sails' } },
  { threshold: 0.92, stop: 1.0, label: { es: '06 · Océano y Cielo 3D', eu: '06 · Ozeano eta Zerua', en: '06 · Ocean & Sky' } },
];

interface InteriorStation extends OrbitState {
  id: string;
  label: LocalizedText;
  detail: LocalizedText;
}

const INTERIOR_STATIONS: InteriorStation[] = [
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
    label: { es: '06 · 3 Puertas, Camarotes y Motor', eu: '06 · 3 Ateak, Ganberak eta Motorra', en: '06 · 3 Doors, Aft Cabins & Diesel' },
    detail: {
      es: 'Mamparo de 3 puertas: dos camarotes individuales de popa con puertas de pie flanqueando la sala central aislada del motor diésel y gasoil.',
      eu: '3 ateko trenkada: zutik sartzeko popako bi banakako ganbera, erdiko diesel motor eta erregai gela isolatuaren alboetan.',
      en: '3-door aft bulkhead: twin standing walk-through single-bed aft cabins flanking the isolated central 3-cylinder marine diesel & fuel bay.',
    },
    theta: 0.22,
    phi: 1.3,
    radius: 4.0,
    targetX: -2.0,
    targetY: 0.48,
    targetZ: 0,
  },
];

export function Yacht3DAssembly({
  lang,
  brandName,
  onBrandNameChange,
  sponsorLogoDataUrl,
  sponsorLogoName,
  onSponsorLogoChange,
  genoaLogoDataUrl,
  genoaLogoName,
  onGenoaLogoChange,
  logoOptions,
  onLogoOptionsChange,
  onSponsorClick,
}: Yacht3DAssemblyProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const genoaInputRef = useRef<HTMLInputElement>(null);

  const [selectedModel, setSelectedModel] = useState<YachtModelId>('cape-george-36');
  const [selectedSwatchId, setSelectedSwatchId] = useState<string>(HULL_SWATCHES[0].id);
  const [assembly, setAssembly] = useState(1.0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [cutaway, setCutaway] = useState(false);
  const [activeRoom, setActiveRoom] = useState<string | null>(null);
  const [lightingMood, setLightingMood] = useState<LightingMood>('dawn');
  const [webglError, setWebglError] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>('hero');
  const [loadedLogoImg, setLoadedLogoImg] = useState<HTMLImageElement | null>(null);
  const [loadedGenoaImg, setLoadedGenoaImg] = useState<HTMLImageElement | null>(null);
  const [dragHover, setDragHover] = useState(false);
  const [genoaDragHover, setGenoaDragHover] = useState(false);
  const [wheelZoomEnabled, setWheelZoomEnabled] = useState(true);
  const [isFullscreenStudio, setIsFullscreenStudio] = useState(false);

  const assemblyTargetRef = useRef(1.0);
  const assemblyCurrentRef = useRef(0.16);
  const explodedRef = useRef(false);
  const explodedFactorRef = useRef(0);
  const cutawayRef = useRef(false);
  const cutawayFactorRef = useRef(0);
  const hasAutoPlayedOnViewRef = useRef(false);
  const wheelZoomRef = useRef(true);
  const seaMoodTargetRef = useRef<LightingMood>('dawn');
  const seaLiftRef = useRef(0);

  const orbitTargetRef = useRef<OrbitState>({
    theta: CAMERA_PRESETS.hero.theta,
    phi: CAMERA_PRESETS.hero.phi,
    radius: CAMERA_PRESETS.hero.radius,
    targetX: CAMERA_PRESETS.hero.targetX,
    targetY: CAMERA_PRESETS.hero.targetY,
    targetZ: CAMERA_PRESETS.hero.targetZ,
  });
  const orbitCurrentRef = useRef<OrbitState>({ ...orbitTargetRef.current });

  const builtRef = useRef<BuiltYachtMeshes | null>(null);
  const viewportResizeRef = useRef<(() => void) | null>(null);
  const speedReadoutRef = useRef<HTMLSpanElement>(null);
  const heelReadoutRef = useRef<HTMLSpanElement>(null);
  const telemetryRef = useRef<HTMLDivElement>(null);
  const sceneLightingRef = useRef<{
    hemi: THREE.HemisphereLight;
    sun: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
    fill: THREE.PointLight;
    interiorFill: THREE.PointLight;
  } | null>(null);

  const activeSwatch = HULL_SWATCHES.find((s) => s.id === selectedSwatchId) || HULL_SWATCHES[0];
  const spec = YACHT_SPECS[selectedModel];

  useEffect(() => {
    wheelZoomRef.current = wheelZoomEnabled;
  }, [wheelZoomEnabled]);

  // Escape exits fullscreen studio cleanly
  useEffect(() => {
    if (!isFullscreenStudio) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreenStudio(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreenStudio]);

  // Trigger smooth camera resize whenever fullscreen toggles
  useEffect(() => {
    const tid = window.setTimeout(() => {
      viewportResizeRef.current?.();
    }, 40);
    return () => window.clearTimeout(tid);
  }, [isFullscreenStudio]);

  useEffect(() => {
    if (!sponsorLogoDataUrl) {
      setLoadedLogoImg(null);
      return;
    }
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (active) setLoadedLogoImg(img);
    };
    img.src = sponsorLogoDataUrl;
    return () => {
      active = false;
    };
  }, [sponsorLogoDataUrl]);

  useEffect(() => {
    if (!genoaLogoDataUrl) {
      setLoadedGenoaImg(null);
      return;
    }
    let active = true;
    const img = new Image();
    img.onload = () => {
      if (active) setLoadedGenoaImg(img);
    };
    img.src = genoaLogoDataUrl;
    return () => {
      active = false;
    };
  }, [genoaLogoDataUrl]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !hasAutoPlayedOnViewRef.current) {
            hasAutoPlayedOnViewRef.current = true;
            assemblyCurrentRef.current = 0.08;
            assemblyTargetRef.current = 1.0;
            setAssembly(1.0);
            setIsAutoPlaying(true);
          }
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!isAutoPlaying) return;
    let startVal = assemblyCurrentRef.current;
    if (startVal >= 0.98) {
      startVal = 0.05;
      assemblyCurrentRef.current = 0.05;
    }
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const next = Math.min(1, startVal + dt * 0.24);
      startVal = next;
      assemblyTargetRef.current = next;
      setAssembly(next);
      if (next >= 1) {
        setIsAutoPlaying(false);
        return;
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [isAutoPlaying]);

  useEffect(() => {
    assemblyTargetRef.current = assembly;
  }, [assembly]);

  useEffect(() => {
    explodedRef.current = exploded;
  }, [exploded]);

  useEffect(() => {
    cutawayRef.current = cutaway;
  }, [cutaway]);

  // Hot-update Exterior Hull, Both Mainsail Faces & Both Genoa Faces cleanly on any brand/logo edit
  useEffect(() => {
    const built = builtRef.current;
    if (!built) return;

    const nextHullTex = createHullBrandingTexture(
      brandName,
      activeSwatch.hex,
      activeSwatch.cove,
      loadedLogoImg,
      logoOptions,
      EUSKADI_COPY_OVERRIDES.defaultLabel,
      EUSKADI_COPY_OVERRIDES.hullSubtitleShort,
      EUSKADI_COPY_OVERRIDES.hullSubtitleLong
    );
    const oldHullMap = built.hullExteriorMat.map;
    built.hullExteriorMat.map = nextHullTex;
    built.hullExteriorMat.needsUpdate = true;
    oldHullMap?.dispose();

    const nextStbdSailTex = createSailBrandingTexture(
      brandName,
      activeSwatch.cove,
      built.mainSailMeta.stbdTri,
      loadedLogoImg,
      logoOptions,
      EUSKADI_COPY_OVERRIDES.sailSubtitle,
      EUSKADI_COPY_OVERRIDES.defaultLabel
    );
    const oldStbdSail = built.mainSailStbdMat.map;
    built.mainSailStbdMat.map = nextStbdSailTex;
    built.mainSailStbdMat.needsUpdate = true;
    oldStbdSail?.dispose();

    const nextPortSailTex = createSailBrandingTexture(
      brandName,
      activeSwatch.cove,
      built.mainSailMeta.portTri,
      loadedLogoImg,
      logoOptions,
      EUSKADI_COPY_OVERRIDES.sailSubtitle,
      EUSKADI_COPY_OVERRIDES.defaultLabel
    );
    const oldPortSail = built.mainSailPortMat.map;
    built.mainSailPortMat.map = nextPortSailTex;
    built.mainSailPortMat.needsUpdate = true;
    oldPortSail?.dispose();

    const nextStbdGenoaTex = createGenoaBrandingTexture(
      activeSwatch.cove,
      built.genoaMeta.stbdTri,
      loadedGenoaImg,
      logoOptions.scale
    );
    const oldStbdGenoa = built.genoaStbdMat.map;
    built.genoaStbdMat.map = nextStbdGenoaTex;
    built.genoaStbdMat.needsUpdate = true;
    oldStbdGenoa?.dispose();

    const nextPortGenoaTex = createGenoaBrandingTexture(
      activeSwatch.cove,
      built.genoaMeta.portTri,
      loadedGenoaImg,
      logoOptions.scale
    );
    const oldPortGenoa = built.genoaPortMat.map;
    built.genoaPortMat.map = nextPortGenoaTex;
    built.genoaPortMat.needsUpdate = true;
    oldPortGenoa?.dispose();
  }, [brandName, activeSwatch, loadedLogoImg, loadedGenoaImg, logoOptions]);

  // Live Lighting Mood switching without scene teardown
  useEffect(() => {
    seaMoodTargetRef.current = lightingMood;
    const lights = sceneLightingRef.current;
    if (!lights) return;
    if (lightingMood === 'dawn') {
      lights.hemi.color.set('#96C2F0');
      lights.hemi.groundColor.set('#091626');
      lights.hemi.intensity = 1.15;
      lights.sun.color.set('#FFE3B3');
      lights.sun.intensity = 2.4;
      lights.rim.color.set('#4D8EF7');
      lights.rim.intensity = 1.45;
      lights.fill.intensity = 1.1;
    } else if (lightingMood === 'drydock') {
      lights.hemi.color.set('#C5D5E8');
      lights.hemi.groundColor.set('#141E2B');
      lights.hemi.intensity = 1.45;
      lights.sun.color.set('#FFF6E8');
      lights.sun.intensity = 2.1;
      lights.rim.color.set('#7AA8E8');
      lights.rim.intensity = 1.25;
      lights.fill.intensity = 1.4;
    } else {
      lights.hemi.color.set('#5C7FA3');
      lights.hemi.groundColor.set('#050B14');
      lights.hemi.intensity = 0.9;
      lights.sun.color.set('#F5B971');
      lights.sun.intensity = 1.85;
      lights.rim.color.set('#38BDF8');
      lights.rim.intensity = 1.85;
      lights.fill.intensity = 0.8;
    }
  }, [lightingMood]);

  // Build Three.js Scene per yacht model
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    setWebglError(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const fog = new THREE.FogExp2(STUDIO_FOG.clone(), 0.015);
    scene.fog = fog;
    const envTex = createTwilightEnvTexture(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      4000
    );

    const hemi = new THREE.HemisphereLight('#96C2F0', '#091626', 1.15);
    const sun = new THREE.DirectionalLight('#FFE3B3', 2.4);
    sun.position.set(14, 18, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -14;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 70;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    const sunDir = sun.position.clone().normalize();

    const rim = new THREE.DirectionalLight('#4D8EF7', 1.45);
    rim.position.set(-14, 8, -12);

    const fill = new THREE.PointLight('#D4A253', 1.1, 24);
    fill.position.set(2, 4.5, 5);

    const interiorFill = new THREE.PointLight('#FFF0D4', 1.4, 18);
    interiorFill.position.set(0.4, 3.2, 0.2);

    scene.add(hemi, sun, rim, fill, interiorFill);
    sceneLightingRef.current = { hemi, sun, rim, fill, interiorFill };

    const built = buildComplexYacht(
      selectedModel,
      brandName,
      activeSwatch.hex,
      activeSwatch.cove,
      loadedLogoImg,
      logoOptions,
      loadedGenoaImg,
      EUSKADI_COPY_OVERRIDES
    );
    builtRef.current = built;

    // Naval Drydock Blueprint Grid, right under the keel
    const blueprintGrid = new THREE.GridHelper(34, 34, '#D4A253', '#132B49');
    blueprintGrid.position.y = built.keelBottomY - 0.06;
    const gridMats = Array.isArray(blueprintGrid.material)
      ? blueprintGrid.material
      : [blueprintGrid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.35;
    });
    scene.add(blueprintGrid);

    // Open ocean: Gerstner wave field shared by the shader and the yacht's buoyancy
    const waveField = new OceanWaveField();
    const ocean = createOceanSurface(waveField, built.waterline);
    const sky = createSkyDome();
    const spray = new SprayParticles();
    scene.add(sky.mesh, ocean.mesh, spray.points);
    const motion = new BoatMotion(built.waterHalfLength, built.waterHalfBeam);
    const mood = cloneSeaMood(SEA_MOODS[seaMoodTargetRef.current]);

    const yachtGroup = new THREE.Group();
    yachtGroup.rotation.order = 'YZX';
    scene.add(yachtGroup);
    yachtGroup.add(
      built.hullGroup,
      built.interiorLinerGroup,
      built.deckGroup,
      built.hardwareGroup,
      built.steeringGroup,
      built.rigGroup,
      built.sailsGroup
    );
    const { underwater, tiller, vane } = built.steeringParts;

    // ── Advanced Macro Mouse Controls: Orbit + Right/Shift Pan + Wheel Macro Zoom + Double-Click Focus ──
    let dragMode: 'none' | 'orbit' | 'pan' = 'none';
    let prevX = 0;
    let prevY = 0;
    let pinchDist = 0;
    const activeTouches = new Map<number, { x: number; y: number }>();
    const domEl = renderer.domElement;
    const raycaster = new THREE.Raycaster();

    const onContextMenu = (e: MouseEvent) => e.preventDefault();

    const onPointerDown = (e: PointerEvent) => {
      activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activeTouches.size === 2) {
        const pts = [...activeTouches.values()];
        pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        dragMode = 'none';
        return;
      }
      prevX = e.clientX;
      prevY = e.clientY;
      dragMode = e.button === 2 || e.shiftKey ? 'pan' : 'orbit';
      domEl.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (activeTouches.has(e.pointerId)) {
        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (activeTouches.size === 2) {
        const pts = [...activeTouches.values()];
        const nextDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (pinchDist > 0) {
          const delta = (pinchDist - nextDist) * 0.04;
          orbitTargetRef.current.radius = THREE.MathUtils.clamp(
            orbitTargetRef.current.radius + delta,
            1.45,
            30
          );
        }
        pinchDist = nextDist;
        return;
      }
      if (dragMode === 'none') return;

      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;

      if (dragMode === 'pan') {
        const panScale = Math.max(0.003, orbitTargetRef.current.radius * 0.0012);
        const forward = new THREE.Vector3();
        camera.getWorldDirection(forward);
        const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
        const up = camera.up.clone().normalize();
        orbitTargetRef.current.targetX = THREE.MathUtils.clamp(
          orbitTargetRef.current.targetX - right.x * dx * panScale + up.x * dy * panScale,
          -6.5,
          7.0
        );
        orbitTargetRef.current.targetY = THREE.MathUtils.clamp(
          orbitTargetRef.current.targetY - right.y * dx * panScale + up.y * dy * panScale,
          -1.2,
          12.0
        );
        orbitTargetRef.current.targetZ = THREE.MathUtils.clamp(
          orbitTargetRef.current.targetZ - right.z * dx * panScale,
          -3.0,
          3.0
        );
      } else {
        const rotSpeed = THREE.MathUtils.clamp(0.003 + orbitTargetRef.current.radius * 0.00025, 0.0035, 0.0085);
        orbitTargetRef.current.theta -= dx * rotSpeed;
        orbitTargetRef.current.phi = THREE.MathUtils.clamp(
          orbitTargetRef.current.phi - dy * rotSpeed * 0.85,
          0.22,
          1.54
        );
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      activeTouches.delete(e.pointerId);
      if (activeTouches.size < 2) pinchDist = 0;
      dragMode = 'none';
      if (domEl.hasPointerCapture(e.pointerId)) {
        domEl.releasePointerCapture(e.pointerId);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!wheelZoomRef.current) return;
      e.preventDefault();
      const step = e.deltaY * Math.max(0.0022, orbitTargetRef.current.radius * 0.00055);
      orbitTargetRef.current.radius = THREE.MathUtils.clamp(
        orbitTargetRef.current.radius + step,
        1.45,
        30
      );
    };

    const onDoubleClick = (e: MouseEvent) => {
      const rect = domEl.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
        -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(yachtGroup.children, true).filter((h) => h.object.visible);
      if (hits.length > 0) {
        const pt = hits[0].point;
        orbitTargetRef.current.targetX = THREE.MathUtils.clamp(pt.x, -6.5, 7.0);
        orbitTargetRef.current.targetY = THREE.MathUtils.clamp(pt.y - seaLiftRef.current, -1.2, 12.0);
        orbitTargetRef.current.targetZ = THREE.MathUtils.clamp(pt.z, -2.5, 2.5);
        orbitTargetRef.current.radius = Math.max(1.85, Math.min(orbitTargetRef.current.radius * 0.42, 3.6));
      }
    };

    domEl.addEventListener('contextmenu', onContextMenu);
    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('pointercancel', onPointerUp);
    domEl.addEventListener('wheel', onWheel, { passive: false });
    domEl.addEventListener('dblclick', onDoubleClick);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    viewportResizeRef.current = handleResize;
    window.addEventListener('resize', handleResize);

    // Pause rendering while the studio is scrolled out of view
    let onScreen = true;
    const visObs = new IntersectionObserver((entries) => {
      onScreen = entries.some((e) => e.isIntersecting);
    });
    visObs.observe(container);

    const stage = (val: number, key: keyof typeof STAGE_WINDOWS) => {
      const [start, end] = STAGE_WINDOWS[key];
      const tNorm = THREE.MathUtils.clamp((val - start) / (end - start), 0, 1);
      return 1 - (1 - tNorm) * (1 - tNorm) * (1 - tNorm);
    };

    let rafId = 0;
    const clock = new THREE.Clock();
    let prevElapsed = 0;
    let travel = 0;
    let telemetryTimer = 0;
    const lookCenter = new THREE.Vector3();
    const bowLocal = new THREE.Vector3();
    const sprayOrigin = new THREE.Vector3();
    const sprayVel = new THREE.Vector3();
    const airVel = new THREE.Vector3();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const dt = Math.min(0.1, Math.max(0.004, elapsed - prevElapsed));
      prevElapsed = elapsed;
      if (!onScreen) return;
      const damp = 1 - Math.exp(-dt * 8.5);

      assemblyCurrentRef.current += (assemblyTargetRef.current - assemblyCurrentRef.current) * damp;
      const p = assemblyCurrentRef.current;

      explodedFactorRef.current += ((explodedRef.current ? 1 : 0) - explodedFactorRef.current) * damp;
      const exp = explodedFactorRef.current;
      cutawayFactorRef.current += ((cutawayRef.current ? 1 : 0) - cutawayFactorRef.current) * damp;
      const cut = cutawayFactorRef.current;
      lerpSeaMood(mood, SEA_MOODS[seaMoodTargetRef.current], 1 - Math.exp(-dt * 1.6));

      // ── Build choreography. Liner/framing always share the hull transform ──
      const hullP = stage(p, 'hull');
      built.hullGroup.visible = hullP > 0.01;
      built.hullGroup.position.y = (1 - hullP) * -1.2;
      built.hullGroup.scale.setScalar(0.84 + 0.16 * hullP);
      const deckP = stage(p, 'deck');
      built.setCutaway(cut > 0.05);
      built.interiorLinerGroup.position.copy(built.hullGroup.position);
      built.interiorLinerGroup.scale.copy(built.hullGroup.scale);
      built.interiorLinerGroup.visible = built.hullGroup.visible && (deckP < 0.995 || exp > 0.01 || cut > 0.01);

      // Keep port deck, port cabin trunk windows, and full vaulted interior ceiling IN PLACE during Cross-Section!
      built.deckGroup.visible = deckP > 0.01;
      built.deckGroup.position.y = (1 - deckP) * 3.2 + exp * 2.2;

      const hwP = stage(p, 'hardware');
      built.hardwareGroup.visible = hwP > 0.01 && cut < 0.55;
      built.hardwareGroup.position.y = (1 - hwP) * 4.0 + exp * 4.0 + cut * 2.2;

      const steerP = stage(p, 'steering');
      built.steeringGroup.visible = steerP > 0.01;
      underwater.position.set(-exp * 1.8, -(1 - steerP) * 2.4, 0);
      tiller.userData.offsetY = (1 - steerP) * 1.6 + exp * 2.2;
      vane.position.x = -(1 - steerP) * 2.6 - exp * 2.6 + vane.userData.baseX;

      const rigP = stage(p, 'rig');
      built.rigGroup.visible = rigP > 0.01 && cut < 0.55;
      built.rigGroup.position.y = (1 - rigP) * 6.0 + exp * 6.0 + cut * 3.2;

      const sailsP = stage(p, 'sails');
      built.sailsGroup.visible = sailsP > 0.01 && cut < 0.35;
      built.sailsGroup.position.set(0, exp * 6.0 + cut * 3.2, exp * 2.4);

      // ── Sea trial: float, sail, heel, pitch and heave on the shared wave field ──
      const seaP = stage(p, 'sea') * (1 - exp) * (1 - cut);
      gridMats.forEach((m) => {
        m.opacity = 0.35 * (1 - seaP);
      });
      blueprintGrid.visible = seaP < 0.96;
      interiorFill.intensity = 1.65 * (1 - seaP * 0.8) + cut * 2.2;

      const speed = mood.speed * seaP;
      travel += speed * dt;
      waveField.update(elapsed, travel, mood.seaState * Math.max(0.001, seaP));
      const st = motion.update(dt, elapsed, waveField, mood.heelDeg, mood.gust);

      yachtGroup.position.y = seaP * (built.floatOffset + st.heave);
      yachtGroup.rotation.set((st.roll - st.heel) * seaP, st.yaw * seaP, st.pitch * seaP);

      const rudder = THREE.MathUtils.clamp(-st.yawRate * 3.5, -0.35, 0.35) * seaP;
      tiller.position.y = tiller.userData.baseY + tiller.userData.offsetY;
      tiller.position.x = tiller.userData.baseX - exp * 1.2;
      const gust = st.gust;
      built.animate({
        time: elapsed,
        trim: 0.3 + 0.03 * Math.sin(elapsed * 0.2) + 0.04 * (1 - seaP),
        jibTrim: 0.2 + 0.03 * (1 - seaP),
        twist: 0.13 + 0.06 * (gust - 1),
        flutter: (0.12 + mood.flutter * seaP) * (0.6 + 0.4 * gust),
        luff: Math.max(0, 0.95 - gust) * 2.2 * seaP,
        power: (0.55 + 0.45 * seaP) * (0.92 + 0.08 * gust),
        hoist: sailsP,
        lee: -1,
        rudder,
        apparentWind: -0.8 + 0.06 * Math.sin(elapsed * 0.7),
        gust,
        travel,
        showSheets: exp < 0.05 && cut < 0.05,
      });

      ocean.mesh.visible = seaP > 0.004;
      sky.mesh.visible = seaP > 0.004;
      ocean.mesh.position.y = (1 - seaP) * (built.keelBottomY - 0.6);
      ocean.update(waveField, {
        time: elapsed,
        travel,
        opacity: seaP,
        boatYaw: st.yaw * seaP,
        wakeStrength: seaP * (0.75 + 0.25 * gust),
        mood,
        sunDir,
      });

      fog.density = THREE.MathUtils.lerp(0.015, mood.fogDensity, seaP);
      fog.color.copy(STUDIO_FOG).lerp(mood.skyHorizon, seaP);

      // Bow spray bursts
      yachtGroup.updateMatrixWorld();
      const emitCount = seaP > 0.6 ? Math.floor(st.bowImpact * 26 * mood.seaState + (Math.random() < dt * 14 * seaP ? 1 : 0)) : 0;
      for (let k = 0; k < emitCount; k++) {
        const side = Math.random() < 0.5 ? -1 : 1;
        bowLocal.set(built.waterline.xMax - 0.35 - Math.random() * 0.6, -0.05, side * 0.25);
        sprayOrigin.copy(bowLocal).applyMatrix4(yachtGroup.matrixWorld);
        sprayVel.set(0.8 + Math.random(), 2.2 + 2.6 * st.bowImpact, side * (1.4 + Math.random() * 1.6));
        spray.emit(sprayOrigin, sprayVel, 0.6);
      }
      airVel.set(-speed - 3.2 * gust, 0, -2.6 * gust);
      spray.update(dt, airVel, -0.6);

      // Telemetry readout (DOM writes, no React re-render)
      telemetryTimer -= dt;
      if (telemetryTimer <= 0) {
        telemetryTimer = 0.25;
        const tel = telemetryRef.current;
        if (tel) tel.style.opacity = seaP > 0.5 ? '1' : '0';
        if (speedReadoutRef.current) speedReadoutRef.current.textContent = (speed * 1.944 * (0.93 + 0.07 * gust)).toFixed(1);
        if (heelReadoutRef.current) {
          heelReadoutRef.current.textContent = Math.abs(THREE.MathUtils.radToDeg((st.roll - st.heel) * seaP)).toFixed(0);
        }
      }

      orbitCurrentRef.current.theta += (orbitTargetRef.current.theta - orbitCurrentRef.current.theta) * damp;
      orbitCurrentRef.current.phi += (orbitTargetRef.current.phi - orbitCurrentRef.current.phi) * damp;
      orbitCurrentRef.current.radius += (orbitTargetRef.current.radius - orbitCurrentRef.current.radius) * damp;
      orbitCurrentRef.current.targetX += (orbitTargetRef.current.targetX - orbitCurrentRef.current.targetX) * damp;
      orbitCurrentRef.current.targetY += (orbitTargetRef.current.targetY - orbitCurrentRef.current.targetY) * damp;
      orbitCurrentRef.current.targetZ += (orbitTargetRef.current.targetZ - orbitCurrentRef.current.targetZ) * damp;

      const { theta, phi, radius, targetX, targetY, targetZ } = orbitCurrentRef.current;
      const seaLift = seaP * (built.floatOffset + st.heave * 0.45);
      seaLiftRef.current = seaLift;
      lookCenter.set(targetX, targetY + seaLift, targetZ);
      camera.position.set(
        lookCenter.x + radius * Math.sin(phi) * Math.sin(theta),
        lookCenter.y + radius * Math.cos(phi),
        lookCenter.z + radius * Math.sin(phi) * Math.cos(theta)
      );
      camera.lookAt(lookCenter);
      sky.update({ time: elapsed, opacity: seaP, mood, sunDir, cameraPosition: camera.position });

      renderer.render(scene, camera);
    };

    tiller.userData.baseX = tiller.position.x;
    tiller.userData.baseY = tiller.position.y;
    tiller.userData.offsetY = 0;
    vane.userData.baseX = vane.position.x;
    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      viewportResizeRef.current = null;
      visObs.disconnect();
      domEl.removeEventListener('contextmenu', onContextMenu);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('pointercancel', onPointerUp);
      domEl.removeEventListener('wheel', onWheel);
      domEl.removeEventListener('dblclick', onDoubleClick);

      built.disposables.geometries.forEach((g) => g.dispose());
      built.disposables.materials.forEach((m) => m.dispose());
      built.disposables.textures.forEach((t) => t.dispose());
      ocean.dispose();
      sky.dispose();
      spray.dispose();
      blueprintGrid.geometry.dispose();
      gridMats.forEach((m) => m.dispose());
      envTex.dispose();
      builtRef.current = null;
      sceneLightingRef.current = null;
      renderer.dispose();
    };
  }, [selectedModel]);

  const applyPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    const p = CAMERA_PRESETS[preset];
    if (preset === 'interior') {
      setIsAutoPlaying(false);
      setExploded(false);
      setCutaway(true);
      setActiveRoom(null);
      if (assembly < 0.85) setAssembly(0.9);
      orbitTargetRef.current = {
        theta: 0.14,
        phi: 1.32,
        radius: 8.6,
        targetX: 0.25,
        targetY: 0.56,
        targetZ: 0,
      };
      return;
    }
    setCutaway(false);
    setActiveRoom(null);
    if (assembly < 0.9 && !exploded) {
      setIsAutoPlaying(false);
      assemblyCurrentRef.current = 1.0;
      setAssembly(1.0);
    }
    orbitTargetRef.current = {
      theta: p.theta,
      phi: p.phi,
      radius: p.radius,
      targetX: p.targetX,
      targetY: p.targetY,
      targetZ: p.targetZ,
    };
  };

  const focusInteriorStation = (station: InteriorStation) => {
    setIsAutoPlaying(false);
    setExploded(false);
    setCutaway(true);
    setActivePreset('interior');
    setActiveRoom(station.id);
    if (assembly < 0.85) setAssembly(0.9);
    orbitTargetRef.current = {
      theta: station.theta,
      phi: station.phi,
      radius: station.radius,
      targetX: station.targetX,
      targetY: station.targetY,
      targetZ: station.targetZ,
    };
  };

  const adjustZoom = (delta: number) => {
    orbitTargetRef.current.radius = THREE.MathUtils.clamp(orbitTargetRef.current.radius + delta, 1.45, 30);
  };

  const handleFileSelected = (file: File | undefined, target: 'main' | 'genoa') => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        if (target === 'genoa') onGenoaLogoChange(reader.result, file.name);
        else onSponsorLogoChange(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>, target: 'main' | 'genoa') => {
    handleFileSelected(e.target.files?.[0], target);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>, target: 'main' | 'genoa') => {
    e.preventDefault();
    if (target === 'genoa') setGenoaDragHover(false);
    else setDragHover(false);
    handleFileSelected(e.dataTransfer.files?.[0], target);
  };

  return (
    <section
      id="yacht-studio"
      className="relative py-20 sm:py-28 bg-[#040B14] border-t border-white/10 bg-chart-grid"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs tracking-[0.2em] uppercase text-[#D4A253] mb-3">
              <Sailboat className="w-4 h-4" />
              {t(UI_COPY.studio3d.eyebrow, lang)}
            </div>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#F4F1EA] leading-[1.05]">
              {t(UI_COPY.studio3d.headline1, lang)}
              <br />
              <span className="italic text-[#F0C97E]">{t(UI_COPY.studio3d.headline2, lang)}</span>
            </h2>
          </div>

          <div className="inline-flex p-1.5 rounded-2xl bg-[#081424] border border-[#D4A253]/30 self-start">
            {(['cape-george-36', 'endurance-35'] as const).map((modelId) => {
              const active = selectedModel === modelId;
              return (
                <button
                  key={modelId}
                  type="button"
                  onClick={() => setSelectedModel(modelId)}
                  className={`px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-r from-[#D4A253] to-[#C08935] text-[#040B14] shadow-lg'
                      : 'text-[#9CB0C9] hover:text-[#F4F1EA]'
                  }`}
                >
                  {t(UI_COPY.studio3d.modelLabels[modelId], lang)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive 3D Viewport + Configurator Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* 3D Canvas Viewport Card (supports Fullscreen HD Studio expansion!) */}
          <div
            className={`${
              isFullscreenStudio
                ? 'fixed inset-0 z-[95] rounded-none'
                : 'lg:col-span-8 rounded-3xl'
            } overflow-hidden bg-gradient-to-b from-[#081424] via-[#061120] to-[#040B14] border border-[#D4A253]/25 flex flex-col shadow-[0_24px_80px_rgba(0,0,0,0.6)]`}
          >
            <div
              className={`relative w-full ${
                isFullscreenStudio ? 'flex-1 min-h-[420px]' : 'h-[400px] sm:h-[520px] lg:h-[580px]'
              }`}
            >
              {webglError ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                  <img
                    src="/images/sequence/stage-4.webp"
                    alt="Fitted ocean yacht preview"
                    className="max-h-72 rounded-2xl object-cover mb-4 border border-white/10"
                  />
                  <p className="text-sm text-[#9CB0C9]">WebGL 3D</p>
                </div>
              ) : (
                <div
                  ref={containerRef}
                  className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none"
                  aria-label="Interactive 3D yacht assembly viewer"
                />
              )}

              {/* Compact Top HUD inside 3D Viewport */}
              <div className="relative z-10 p-3 sm:p-4 space-y-2 pointer-events-none">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
                    <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#040B14]/88 border border-white/15 backdrop-blur-md">
                      <Compass className="w-3.5 h-3.5 text-[#D4A253] shrink-0" />
                      <span className="font-mono-tech text-[10px] sm:text-[11px] text-[#F4F1EA]">
                        {t(UI_COPY.studio3d.dragOrbit, lang)}
                      </span>
                    </div>
                    <div
                      ref={telemetryRef}
                      className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#040B14]/88 border border-white/15 backdrop-blur-md transition-opacity duration-700"
                      style={{ opacity: 0 }}
                    >
                      <Wind className="w-3.5 h-3.5 text-[#D4A253]" />
                      <span className="font-mono-tech text-[10px] sm:text-[11px] text-[#F4F1EA]">
                        <span ref={speedReadoutRef}>0.0</span> kn · <span ref={heelReadoutRef}>0</span>°
                      </span>
                    </div>

                    {/* Lighting Mood Switcher (updates Sky Dome, Sun & Ocean live!) */}
                    <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#040B14]/90 border border-white/15 backdrop-blur-md">
                      <Sun className="w-3 h-3 text-[#D4A253] ml-1.5 mr-0.5" />
                      {(['dawn', 'drydock', 'storm'] as LightingMood[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          data-mood={m}
                          onClick={() => setLightingMood(m)}
                          className={`px-2 py-0.5 rounded-full font-mono-tech text-[10px] capitalize cursor-pointer transition-colors ${
                            lightingMood === m
                              ? 'bg-[#D4A253] text-[#040B14] font-semibold'
                              : 'text-[#9CB0C9] hover:text-[#F4F1EA]'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Right HUD: Wheel Zoom Toggle + Macro Zoom +/- + Fullscreen */}
                  <div className="flex items-center gap-1.5 pointer-events-auto">
                    <button
                      type="button"
                      onClick={() => setWheelZoomEnabled((prev) => !prev)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono-tech text-[10px] border backdrop-blur-md cursor-pointer transition-colors ${
                        wheelZoomEnabled
                          ? 'bg-[#040B14]/92 border-[#D4A253] text-[#F0C97E] shadow-md'
                          : 'bg-[#040B14]/85 border-white/15 text-[#9CB0C9]'
                      }`}
                    >
                      <Mouse className="w-3 h-3 shrink-0" />
                      <span className="hidden sm:inline">
                        {wheelZoomEnabled
                          ? t(UI_COPY.studio3d.wheelZoomOn, lang)
                          : t(UI_COPY.studio3d.wheelZoomOff, lang)}
                      </span>
                      <span className="sm:hidden">Zoom</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustZoom(-1.8)}
                      className="p-1.5 rounded-full bg-[#040B14]/80 border border-white/10 text-[#F4F1EA] hover:border-[#D4A253] cursor-pointer"
                      aria-label="Zoom in 3D yacht"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustZoom(1.8)}
                      className="p-1.5 rounded-full bg-[#040B14]/80 border border-white/10 text-[#F4F1EA] hover:border-[#D4A253] cursor-pointer"
                      aria-label="Zoom out 3D yacht"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsFullscreenStudio((prev) => !prev)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#040B14]/80 border border-white/10 text-[#F4F1EA] hover:border-[#D4A253] font-mono-tech text-[10px] cursor-pointer"
                      aria-label="Toggle fullscreen 3D studio"
                    >
                      {isFullscreenStudio ? (
                        <>
                          <Minimize2 className="w-3 h-3 text-[#D4A253]" />
                          {t(UI_COPY.studio3d.fullscreenExit, lang)}
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-3 h-3 text-[#D4A253]" />
                          <span className="hidden sm:inline">{t(UI_COPY.studio3d.fullscreenEnter, lang)}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Camera & Macro Presets Strip */}
                <div className="flex items-center gap-1.5 pointer-events-auto max-w-full overflow-x-auto no-scrollbar sm:flex-wrap">
                  {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((presetKey) => (
                    <button
                      key={presetKey}
                      type="button"
                      data-preset={presetKey}
                      onClick={() => applyPreset(presetKey)}
                      className={`px-2.5 py-1 rounded-full font-mono-tech text-[10px] sm:text-[11px] backdrop-blur-md transition-colors cursor-pointer shrink-0 ${
                        activePreset === presetKey
                          ? 'bg-[#D4A253] text-[#040B14] font-semibold'
                          : 'bg-[#040B14]/75 text-[#9CB0C9] border border-white/10 hover:text-[#F4F1EA]'
                      }`}
                    >
                      {t(CAMERA_PRESETS[presetKey].label, lang)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Docked Bottom Studio Bar */}
            <div className="p-4 sm:p-5 bg-[#040B14]/95 border-t border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setExploded(false);
                      setCutaway(false);
                      setActiveRoom(null);
                      if (assembly >= 0.99 && !isAutoPlaying) {
                        assemblyCurrentRef.current = 0.05;
                        setAssembly(0.05);
                      }
                      setIsAutoPlaying((prev) => !prev);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D4A253] text-[#040B14] font-semibold text-xs hover:bg-[#F0C97E] transition-colors cursor-pointer"
                  >
                    {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {isAutoPlaying ? t(UI_COPY.studio3d.pause, lang) : t(UI_COPY.studio3d.autoAssemble, lang)}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setCutaway(false);
                      setActiveRoom(null);
                      setExploded((prev) => !prev);
                      if (assembly < 0.89) {
                        assemblyCurrentRef.current = 0.9;
                        setAssembly(0.9);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs cursor-pointer transition-colors ${
                      exploded
                        ? 'bg-[#D4A253]/20 border-[#D4A253] text-[#F0C97E] font-semibold'
                        : 'bg-[#081424]/90 border-white/15 text-[#9CB0C9] hover:text-[#F4F1EA]'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {t(UI_COPY.studio3d.exploded, lang)}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setExploded(false);
                      setCutaway((prev) => {
                        const next = !prev;
                        if (next) {
                          setActivePreset('interior');
                          if (assembly < 0.85) setAssembly(0.9);
                          orbitTargetRef.current = {
                            theta: 0.14,
                            phi: 1.32,
                            radius: 8.6,
                            targetX: 0.25,
                            targetY: 0.56,
                            targetZ: 0,
                          };
                        } else {
                          setActiveRoom(null);
                        }
                        return next;
                      });
                    }}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs cursor-pointer transition-colors ${
                      cutaway
                        ? 'bg-[#157A4B]/25 border-[#4ADE80] text-[#4ADE80] font-semibold'
                        : 'bg-[#081424]/90 border-white/15 text-[#9CB0C9] hover:text-[#F4F1EA]'
                    }`}
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    {lang === 'es' ? 'Sección Interior' : lang === 'eu' ? 'Barne Sekzioa' : 'Cross-Section'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setExploded(false);
                      setCutaway(false);
                      setActiveRoom(null);
                      assemblyCurrentRef.current = 0.16;
                      setAssembly(0.16);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#081424]/90 border border-white/15 text-[#9CB0C9] hover:text-[#F4F1EA] text-xs cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    {t(UI_COPY.studio3d.bareHull, lang)}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      setExploded(false);
                      setCutaway(false);
                      setActiveRoom(null);
                      assemblyCurrentRef.current = 1.0;
                      setAssembly(1.0);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#081424]/90 border border-white/15 text-[#9CB0C9] hover:text-[#F4F1EA] text-xs cursor-pointer"
                  >
                    <Wind className="w-3.5 h-3.5 text-[#E85D2A]" />
                    {t(UI_COPY.studio3d.readyToSail, lang)}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setExploded(false);
                      setCutaway(false);
                      setActiveRoom(null);
                      applyPreset('hero');
                    }}
                    className="p-1.5 rounded-full bg-[#081424]/90 border border-white/15 text-[#9CB0C9] hover:text-[#F4F1EA] cursor-pointer"
                    aria-label="Reset camera view"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="font-mono-tech text-xs text-[#F0C97E]">
                  {t(UI_COPY.studio3d.assemblyPct, lang)} {Math.round(assembly * 100)}%
                </span>
              </div>

              <input
                type="range"
                min={0.05}
                max={1}
                step={0.01}
                value={assembly}
                onChange={(e) => {
                  setIsAutoPlaying(false);
                  setAssembly(parseFloat(e.target.value));
                }}
                aria-label="3D yacht assembly progress"
                className="w-full accent-[#D4A253] cursor-pointer h-1.5 rounded-lg bg-[#0E1E33]"
              />

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
                {ASSEMBLY_STEPS.map((st, idx) => {
                  const done = assembly >= st.threshold;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setIsAutoPlaying(false);
                        setExploded(false);
                        setCutaway(false);
                        setActiveRoom(null);
                        setAssembly(st.stop);
                      }}
                      className={`text-left px-2 py-1 rounded-lg font-mono-tech text-[10px] border transition-colors cursor-pointer truncate ${
                        done
                          ? 'bg-[#D4A253]/15 border-[#D4A253]/45 text-[#F0C97E]'
                          : 'bg-[#081424]/65 border-white/5 text-[#9CB0C9]/70'
                      }`}
                    >
                      {t(st.label, lang)}
                    </button>
                  );
                })}
              </div>

              {/* Interactive Interior Cross-Section Compartment Explorer */}
              {cutaway && (
                <div className="rounded-2xl bg-[#081424]/90 border border-[#4ADE80]/30 p-3 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#4ADE80]">
                      {lang === 'es'
                        ? 'SECCIÓN LONGITUDINAL · HAZ CLIC EN CADA COMPARTIMENTO'
                        : lang === 'eu'
                          ? 'BARNE SEKZIOA · EGIN KLIK KONPARTIMENTU BAKOITZEAN'
                          : 'INTERIOR CROSS-SECTION · CLICK ANY COMPARTMENT TO INSPECT'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveRoom(null);
                        orbitTargetRef.current = {
                          theta: 0.24,
                          phi: 1.18,
                          radius: 9.2,
                          targetX: 0.45,
                          targetY: 0.32,
                          targetZ: 0,
                        };
                      }}
                      className="font-mono-tech text-[10px] text-[#9CB0C9] hover:text-[#F4F1EA] cursor-pointer"
                    >
                      {lang === 'es' ? 'Vista completa' : lang === 'eu' ? 'Ikuspegi osoa' : 'Full Cutaway'}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
                    {INTERIOR_STATIONS.map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => focusInteriorStation(st)}
                        className={`text-left px-2 py-1.5 rounded-lg font-mono-tech text-[10px] border transition-colors cursor-pointer truncate ${
                          activeRoom === st.id
                            ? 'bg-[#157A4B]/25 border-[#4ADE80] text-[#4ADE80] font-semibold'
                            : 'bg-[#040B14]/75 border-white/10 text-[#9CB0C9] hover:text-[#F4F1EA]'
                        }`}
                      >
                        {t(st.label, lang)}
                      </button>
                    ))}
                  </div>
                  {activeRoom && (
                    <p className="text-xs text-[#E2E8F0] leading-relaxed pt-0.5">
                      {t(INTERIOR_STATIONS.find((s) => s.id === activeRoom)!.detail, lang)}
                    </p>
                  )}
                </div>
              )}

              {!isFullscreenStudio && (
                <div className="mt-2 rounded-2xl bg-[#081424]/90 border border-[#157A4B]/40 p-4 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#157A4B]/18 border border-[#157A4B]/45 flex items-center justify-center shrink-0 mt-0.5">
                    <ShieldCheck className="w-4 h-4 text-[#4ADE80]" />
                  </div>
                  <div className="space-y-1">
                    <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#4ADE80]">
                      {t(UI_COPY.studio3d.provenanceBox.badge, lang)}
                    </div>
                    <div className="font-display text-xl font-semibold text-[#F4F1EA]">
                      {t(UI_COPY.studio3d.provenanceBox.title, lang)}
                    </div>
                    <p className="text-xs text-[#9CB0C9] leading-relaxed">
                      {t(UI_COPY.studio3d.provenanceBox.copy, lang)}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Main Livery + Genoa Basque Flag + Spec Sheet */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            <div className="rounded-3xl bg-[#081424] border border-[#D4A253]/35 p-5 sm:p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#D4A253]">
                  <Paintbrush className="w-3.5 h-3.5" />
                  {t(UI_COPY.studio3d.liveLiveryTitle, lang)}
                </div>
                <span className="font-mono-tech text-[10px] px-2 py-0.5 rounded-full bg-[#E85D2A]/20 text-[#E85D2A] border border-[#E85D2A]/35">
                  {t(UI_COPY.studio3d.exteriorBadge, lang)}
                </span>
              </div>

              <div>
                <label
                  htmlFor="sponsor-brand-input"
                  className="block text-xs font-medium text-[#9CB0C9] mb-1.5"
                >
                  {t(UI_COPY.studio3d.brandInputLabel, lang)}
                </label>
                <input
                  id="sponsor-brand-input"
                  type="text"
                  maxLength={24}
                  value={brandName}
                  onChange={(e) => onBrandNameChange(e.target.value)}
                  placeholder="MINNEHAHA EUSKADI"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#040B14] border border-[#D4A253]/35 text-sm font-semibold tracking-wider text-[#F4F1EA] uppercase focus:outline-none focus:border-[#F0C97E]"
                />
              </div>

              {/* Main Sail & Hull Crest Uploader */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-[#9CB0C9]">{t(UI_COPY.studio3d.uploadLabel, lang)}</span>
                  {sponsorLogoDataUrl && (
                    <button
                      type="button"
                      onClick={() => onSponsorLogoChange(null, '')}
                      className="inline-flex items-center gap-1 text-[11px] text-[#E85D2A] hover:underline cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" /> {t(UI_COPY.studio3d.clear, lang)}
                    </button>
                  )}
                </div>

                <input
                  ref={fileInputRef}
                  id="sponsor-logo-upload"
                  type="file"
                  accept="image/png,image/svg+xml,image/webp,image/jpeg"
                  onChange={(e) => handleInputChange(e, 'main')}
                  className="hidden"
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragHover(true);
                  }}
                  onDragLeave={() => setDragHover(false)}
                  onDrop={(e) => handleDrop(e, 'main')}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                  }}
                  className={`rounded-2xl border border-dashed p-3 flex items-center gap-3 cursor-pointer transition-colors ${
                    dragHover
                      ? 'border-[#F0C97E] bg-[#D4A253]/15'
                      : 'border-[#D4A253]/40 bg-[#040B14]/80 hover:border-[#F0C97E]'
                  }`}
                >
                  {sponsorLogoDataUrl ? (
                    <div className="w-11 h-11 rounded-xl bg-[#0E1E33] border border-white/10 p-1 flex items-center justify-center shrink-0">
                      <img
                        src={sponsorLogoDataUrl}
                        alt="Uploaded sponsor logo preview"
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-[#D4A253]/12 border border-[#D4A253]/30 flex items-center justify-center shrink-0">
                      <ImagePlus className="w-4 h-4 text-[#D4A253]" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#F4F1EA] truncate">
                      {sponsorLogoDataUrl ? sponsorLogoName : t(UI_COPY.studio3d.dropDefault, lang)}
                    </div>
                    <div className="text-[11px] text-[#9CB0C9] truncate">
                      {sponsorLogoDataUrl
                        ? t(UI_COPY.studio3d.dropSubActive, lang)
                        : t(UI_COPY.studio3d.dropSubDefault, lang)}
                    </div>
                  </div>
                </div>

                <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                  <span className="font-mono-tech text-[10px] text-[#9CB0C9] mr-1">
                    {t(UI_COPY.studio3d.trySample, lang)}
                  </span>
                  {SAMPLE_SPONSOR_EMBLEMS.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => {
                        onBrandNameChange(sample.brandName);
                        onSponsorLogoChange(sample.dataUrl, sample.label);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] cursor-pointer transition-colors ${
                        brandName === sample.brandName
                          ? 'bg-[#D4A253]/20 border-[#D4A253] text-[#F0C97E]'
                          : 'bg-[#040B14] border-white/10 hover:border-[#D4A253]/60 text-[#F4F1EA]'
                      }`}
                    >
                      <img src={sample.dataUrl} alt="" className="w-3.5 h-3.5 object-contain" />
                      {sample.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Secondary Emblem on Genoa Sail (Default: Big Basque Ikurriña!) */}
              <div className="rounded-2xl bg-[#040B14]/75 border border-[#157A4B]/35 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#4ADE80]">
                    <Flag className="w-3.5 h-3.5" />
                    {t(UI_COPY.studio3d.genoaCardTitle, lang)}
                  </div>
                  <span className="font-mono-tech text-[9px] px-2 py-0.5 rounded-full bg-[#157A4B]/20 border border-[#157A4B]/45 text-[#4ADE80]">
                    {t(UI_COPY.studio3d.genoaBadge, lang)}
                  </span>
                </div>

                <input
                  ref={genoaInputRef}
                  type="file"
                  accept="image/png,image/svg+xml,image/webp,image/jpeg"
                  onChange={(e) => handleInputChange(e, 'genoa')}
                  className="hidden"
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setGenoaDragHover(true);
                  }}
                  onDragLeave={() => setGenoaDragHover(false)}
                  onDrop={(e) => handleDrop(e, 'genoa')}
                  onClick={() => genoaInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') genoaInputRef.current?.click();
                  }}
                  className={`rounded-xl border border-dashed p-2.5 flex items-center gap-3 cursor-pointer transition-colors ${
                    genoaDragHover
                      ? 'border-[#4ADE80] bg-[#157A4B]/20'
                      : 'border-white/15 bg-[#081424]/70 hover:border-[#4ADE80]/60'
                  }`}
                >
                  {genoaLogoDataUrl ? (
                    <img
                      src={genoaLogoDataUrl}
                      alt="Genoa sail emblem"
                      className="w-9 h-9 rounded-lg object-contain bg-white/10 p-0.5 shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center shrink-0">
                      <Flag className="w-4 h-4 text-[#9CB0C9]" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold text-[#F4F1EA] truncate">
                      {genoaLogoDataUrl ? genoaLogoName : t(UI_COPY.studio3d.genoaNoLogo, lang)}
                    </div>
                    <div className="text-[10px] text-[#9CB0C9] truncate">
                      {t(UI_COPY.studio3d.genoaDropSub, lang)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {SAMPLE_SPONSOR_EMBLEMS.slice(0, 3).map((sample) => (
                    <button
                      key={`genoa-${sample.id}`}
                      type="button"
                      onClick={() => onGenoaLogoChange(sample.dataUrl, sample.label)}
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] border cursor-pointer transition-colors ${
                        genoaLogoDataUrl === sample.dataUrl
                          ? 'bg-[#157A4B]/25 border-[#4ADE80] text-[#4ADE80]'
                          : 'bg-[#081424] border-white/10 text-[#9CB0C9] hover:text-[#F4F1EA]'
                      }`}
                    >
                      <img src={sample.dataUrl} alt="" className="w-3 h-3 object-contain" />
                      {sample.label}
                    </button>
                  ))}
                  {genoaLogoDataUrl && (
                    <button
                      type="button"
                      onClick={() => onGenoaLogoChange(null, '')}
                      className="px-2 py-0.5 rounded-full text-[10px] border border-white/10 text-[#9CB0C9] hover:text-[#E85D2A] cursor-pointer"
                    >
                      {t(UI_COPY.studio3d.genoaNoLogo, lang)}
                    </button>
                  )}
                </div>
              </div>

              {(sponsorLogoDataUrl || genoaLogoDataUrl) && (
                <div className="rounded-2xl bg-[#040B14]/75 border border-white/10 p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#9CB0C9]">{t(UI_COPY.studio3d.logoScale, lang)}</span>
                    <span className="font-mono-tech text-[#F0C97E]">{logoOptions.scale.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={1.4}
                    step={0.1}
                    value={logoOptions.scale}
                    onChange={(e) =>
                      onLogoOptionsChange({ ...logoOptions, scale: parseFloat(e.target.value) })
                    }
                    className="w-full accent-[#D4A253] h-1.5 cursor-pointer"
                  />

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <div>
                      <span className="block text-[10px] font-mono-tech text-[#9CB0C9] mb-1">
                        {t(UI_COPY.studio3d.hullFinish, lang)}
                      </span>
                      <div className="flex rounded-lg bg-[#081424] p-0.5 border border-white/10">
                        {(['original', 'white'] as const).map((tone) => (
                          <button
                            key={tone}
                            type="button"
                            onClick={() => onLogoOptionsChange({ ...logoOptions, hullTone: tone })}
                            className={`flex-1 py-1 rounded-md text-[10px] font-semibold capitalize cursor-pointer ${
                              logoOptions.hullTone === tone
                                ? 'bg-[#D4A253] text-[#040B14]'
                                : 'text-[#9CB0C9]'
                            }`}
                          >
                            {tone === 'white' ? 'White' : 'Original'}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <span className="block text-[10px] font-mono-tech text-[#9CB0C9] mb-1">
                        {t(UI_COPY.studio3d.sailFinish, lang)}
                      </span>
                      <div className="flex rounded-lg bg-[#081424] p-0.5 border border-white/10">
                        {(['original', 'navy'] as const).map((tone) => (
                          <button
                            key={tone}
                            type="button"
                            onClick={() => onLogoOptionsChange({ ...logoOptions, sailTone: tone })}
                            className={`flex-1 py-1 rounded-md text-[10px] font-semibold capitalize cursor-pointer ${
                              logoOptions.sailTone === tone
                                ? 'bg-[#D4A253] text-[#040B14]'
                                : 'text-[#9CB0C9]'
                            }`}
                          >
                            {tone === 'navy' ? 'Navy' : 'Original'}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 pt-1 cursor-pointer text-[11px] text-[#9CB0C9]">
                    <input
                      type="checkbox"
                      checked={logoOptions.showNameWithLogo}
                      onChange={(e) =>
                        onLogoOptionsChange({ ...logoOptions, showNameWithLogo: e.target.checked })
                      }
                      className="accent-[#D4A253]"
                    />
                    {t(UI_COPY.studio3d.showTextToggle, lang)}
                  </label>
                </div>
              )}

              <div>
                <span className="block text-xs font-medium text-[#9CB0C9] mb-2">
                  {t(UI_COPY.studio3d.paletteLabel, lang)} ·{' '}
                  <strong className="text-[#F4F1EA]">{t(activeSwatch.name, lang)}</strong>
                </span>
                <div className="flex items-center gap-2.5">
                  {HULL_SWATCHES.map((swatch) => {
                    const selected = swatch.id === selectedSwatchId;
                    const swatchLabel = t(swatch.name, lang);
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() => setSelectedSwatchId(swatch.id)}
                        title={swatchLabel}
                        aria-label={swatchLabel}
                        className={`w-9 h-9 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center ${
                          selected
                            ? 'border-[#F0C97E] scale-110 shadow-[0_0_16px_rgba(240,201,126,0.5)]'
                            : 'border-white/20 hover:scale-105'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/30"
                          style={{ backgroundColor: swatch.cove }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Technical Naval Spec Sheet */}
            <div className="rounded-3xl bg-[#081424] border border-white/10 p-5 sm:p-6 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#D4A253]">
                  {spec.designer} · {t(spec.yearDesigned, lang)}
                </div>
                <h3 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
                  {spec.name}
                </h3>
                <p className="mt-1 text-xs font-medium text-[#F0C97E]">{t(spec.heritage, lang)}</p>
                <p className="mt-2.5 text-xs sm:text-sm text-[#9CB0C9] leading-relaxed">{t(spec.summary, lang)}</p>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                  {(
                    [
                      [{ es: 'Eslora (LOA)', eu: 'Luzera (LOA)', en: 'LOA' }, spec.loa],
                      [{ es: 'Desplazamiento', eu: 'Desplazamendua', en: 'Displacement' }, spec.displacement],
                      [{ es: 'Lastre', eu: 'Lasta', en: 'Ballast' }, spec.ballast],
                      [{ es: 'Sup. Vélica', eu: 'Bela Azalera', en: 'Sail Area' }, spec.sailArea],
                    ] as const
                  ).map(([lbl, v]) => (
                    <div key={lbl.en} className="rounded-xl bg-[#040B14]/70 border border-white/5 px-3 py-2">
                      <div className="font-mono-tech text-[10px] text-[#9CB0C9]">{t(lbl, lang)}</div>
                      <div className="mt-0.5 font-semibold text-[#F4F1EA]">{v}</div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={onSponsorClick}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-[#D4A253] to-[#C08935] text-[#040B14] font-semibold text-sm hover:from-[#F0C97E] hover:to-[#D4A253] transition-all cursor-pointer"
              >
                <Anchor className="w-4 h-4" />
                {t(UI_COPY.studio3d.claimBtn, lang)}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
