import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import * as THREE from 'three';
import {
  Anchor,
  Compass,
  ImagePlus,
  Layers,
  Minus,
  Paintbrush,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sailboat,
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
  createHullBrandingTexture,
  createOceanShaderMaterial,
  createSailBrandingTexture,
  createTwilightEnvTexture,
  type BuiltYachtMeshes,
  type LogoRenderOptions,
  type YachtModelId,
} from '../lib/yachtGeometry';

interface Yacht3DAssemblyProps {
  lang: Lang;
  brandName: string;
  onBrandNameChange: (name: string) => void;
  sponsorLogoDataUrl: string | null;
  sponsorLogoName: string;
  onSponsorLogoChange: (dataUrl: string | null, fileName: string) => void;
  logoOptions: LogoRenderOptions;
  onLogoOptionsChange: (next: LogoRenderOptions) => void;
  onSponsorClick: () => void;
}

type CameraPreset = 'hero' | 'hullLogo' | 'portSide' | 'sailCrest' | 'stern' | 'bow';
type LightingMood = 'dawn' | 'drydock' | 'storm';

const CAMERA_PRESETS: Record<
  CameraPreset,
  { label: LocalizedText; theta: number; phi: number; radius: number; targetY: number; targetX: number }
> = {
  hero: {
    label: { es: 'Héroe 3/4', eu: '3/4 Ikuspegia', en: '3/4 Hero' },
    theta: 0.68,
    phi: 1.24,
    radius: 22.0,
    targetX: 0.2,
    targetY: 4.15,
  },
  hullLogo: {
    label: { es: 'Nombre en Casco', eu: 'Izena Kroskoan', en: 'Hull Logo' },
    theta: 0.08,
    phi: 1.42,
    radius: 8.8,
    targetX: 0.65,
    targetY: 0.45,
  },
  portSide: {
    label: { es: 'Babor Exterior', eu: 'Ababor Kanpoa', en: 'Port Exterior' },
    theta: 2.96,
    phi: 1.28,
    radius: 18.5,
    targetX: 0.2,
    targetY: 3.6,
  },
  sailCrest: {
    label: { es: 'Vela Mayor', eu: 'Bela Nagusia', en: 'Sail Crest' },
    theta: 0.06,
    phi: 1.32,
    radius: 15.5,
    targetX: -0.4,
    targetY: 5.2,
  },
  stern: {
    label: { es: 'Veleta Popa', eu: 'Popa eta Veleta', en: 'Windvane Stern' },
    theta: -0.95,
    phi: 1.25,
    radius: 14.5,
    targetX: -2.2,
    targetY: 2.2,
  },
  bow: {
    label: { es: 'Proa y Botalón', eu: 'Branka eta Botaloia', en: 'Bow & Rig' },
    theta: 1.15,
    phi: 1.26,
    radius: 16.5,
    targetX: 1.6,
    targetY: 3.4,
  },
};

const ASSEMBLY_STEPS: Array<{ threshold: number; label: LocalizedText }> = [
  { threshold: 0.05, label: { es: '01 · Casco Pre-88', eu: '01 · 88 Aurreko Kroskoa', en: '01 · Pre-88 Hull' } },
  { threshold: 0.28, label: { es: '02 · Teca y Caseta', eu: '02 · Teka eta Kabina', en: '02 · Teak & Coachroof' } },
  { threshold: 0.44, label: { es: '03 · Maniobra', eu: '03 · Maniobra', en: '03 · Deck Hardware' } },
  { threshold: 0.56, label: { es: '04 · Veleta 1968', eu: '04 · 1968 Veleta', en: '04 · 1968 Windvane' } },
  { threshold: 0.72, label: { es: '05 · Palo y Jarcia', eu: '05 · Masta eta Jarcia', en: '05 · Spars & Rigging' } },
  { threshold: 0.90, label: { es: '06 · Rumbo Oceánico', eu: '06 · Ozeanorantz', en: '06 · Ocean Sea Trial' } },
];

export function Yacht3DAssembly({
  lang,
  brandName,
  onBrandNameChange,
  sponsorLogoDataUrl,
  sponsorLogoName,
  onSponsorLogoChange,
  logoOptions,
  onLogoOptionsChange,
  onSponsorClick,
}: Yacht3DAssemblyProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [selectedModel, setSelectedModel] = useState<YachtModelId>('cape-george-36');
  const [selectedSwatchId, setSelectedSwatchId] = useState<string>(HULL_SWATCHES[0].id);
  const [assembly, setAssembly] = useState(1.0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [lightingMood, setLightingMood] = useState<LightingMood>('dawn');
  const [webglError, setWebglError] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>('hero');
  const [loadedLogoImg, setLoadedLogoImg] = useState<HTMLImageElement | null>(null);
  const [dragHover, setDragHover] = useState(false);

  const assemblyTargetRef = useRef(1.0);
  const assemblyCurrentRef = useRef(0.16);
  const explodedRef = useRef(false);
  const explodedFactorRef = useRef(0);
  const hasAutoPlayedOnViewRef = useRef(false);

  const orbitTargetRef = useRef({ ...CAMERA_PRESETS.hero });
  const orbitCurrentRef = useRef({ ...CAMERA_PRESETS.hero });

  const builtRef = useRef<BuiltYachtMeshes | null>(null);
  const sceneLightingRef = useRef<{
    hemi: THREE.HemisphereLight;
    sun: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
    fill: THREE.PointLight;
  } | null>(null);

  const activeSwatch = HULL_SWATCHES.find((s) => s.id === selectedSwatchId) || HULL_SWATCHES[0];
  const spec = YACHT_SPECS[selectedModel];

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
      { threshold: 0.25 }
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
    const built = builtRef.current;
    if (!built) return;

    const nextHullTex = createHullBrandingTexture(
      brandName,
      activeSwatch.hex,
      activeSwatch.cove,
      loadedLogoImg,
      logoOptions
    );
    const oldHullMap = built.hullExteriorMat.map;
    built.hullExteriorMat.map = nextHullTex;
    built.hullExteriorMat.needsUpdate = true;
    oldHullMap?.dispose();

    const nextSailTex = createSailBrandingTexture(
      brandName,
      activeSwatch.cove,
      loadedLogoImg,
      logoOptions
    );
    const oldSailMap = built.mainSailMat.map;
    built.mainSailMat.map = nextSailTex;
    built.mainSailMat.needsUpdate = true;
    oldSailMap?.dispose();
  }, [brandName, activeSwatch, loadedLogoImg, logoOptions]);

  useEffect(() => {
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
    scene.fog = new THREE.FogExp2('#040B14', 0.015);
    const envTex = createTwilightEnvTexture(renderer);
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      180
    );

    const hemi = new THREE.HemisphereLight('#96C2F0', '#091626', 1.15);
    const sun = new THREE.DirectionalLight('#FFE3B3', 2.4);
    sun.position.set(14, 18, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);

    const rim = new THREE.DirectionalLight('#4D8EF7', 1.45);
    rim.position.set(-14, 8, -12);

    const fill = new THREE.PointLight('#D4A253', 1.1, 24);
    fill.position.set(2, 4.5, 5);
    scene.add(hemi, sun, rim, fill);
    sceneLightingRef.current = { hemi, sun, rim, fill };

    const blueprintGrid = new THREE.GridHelper(34, 34, '#D4A253', '#132B49');
    blueprintGrid.position.y = -1.75;
    const gridMats = Array.isArray(blueprintGrid.material)
      ? blueprintGrid.material
      : [blueprintGrid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.35;
    });
    scene.add(blueprintGrid);

    const oceanGeom = new THREE.PlaneGeometry(92, 92, 72, 72);
    oceanGeom.rotateX(-Math.PI / 2);
    const oceanShaderMat = createOceanShaderMaterial();
    const oceanMesh = new THREE.Mesh(oceanGeom, oceanShaderMat);
    oceanMesh.position.y = -3.4;
    scene.add(oceanMesh);

    const yachtGroup = new THREE.Group();
    scene.add(yachtGroup);

    const built = buildComplexYacht(
      selectedModel,
      brandName,
      activeSwatch.hex,
      activeSwatch.cove,
      loadedLogoImg,
      logoOptions
    );
    builtRef.current = built;

    yachtGroup.add(
      built.hullGroup,
      built.interiorLinerGroup,
      built.deckGroup,
      built.hardwareGroup,
      built.steeringGroup,
      built.rigGroup,
      built.sailsGroup
    );

    let isDragging = false;
    let prevX = 0;
    let prevY = 0;
    const domEl = renderer.domElement;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      domEl.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - prevX;
      const dy = e.clientY - prevY;
      prevX = e.clientX;
      prevY = e.clientY;
      orbitTargetRef.current.theta -= dx * 0.008;
      orbitTargetRef.current.phi = THREE.MathUtils.clamp(
        orbitTargetRef.current.phi - dy * 0.006,
        0.35,
        1.52
      );
    };
    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      if (domEl.hasPointerCapture(e.pointerId)) {
        domEl.releasePointerCapture(e.pointerId);
      }
    };

    domEl.addEventListener('pointerdown', onPointerDown);
    domEl.addEventListener('pointermove', onPointerMove);
    domEl.addEventListener('pointerup', onPointerUp);
    domEl.addEventListener('pointercancel', onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    const phaseEase = (val: number, start: number, end: number) => {
      const tNorm = THREE.MathUtils.clamp((val - start) / (end - start), 0, 1);
      return 1 - Math.pow(1 - tNorm, 3);
    };

    let rafId = 0;
    const clock = new THREE.Clock();
    let prevElapsed = 0;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const dt = Math.min(0.25, Math.max(0.008, elapsed - prevElapsed));
      prevElapsed = elapsed;
      const damp = 1 - Math.exp(-dt * 8.5);

      assemblyCurrentRef.current += (assemblyTargetRef.current - assemblyCurrentRef.current) * damp;
      const p = assemblyCurrentRef.current;

      explodedFactorRef.current += ((explodedRef.current ? 1 : 0) - explodedFactorRef.current) * damp;
      const exp = explodedFactorRef.current;

      const hullP = phaseEase(p, 0.0, 0.22);
      built.hullGroup.visible = hullP > 0.01;
      built.hullGroup.position.y = (1 - hullP) * -1.2 - exp * 1.9;
      built.hullGroup.scale.setScalar(0.84 + 0.16 * hullP);

      built.interiorLinerGroup.visible = hullP > 0.05;
      built.interiorLinerGroup.position.y = (1 - hullP) * 0.8 - exp * 0.3;

      const deckP = phaseEase(p, 0.20, 0.42);
      built.deckGroup.visible = deckP > 0.01;
      built.deckGroup.position.y = (1 - deckP) * 3.2 + exp * 1.75;

      const hwP = phaseEase(p, 0.38, 0.56);
      built.hardwareGroup.visible = hwP > 0.01;
      built.hardwareGroup.position.y = (1 - hwP) * 4.0 + exp * 3.45;

      const steerP = phaseEase(p, 0.50, 0.68);
      built.steeringGroup.visible = steerP > 0.01;
      built.steeringGroup.position.x = (1 - steerP) * -2.6 - exp * 2.6;
      built.vanePaddle.rotation.x = Math.sin(elapsed * 1.7) * 0.16;

      const rigP = phaseEase(p, 0.64, 0.82);
      built.rigGroup.visible = rigP > 0.01;
      built.rigGroup.position.y = (1 - rigP) * 6.0 + exp * 5.0;

      const sailsP = phaseEase(p, 0.78, 0.92);
      built.sailsGroup.visible = sailsP > 0.01;
      built.sailsGroup.position.y = exp * 5.4;
      built.sailsGroup.position.z = exp * 2.1;
      built.sailsGroup.scale.set(1, Math.max(0.02, sailsP), Math.max(0.05, sailsP));

      const seaP = phaseEase(p, 0.88, 1.0) * (1 - exp);
      gridMats.forEach((m) => {
        m.opacity = 0.35 * (1 - seaP);
      });
      blueprintGrid.visible = seaP < 0.96;

      oceanShaderMat.uniforms.uTime.value = elapsed;
      oceanShaderMat.uniforms.uOpacity.value = seaP * 0.96;
      oceanMesh.position.y = THREE.MathUtils.lerp(-3.4, -0.18, seaP);
      oceanMesh.visible = seaP > 0.01;

      if (seaP > 0.08) {
        for (const item of built.sailAnimateables) {
          const posAttr = item.mesh.geometry.attributes.position as THREE.BufferAttribute;
          const arr = posAttr.array as Float32Array;
          const base = item.basePositions;
          for (let k = 0; k < arr.length; k += 3) {
            const x = base[k];
            const y = base[k + 1];
            arr[k + 2] =
              base[k + 2] +
              Math.sin(elapsed * 2.1 + x * 0.65 + y * 0.35) * 0.045 * seaP * item.bellyFactor;
          }
          posAttr.needsUpdate = true;
        }
      }

      yachtGroup.rotation.x = THREE.MathUtils.lerp(0, 0.075 + Math.sin(elapsed * 0.85) * 0.02, seaP);
      yachtGroup.rotation.z = THREE.MathUtils.lerp(0, Math.sin(elapsed * 0.68) * 0.018, seaP);
      yachtGroup.position.y = THREE.MathUtils.lerp(0, 0.14 + Math.sin(elapsed * 1.15) * 0.07, seaP);

      orbitCurrentRef.current.theta += (orbitTargetRef.current.theta - orbitCurrentRef.current.theta) * damp;
      orbitCurrentRef.current.phi += (orbitTargetRef.current.phi - orbitCurrentRef.current.phi) * damp;
      orbitCurrentRef.current.radius += (orbitTargetRef.current.radius - orbitCurrentRef.current.radius) * damp;
      orbitCurrentRef.current.targetX += (orbitTargetRef.current.targetX - orbitCurrentRef.current.targetX) * damp;
      orbitCurrentRef.current.targetY += (orbitTargetRef.current.targetY - orbitCurrentRef.current.targetY) * damp;

      const { theta, phi, radius, targetX, targetY } = orbitCurrentRef.current;
      const lookCenter = new THREE.Vector3(targetX, targetY, 0);
      camera.position.set(
        lookCenter.x + radius * Math.sin(phi) * Math.sin(theta),
        lookCenter.y + radius * Math.cos(phi),
        lookCenter.z + radius * Math.sin(phi) * Math.cos(theta)
      );
      camera.lookAt(lookCenter);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      domEl.removeEventListener('pointerdown', onPointerDown);
      domEl.removeEventListener('pointermove', onPointerMove);
      domEl.removeEventListener('pointerup', onPointerUp);
      domEl.removeEventListener('pointercancel', onPointerUp);

      built.disposables.geometries.forEach((g) => g.dispose());
      built.disposables.materials.forEach((m) => m.dispose());
      built.disposables.textures.forEach((t) => t.dispose());
      oceanGeom.dispose();
      oceanShaderMat.dispose();
      envTex.dispose();
      builtRef.current = null;
      sceneLightingRef.current = null;
      renderer.dispose();
    };
  }, [selectedModel]);

  const applyPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    orbitTargetRef.current = { ...CAMERA_PRESETS[preset] };
  };

  const adjustZoom = (delta: number) => {
    orbitTargetRef.current.radius = THREE.MathUtils.clamp(orbitTargetRef.current.radius + delta, 5.5, 28);
  };

  const handleFileSelected = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onSponsorLogoChange(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFileSelected(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragHover(false);
    handleFileSelected(e.dataTransfer.files?.[0]);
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

          {/* Model Switcher */}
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
          {/* 3D Canvas Container + Docked Controls Studio */}
          <div className="lg:col-span-8 rounded-3xl overflow-hidden bg-gradient-to-b from-[#081424] via-[#061120] to-[#040B14] border border-[#D4A253]/25 flex flex-col shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
            <div className="relative h-[360px] sm:h-[480px] lg:h-[530px] w-full">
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
                  className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-pan-y"
                  aria-label="Interactive 3D yacht assembly viewer"
                />
              )}

              {/* Compact Top HUD inside 3D Viewport */}
              <div className="relative z-10 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#040B14]/82 border border-white/10 backdrop-blur-md">
                    <Compass className="w-3.5 h-3.5 text-[#D4A253]" />
                    <span className="font-mono-tech text-[10px] sm:text-[11px] text-[#F4F1EA]">
                      {spec.name} · {t(UI_COPY.studio3d.dragOrbit, lang)}
                    </span>
                  </div>
                  <div className="hidden sm:inline-flex items-center gap-1 p-1 rounded-full bg-[#040B14]/82 border border-white/10 backdrop-blur-md">
                    <Sun className="w-3 h-3 text-[#D4A253] ml-1.5 mr-0.5" />
                    {(['dawn', 'drydock', 'storm'] as LightingMood[]).map((m) => (
                      <button
                        key={m}
                        type="button"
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

                {/* Camera Presets & Zoom Buttons */}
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
                  <button
                    type="button"
                    onClick={() => adjustZoom(-2.0)}
                    className="p-1.5 rounded-full bg-[#040B14]/75 border border-white/10 text-[#F4F1EA] hover:border-[#D4A253] cursor-pointer shrink-0"
                    aria-label="Zoom in 3D yacht"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustZoom(2.0)}
                    className="p-1.5 rounded-full bg-[#040B14]/75 border border-white/10 text-[#F4F1EA] hover:border-[#D4A253] cursor-pointer shrink-0"
                    aria-label="Zoom out 3D yacht"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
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
                      setExploded((prev) => !prev);
                      if (assembly < 0.85) {
                        assemblyCurrentRef.current = 0.86;
                        setAssembly(0.86);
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
                        const val = Math.min(1, st.threshold + 0.06);
                        assemblyCurrentRef.current = val;
                        setAssembly(val);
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

              {/* Maritime Heritage Naming Explanation Card ("Minnehaha Euskadi") */}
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
            </div>
          </div>

          {/* Right Column: Sponsor Logo Upload Studio + Spec Card */}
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
                  onChange={handleInputChange}
                  className="hidden"
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragHover(true);
                  }}
                  onDragLeave={() => setDragHover(false)}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
                  }}
                  className={`rounded-2xl border border-dashed p-3.5 flex items-center gap-3.5 cursor-pointer transition-colors ${
                    dragHover
                      ? 'border-[#F0C97E] bg-[#D4A253]/15'
                      : 'border-[#D4A253]/40 bg-[#040B14]/80 hover:border-[#F0C97E]'
                  }`}
                >
                  {sponsorLogoDataUrl ? (
                    <div className="w-12 h-12 rounded-xl bg-[#0E1E33] border border-white/10 p-1.5 flex items-center justify-center shrink-0">
                      <img
                        src={sponsorLogoDataUrl}
                        alt="Uploaded sponsor logo preview"
                        className="max-w-full max-h-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-[#D4A253]/12 border border-[#D4A253]/30 flex items-center justify-center shrink-0">
                      <ImagePlus className="w-5 h-5 text-[#D4A253]" />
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

                {/* Basque Concept & Partner Emblems */}
                <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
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

              {sponsorLogoDataUrl && (
                <div className="rounded-2xl bg-[#040B14]/75 border border-white/10 p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#9CB0C9]">{t(UI_COPY.studio3d.logoScale, lang)}</span>
                    <span className="font-mono-tech text-[#F0C97E]">{logoOptions.scale.toFixed(1)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={1.5}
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
