import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Anchor,
  Compass,
  Layers,
  Minus,
  Paintbrush,
  Play,
  Pause,
  Plus,
  RotateCcw,
  Sailboat,
  Wind,
} from 'lucide-react';
import { HULL_SWATCHES, YACHT_SPECS } from '../data/campaignData';
import {
  buildDeckGeometry,
  buildLoftedHullGeometry,
  buildSailGeometry,
  createHullBrandingTexture,
  createSailBrandingTexture,
  createTeakDeckTexture,
  type YachtModelId,
} from '../lib/yachtGeometry';

interface Yacht3DAssemblyProps {
  brandName: string;
  onBrandNameChange: (name: string) => void;
  onSponsorClick: () => void;
}

type CameraPreset = 'hero' | 'bow' | 'stern' | 'mainsail';

const CAMERA_PRESETS: Record<CameraPreset, { label: string; theta: number; phi: number; radius: number }> = {
  hero: { label: '3/4 Hero', theta: 0.72, phi: 1.25, radius: 22.0 },
  bow: { label: 'Bow & Rig', theta: 0.34, phi: 1.28, radius: 19.5 },
  stern: { label: 'Windvane Stern', theta: 2.48, phi: 1.24, radius: 17.5 },
  mainsail: { label: 'Sail Crest', theta: 1.52, phi: 1.28, radius: 18.5 },
};

const ASSEMBLY_STEPS = [
  { threshold: 0.05, label: '01 · Keel & Bare Hull' },
  { threshold: 0.28, label: '02 · Teak Deck & Cabin' },
  { threshold: 0.48, label: '03 · Windvane & Rudder' },
  { threshold: 0.65, label: '04 · Mast, Spars & Rigging' },
  { threshold: 0.82, label: '05 · Branded Ocean Sails' },
  { threshold: 0.94, label: '06 · Ocean Sea Trial' },
];

export function Yacht3DAssembly({
  brandName,
  onBrandNameChange,
  onSponsorClick,
}: Yacht3DAssemblyProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedModel, setSelectedModel] = useState<YachtModelId>('cape-george-36');
  const [selectedSwatchId, setSelectedSwatchId] = useState<string>(HULL_SWATCHES[0].id);
  const [assembly, setAssembly] = useState(1.0); // Start assembled or animate smoothly when visible
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);
  const [webglError, setWebglError] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>('hero');

  // Shared refs read cleanly inside the Three.js rAF loop
  const assemblyTargetRef = useRef(1.0);
  const assemblyCurrentRef = useRef(0.18);
  const hasAutoPlayedOnViewRef = useRef(false);
  const orbitTargetRef = useRef({ ...CAMERA_PRESETS.hero });
  const orbitCurrentRef = useRef({ ...CAMERA_PRESETS.hero });

  // Refs to hot-swap textures and yacht model without tearing down the WebGLRenderer
  const hullMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const mainSailMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const hullTexRef = useRef<THREE.CanvasTexture | null>(null);
  const sailTexRef = useRef<THREE.CanvasTexture | null>(null);

  const activeSwatch = HULL_SWATCHES.find((s) => s.id === selectedSwatchId) || HULL_SWATCHES[0];
  const spec = YACHT_SPECS[selectedModel];

  // Auto-trigger smooth assembly animation when user scrolls into view the first time
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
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
      { threshold: 0.28 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Auto-advance assembly slider smoothly while isAutoPlaying is true
  useEffect(() => {
    if (!isAutoPlaying) return;
    let startVal = assemblyCurrentRef.current;
    if (startVal >= 0.98) {
      startVal = 0.05;
      assemblyCurrentRef.current = 0.05;
    }
    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      const next = Math.min(1, assemblyTargetRef.current === 1 ? startVal + dt * 0.22 : assemblyTargetRef.current);
      startVal = next;
      assemblyTargetRef.current = next;
      setAssembly(next);
      if (next >= 1) {
        setIsAutoPlaying(false);
        return;
      }
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(raf);
  }, [isAutoPlaying]);

  // Sync slider manual changes into target ref
  useEffect(() => {
    assemblyTargetRef.current = assembly;
  }, [assembly]);

  // Hot-update Hull & Sail CanvasTextures whenever brandName or swatch changes
  useEffect(() => {
    if (hullMatRef.current) {
      const nextHullTex = createHullBrandingTexture(brandName, activeSwatch.hex, activeSwatch.cove);
      hullTexRef.current?.dispose();
      hullTexRef.current = nextHullTex;
      hullMatRef.current.map = nextHullTex;
      hullMatRef.current.needsUpdate = true;
    }
    if (mainSailMatRef.current) {
      const nextSailTex = createSailBrandingTexture(brandName, activeSwatch.cove);
      sailTexRef.current?.dispose();
      sailTexRef.current = nextSailTex;
      mainSailMatRef.current.map = nextSailTex;
      mainSailMatRef.current.needsUpdate = true;
    }
  }, [brandName, activeSwatch]);

  // Initialize Three.js Scene (rebuilds cleanly when yacht model switches between CG36 & Endurance 35)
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
    scene.fog = new THREE.FogExp2('#040B14', 0.018);

    const camera = new THREE.PerspectiveCamera(
      40,
      Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
      0.1,
      180
    );

    // Lighting Studio Rig
    const hemiLight = new THREE.HemisphereLight('#88B5E8', '#091525', 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFE4B8', 2.4);
    sunLight.position.set(14, 18, 12);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.set(1024, 1024);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#4F8DF7', 1.45);
    rimLight.position.set(-14, 8, -12);
    scene.add(rimLight);

    const warmDeckFill = new THREE.PointLight('#D4A253', 1.6, 22);
    warmDeckFill.position.set(2, 4.5, 4);
    scene.add(warmDeckFill);

    // Drydock Blueprint Grid Floor (visible during earlier build stages)
    const blueprintGrid = new THREE.GridHelper(32, 32, '#D4A253', '#132B49');
    blueprintGrid.position.y = -1.75;
    const gridMats = Array.isArray(blueprintGrid.material) ? blueprintGrid.material : [blueprintGrid.material];
    gridMats.forEach((m) => {
      m.transparent = true;
      m.opacity = 0.38;
    });
    scene.add(blueprintGrid);

    // Animated Ocean Plane (rises smoothly during Stage 06 Ocean Sea Trial)
    const oceanGeom = new THREE.PlaneGeometry(90, 90, 64, 64);
    oceanGeom.rotateX(-Math.PI / 2);
    const oceanBasePos = oceanGeom.attributes.position.array.slice() as Float32Array;
    const oceanMat = new THREE.MeshStandardMaterial({
      color: '#07223B',
      roughness: 0.28,
      metalness: 0.45,
      transparent: true,
      opacity: 0,
      flatShading: false,
    });
    const oceanMesh = new THREE.Mesh(oceanGeom, oceanMat);
    oceanMesh.position.y = -3.4;
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    // Yacht Master Pivot (heels gently when sailing)
    const yachtGroup = new THREE.Group();
    scene.add(yachtGroup);

    const disposableGeoms: THREE.BufferGeometry[] = [oceanGeom];
    const disposableMats: THREE.Material[] = [oceanMat];
    const disposableTexs: THREE.Texture[] = [];

    // 1. Hull & Keel Group
    const hullGroup = new THREE.Group();
    yachtGroup.add(hullGroup);

    const hullGeom = buildLoftedHullGeometry(selectedModel);
    disposableGeoms.push(hullGeom);
    const hullTex = createHullBrandingTexture(brandName, activeSwatch.hex, activeSwatch.cove);
    hullTexRef.current = hullTex;
    const hullMat = new THREE.MeshStandardMaterial({
      map: hullTex,
      roughness: 0.34,
      metalness: 0.14,
      side: THREE.DoubleSide,
    });
    hullMatRef.current = hullMat;
    disposableMats.push(hullMat);

    const hullMesh = new THREE.Mesh(hullGeom, hullMat);
    hullMesh.castShadow = true;
    hullMesh.receiveShadow = true;
    hullGroup.add(hullMesh);

    // 2. Deck & Cabin Group
    const deckGroup = new THREE.Group();
    yachtGroup.add(deckGroup);

    const deckGeom = buildDeckGeometry(selectedModel);
    disposableGeoms.push(deckGeom);
    const teakTex = createTeakDeckTexture();
    disposableTexs.push(teakTex);
    const deckMat = new THREE.MeshStandardMaterial({
      map: teakTex,
      roughness: 0.68,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    disposableMats.push(deckMat);
    const deckMesh = new THREE.Mesh(deckGeom, deckMat);
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    deckGroup.add(deckMesh);

    // Cabin Coachroof
    const cabinMat = new THREE.MeshStandardMaterial({ color: '#EFE8D8', roughness: 0.36, metalness: 0.05 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#D4A253', roughness: 0.25, metalness: 0.85 });
    const stainlessMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.22, metalness: 0.9 });
    const woodMat = new THREE.MeshStandardMaterial({ color: '#7D4A24', roughness: 0.45, metalness: 0.05 });
    disposableMats.push(cabinMat, brassMat, stainlessMat, woodMat);

    const cabinGeom = new THREE.BoxGeometry(3.5, 0.56, 1.85);
    disposableGeoms.push(cabinGeom);
    const cabinMesh = new THREE.Mesh(cabinGeom, cabinMat);
    cabinMesh.position.set(-0.25, 0.96, 0);
    cabinMesh.castShadow = true;
    deckGroup.add(cabinMesh);

    // Cabin Teak Trim Roof & Bronze Portholes
    const roofGeom = new THREE.BoxGeometry(3.2, 0.08, 1.72);
    disposableGeoms.push(roofGeom);
    const roofMesh = new THREE.Mesh(roofGeom, woodMat);
    roofMesh.position.set(-0.25, 1.27, 0);
    deckGroup.add(roofMesh);

    const portGeom = new THREE.CylinderGeometry(0.11, 0.11, 1.92, 18);
    portGeom.rotateX(Math.PI / 2);
    disposableGeoms.push(portGeom);
    [-1.2, -0.35, 0.55].forEach((px) => {
      const port = new THREE.Mesh(portGeom, brassMat);
      port.position.set(px, 0.99, 0);
      deckGroup.add(port);
    });

    // Cockpit Coaming
    const cockpitGeom = new THREE.BoxGeometry(1.75, 0.34, 1.48);
    disposableGeoms.push(cockpitGeom);
    const cockpitMesh = new THREE.Mesh(cockpitGeom, woodMat);
    cockpitMesh.position.set(-2.95, 0.88, 0);
    deckGroup.add(cockpitMesh);

    // Bow Pulpit Rails
    const railGeom = new THREE.CylinderGeometry(0.024, 0.024, 1.1, 8);
    disposableGeoms.push(railGeom);
    [-0.25, 0.25].forEach((rz) => {
      const stanchion = new THREE.Mesh(railGeom, stainlessMat);
      stanchion.position.set(4.5, 1.5, rz);
      deckGroup.add(stanchion);
    });

    // 3. Rudder & Windvane Self-Steering Group
    const steeringGroup = new THREE.Group();
    yachtGroup.add(steeringGroup);

    const rudderGeom = new THREE.BoxGeometry(0.68, 1.45, 0.1);
    disposableGeoms.push(rudderGeom);
    const rudderMesh = new THREE.Mesh(rudderGeom, hullMat);
    rudderMesh.position.set(-3.35, -0.82, 0);
    steeringGroup.add(rudderMesh);

    // Wooden Tiller
    const tillerGeom = new THREE.CylinderGeometry(0.032, 0.045, 1.35, 10);
    tillerGeom.rotateZ(Math.PI / 2);
    disposableGeoms.push(tillerGeom);
    const tiller = new THREE.Mesh(tillerGeom, woodMat);
    tiller.position.set(-3.9, 1.14, 0);
    steeringGroup.add(tiller);

    // Hydrovane Stern Self-Steering Mast & Air Vane
    const vaneFrameGeom = new THREE.CylinderGeometry(0.032, 0.038, 1.75, 10);
    disposableGeoms.push(vaneFrameGeom);
    const vanePost = new THREE.Mesh(vaneFrameGeom, stainlessMat);
    vanePost.position.set(-5.32, 1.12, 0);
    steeringGroup.add(vanePost);

    const vanePaddleGeom = new THREE.BoxGeometry(0.03, 0.72, 0.26);
    disposableGeoms.push(vanePaddleGeom);
    const vanePaddleMat = new THREE.MeshStandardMaterial({ color: '#E85D2A', roughness: 0.4 });
    disposableMats.push(vanePaddleMat);
    const vanePaddle = new THREE.Mesh(vanePaddleGeom, vanePaddleMat);
    vanePaddle.position.set(-5.42, 1.85, 0);
    vanePaddle.rotation.x = 0.12;
    steeringGroup.add(vanePaddle);

    // 4. Spars & Standing Rigging Group (Cutter or Ketch based on selectedModel)
    const rigGroup = new THREE.Group();
    yachtGroup.add(rigGroup);

    const sparMat = new THREE.MeshStandardMaterial({ color: '#D8DEE9', roughness: 0.34, metalness: 0.65 });
    const shroudMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.3, metalness: 0.85 });
    disposableMats.push(sparMat, shroudMat);

    // Bowsprit
    const spritGeom = new THREE.CylinderGeometry(0.065, 0.095, 2.35, 12);
    spritGeom.rotateZ(Math.PI / 2 - 0.08);
    disposableGeoms.push(spritGeom);
    const bowsprit = new THREE.Mesh(spritGeom, woodMat);
    bowsprit.position.set(5.4, 1.24, 0);
    rigGroup.add(bowsprit);

    // Main Mast
    const mainMastHeight = selectedModel === 'cape-george-36' ? 11.8 : 11.1;
    const mainMastX = selectedModel === 'cape-george-36' ? 0.55 : 0.75;
    const mainMastGeom = new THREE.CylinderGeometry(0.075, 0.115, mainMastHeight, 14);
    disposableGeoms.push(mainMastGeom);
    const mainMast = new THREE.Mesh(mainMastGeom, sparMat);
    mainMast.position.set(mainMastX, 1.0 + mainMastHeight * 0.5, 0);
    mainMast.castShadow = true;
    rigGroup.add(mainMast);

    // Double Spreaders
    [mainMastHeight * 0.42, mainMastHeight * 0.74].forEach((sy, idx) => {
      const spWidth = idx === 0 ? 1.85 : 1.3;
      const spGeom = new THREE.CylinderGeometry(0.025, 0.032, spWidth, 8);
      spGeom.rotateX(Math.PI / 2);
      disposableGeoms.push(spGeom);
      const sp = new THREE.Mesh(spGeom, sparMat);
      sp.position.set(mainMastX, 1.0 + sy, 0);
      rigGroup.add(sp);
    });

    // Main Boom
    const mainBoomLen = selectedModel === 'cape-george-36' ? 4.35 : 3.85;
    const mainBoomGeom = new THREE.CylinderGeometry(0.052, 0.065, mainBoomLen, 10);
    mainBoomGeom.rotateZ(Math.PI / 2);
    disposableGeoms.push(mainBoomGeom);
    const mainBoom = new THREE.Mesh(mainBoomGeom, sparMat);
    mainBoom.position.set(mainMastX - mainBoomLen * 0.5, 2.15, 0);
    rigGroup.add(mainBoom);

    // Standing Rigging Wire Helper
    const addWire = (p1: THREE.Vector3, p2: THREE.Vector3) => {
      const dist = p1.distanceTo(p2);
      const wireGeom = new THREE.CylinderGeometry(0.012, 0.012, dist, 6);
      disposableGeoms.push(wireGeom);
      const wire = new THREE.Mesh(wireGeom, shroudMat);
      wire.position.copy(p1).add(p2).multiplyScalar(0.5);
      wire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p2.clone().sub(p1).normalize());
      rigGroup.add(wire);
    };

    const mastTop = new THREE.Vector3(mainMastX, 1.0 + mainMastHeight, 0);
    const mastMid = new THREE.Vector3(mainMastX, 1.0 + mainMastHeight * 0.74, 0);
    addWire(mastTop, new THREE.Vector3(6.45, 1.34, 0)); // Outer Forestay to Bowsprit tip
    addWire(mastMid, new THREE.Vector3(4.2, 1.18, 0)); // Inner Cutter Staysail Stay
    addWire(mastTop, new THREE.Vector3(-4.85, 0.92, 0)); // Backstay
    addWire(mastTop, new THREE.Vector3(mainMastX - 0.35, 1.0, 1.55)); // Starboard Shroud
    addWire(mastTop, new THREE.Vector3(mainMastX - 0.35, 1.0, -1.55)); // Port Shroud

    // Endurance 35 Mizzen Mast & Boom (Distinctive Ketch Rig!)
    if (selectedModel === 'endurance-35') {
      const mizHeight = 7.4;
      const mizX = -3.75;
      const mizGeom = new THREE.CylinderGeometry(0.052, 0.075, mizHeight, 12);
      disposableGeoms.push(mizGeom);
      const mizMast = new THREE.Mesh(mizGeom, sparMat);
      mizMast.position.set(mizX, 0.85 + mizHeight * 0.5, 0);
      rigGroup.add(mizMast);

      const mizBoomGeom = new THREE.CylinderGeometry(0.036, 0.044, 2.2, 8);
      mizBoomGeom.rotateZ(Math.PI / 2);
      disposableGeoms.push(mizBoomGeom);
      const mizBoom = new THREE.Mesh(mizBoomGeom, sparMat);
      mizBoom.position.set(mizX - 1.1, 1.95, 0);
      rigGroup.add(mizBoom);

      const mizTop = new THREE.Vector3(mizX, 0.85 + mizHeight, 0);
      addWire(mizTop, new THREE.Vector3(mizX - 0.15, 0.85, 0.95));
      addWire(mizTop, new THREE.Vector3(mizX - 0.15, 0.85, -0.95));
      addWire(mastTop, mizTop); // Triatic stay
    }

    // 5. Branded Dacron Sails Group
    const sailsGroup = new THREE.Group();
    yachtGroup.add(sailsGroup);

    const sailTex = createSailBrandingTexture(brandName, activeSwatch.cove);
    sailTexRef.current = sailTex;
    const mainSailMat = new THREE.MeshStandardMaterial({
      map: sailTex,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    mainSailMatRef.current = mainSailMat;

    const jibMat = new THREE.MeshStandardMaterial({
      color: '#ECE4D2',
      roughness: 0.75,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    disposableMats.push(mainSailMat, jibMat);

    // Mainsail
    const mainSailGeom = buildSailGeometry(
      new THREE.Vector3(mainMastX - 0.08, 2.22, 0),
      new THREE.Vector3(mainMastX - 0.08, 0.85 + mainMastHeight, 0),
      new THREE.Vector3(mainMastX - mainBoomLen, 2.18, 0.42),
      0.55
    );
    disposableGeoms.push(mainSailGeom);
    const mainSailMesh = new THREE.Mesh(mainSailGeom, mainSailMat);
    mainSailMesh.castShadow = true;
    sailsGroup.add(mainSailMesh);

    // Outer Yankee Jib
    const yankeeGeom = buildSailGeometry(
      new THREE.Vector3(6.35, 1.4, 0),
      new THREE.Vector3(mainMastX + 0.08, 0.7 + mainMastHeight, 0),
      new THREE.Vector3(1.1, 1.7, 0.65),
      0.48
    );
    disposableGeoms.push(yankeeGeom);
    const yankeeMesh = new THREE.Mesh(yankeeGeom, jibMat);
    yankeeMesh.castShadow = true;
    sailsGroup.add(yankeeMesh);

    // Inner Staysail
    const staysailGeom = buildSailGeometry(
      new THREE.Vector3(4.1, 1.25, 0),
      new THREE.Vector3(mainMastX + 0.08, 0.9 + mainMastHeight * 0.73, 0),
      new THREE.Vector3(0.85, 1.65, 0.45),
      0.34
    );
    disposableGeoms.push(staysailGeom);
    const staysailMesh = new THREE.Mesh(staysailGeom, jibMat);
    sailsGroup.add(staysailMesh);

    // Endurance 35 Mizzen Sail
    if (selectedModel === 'endurance-35') {
      const mizSailGeom = buildSailGeometry(
        new THREE.Vector3(-3.82, 2.02, 0),
        new THREE.Vector3(-3.82, 0.75 + 7.4, 0),
        new THREE.Vector3(-5.85, 1.98, 0.25),
        0.28
      );
      disposableGeoms.push(mizSailGeom);
      const mizSail = new THREE.Mesh(mizSailGeom, jibMat);
      sailsGroup.add(mizSail);
    }

    // Drag-to-orbit pointer controller (NEVER captures wheel so scrolling always works smoothly!)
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
      orbitTargetRef.current.phi = THREE.MathUtils.clamp(orbitTargetRef.current.phi - dy * 0.006, 0.55, 1.48);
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

    // Phase helper for smooth ease-out sub-assembly drop-in
    const phaseProgress = (val: number, start: number, end: number) => {
      const t = THREE.MathUtils.clamp((val - start) / (end - start), 0, 1);
      return 1 - Math.pow(1 - t, 3); // cubic ease-out
    };

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Smoothly ease assembly progress
      assemblyCurrentRef.current += (assemblyTargetRef.current - assemblyCurrentRef.current) * 0.1;
      const p = assemblyCurrentRef.current;

      // Sub-assembly choreographed drop/scale transitions
      const hullP = phaseProgress(p, 0.0, 0.24);
      hullGroup.visible = hullP > 0.01;
      hullGroup.position.y = (1 - hullP) * -1.4;
      hullGroup.scale.setScalar(0.82 + 0.18 * hullP);

      const deckP = phaseProgress(p, 0.22, 0.45);
      deckGroup.visible = deckP > 0.01;
      deckGroup.position.y = (1 - deckP) * 3.4;

      const steerP = phaseProgress(p, 0.42, 0.62);
      steeringGroup.visible = steerP > 0.01;
      steeringGroup.position.x = (1 - steerP) * -2.8;

      const rigP = phaseProgress(p, 0.58, 0.78);
      rigGroup.visible = rigP > 0.01;
      rigGroup.position.y = (1 - rigP) * 6.5;

      const sailsP = phaseProgress(p, 0.74, 0.90);
      sailsGroup.visible = sailsP > 0.01;
      sailsGroup.scale.set(1, Math.max(0.02, sailsP), Math.max(0.05, sailsP));

      // Sea Launch & Ocean Swell Phase (0.86 -> 1.0)
      const seaP = phaseProgress(p, 0.86, 1.0);
      gridMats.forEach((m) => {
        m.opacity = 0.38 * (1 - seaP);
      });
      blueprintGrid.visible = seaP < 0.98;

      oceanMat.opacity = seaP * 0.92;
      oceanMesh.position.y = THREE.MathUtils.lerp(-3.4, -0.18, seaP);

      // Animate ocean vertices when visible
      if (seaP > 0.02) {
        const posAttr = oceanGeom.attributes.position as THREE.BufferAttribute;
        const arr = posAttr.array as Float32Array;
        for (let i = 0; i < arr.length; i += 3) {
          const bx = oceanBasePos[i];
          const bz = oceanBasePos[i + 2];
          arr[i + 1] =
            (Math.sin(bx * 0.38 + elapsed * 1.6) * 0.22 +
              Math.cos(bz * 0.44 + elapsed * 1.15) * 0.16) *
            seaP;
        }
        posAttr.needsUpdate = true;
      }

      // Gentle ocean pitch, roll & heel when sails are filled
      yachtGroup.rotation.x = THREE.MathUtils.lerp(0, 0.18 + Math.sin(elapsed * 0.9) * 0.035, seaP);
      yachtGroup.rotation.z = THREE.MathUtils.lerp(0, Math.sin(elapsed * 0.72) * 0.028, seaP);
      yachtGroup.position.y = THREE.MathUtils.lerp(0, Math.sin(elapsed * 1.25) * 0.12, seaP);

      // Gentle orbit damping
      orbitCurrentRef.current.theta += (orbitTargetRef.current.theta - orbitCurrentRef.current.theta) * 0.12;
      orbitCurrentRef.current.phi += (orbitTargetRef.current.phi - orbitCurrentRef.current.phi) * 0.12;
      orbitCurrentRef.current.radius += (orbitTargetRef.current.radius - orbitCurrentRef.current.radius) * 0.12;

      const { theta, phi, radius } = orbitCurrentRef.current;
      const lookCenter = new THREE.Vector3(0.2, 4.35, 0);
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

      disposableGeoms.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTexs.forEach((t) => t.dispose());
      hullTexRef.current?.dispose();
      sailTexRef.current?.dispose();
      hullMatRef.current = null;
      mainSailMatRef.current = null;
      renderer.dispose();
    };
  }, [selectedModel]);

  const applyPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    orbitTargetRef.current = { ...CAMERA_PRESETS[preset] };
  };

  const adjustZoom = (delta: number) => {
    orbitTargetRef.current.radius = THREE.MathUtils.clamp(orbitTargetRef.current.radius + delta, 8.5, 24);
  };

  return (
    <section id="yacht-studio" className="relative py-20 sm:py-28 bg-[#040B14] border-t border-white/10 bg-chart-grid">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs tracking-[0.2em] uppercase text-[#D4A253] mb-3">
              <Sailboat className="w-4 h-4" />
              Interactive 3D Naval Architecture Studio
            </div>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#F4F1EA] leading-[1.05]">
              Assemble the Ocean Yacht.
              <br />
              <span className="italic text-[#F0C97E]">Preview Your Title Livery Live.</span>
            </h2>
          </div>

          {/* Model Switcher: Cape George 36 vs Endurance 35 */}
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
                  {modelId === 'cape-george-36' ? 'Cape George 36 Cutter' : 'Endurance 35 Ketch'}
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive 3D Viewport + Configurator Panel */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* 3D Canvas Container + Docked Controls Studio */}
          <div className="lg:col-span-8 rounded-3xl overflow-hidden bg-gradient-to-b from-[#081424] via-[#061120] to-[#040B14] border border-[#D4A253]/25 flex flex-col shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
            <div className="relative h-[340px] sm:h-[460px] lg:h-[500px] w-full">
              {webglError ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center">
                  <img
                    src="/images/sequence/stage-4.webp"
                    alt="Fitted ocean yacht preview"
                    className="max-h-72 rounded-2xl object-cover mb-4 border border-white/10"
                  />
                  <p className="text-sm text-[#9CB0C9]">Interactive WebGL context unavailable on this device.</p>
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
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#040B14]/80 border border-white/10 backdrop-blur-md pointer-events-auto">
                  <Compass className="w-3.5 h-3.5 text-[#D4A253]" />
                  <span className="font-mono-tech text-[10px] sm:text-[11px] text-[#F4F1EA]">
                    {spec.name} · Drag to Orbit
                  </span>
                </div>

                {/* Camera Presets & Zoom Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 pointer-events-auto">
                  {(Object.keys(CAMERA_PRESETS) as CameraPreset[]).map((presetKey) => (
                    <button
                      key={presetKey}
                      type="button"
                      onClick={() => applyPreset(presetKey)}
                      className={`px-2.5 py-1 rounded-full font-mono-tech text-[10px] sm:text-[11px] backdrop-blur-md transition-colors cursor-pointer ${
                        activePreset === presetKey
                          ? 'bg-[#D4A253] text-[#040B14] font-semibold'
                          : 'bg-[#040B14]/75 text-[#9CB0C9] border border-white/10 hover:text-[#F4F1EA]'
                      }`}
                    >
                      {CAMERA_PRESETS[presetKey].label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => adjustZoom(-2.0)}
                    className="p-1.5 rounded-full bg-[#040B14]/75 border border-white/10 text-[#F4F1EA] hover:border-[#D4A253] cursor-pointer"
                    aria-label="Zoom in 3D yacht"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustZoom(2.0)}
                    className="p-1.5 rounded-full bg-[#040B14]/75 border border-white/10 text-[#F4F1EA] hover:border-[#D4A253] cursor-pointer"
                    aria-label="Zoom out 3D yacht"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Docked Bottom Scrubber & Auto-Assemble Studio Bar */}
            <div className="p-4 sm:p-5 bg-[#040B14]/95 border-t border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (assembly >= 0.99 && !isAutoPlaying) {
                        assemblyCurrentRef.current = 0.05;
                        setAssembly(0.05);
                      }
                      setIsAutoPlaying((prev) => !prev);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D4A253] text-[#040B14] font-semibold text-xs hover:bg-[#F0C97E] transition-colors cursor-pointer"
                  >
                    {isAutoPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {isAutoPlaying ? 'Pause' : 'Auto-Assemble'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      assemblyCurrentRef.current = 0.18;
                      setAssembly(0.18);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#081424]/90 border border-white/15 text-[#9CB0C9] hover:text-[#F4F1EA] text-xs cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Bare Hull
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAutoPlaying(false);
                      assemblyCurrentRef.current = 1.0;
                      setAssembly(1.0);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#081424]/90 border border-white/15 text-[#9CB0C9] hover:text-[#F4F1EA] text-xs cursor-pointer"
                  >
                    <Wind className="w-3.5 h-3.5 text-[#E85D2A]" />
                    Ready to Sail
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('hero')}
                    className="p-1.5 rounded-full bg-[#081424]/90 border border-white/15 text-[#9CB0C9] hover:text-[#F4F1EA] cursor-pointer"
                    aria-label="Reset camera view"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="font-mono-tech text-xs text-[#F0C97E]">
                  ASSEMBLY: {Math.round(assembly * 100)}%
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

              {/* Milestone Phase Pills */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-1.5">
                {ASSEMBLY_STEPS.map((st) => {
                  const done = assembly >= st.threshold;
                  return (
                    <button
                      key={st.label}
                      type="button"
                      onClick={() => {
                        setIsAutoPlaying(false);
                        const val = Math.min(1, st.threshold + 0.08);
                        assemblyCurrentRef.current = val;
                        setAssembly(val);
                      }}
                      className={`text-left px-2 py-1 rounded-lg font-mono-tech text-[10px] border transition-colors cursor-pointer truncate ${
                        done
                          ? 'bg-[#D4A253]/15 border-[#D4A253]/45 text-[#F0C97E]'
                          : 'bg-[#081424]/65 border-white/5 text-[#9CB0C9]/70'
                      }`}
                    >
                      {st.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Live Sponsor Customizer + Yacht Spec Sheet */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            {/* Live Sponsor Livery Customizer Card */}
            <div className="rounded-3xl bg-[#081424] border border-[#D4A253]/35 p-6 space-y-4 shadow-xl">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#D4A253]">
                  <Paintbrush className="w-3.5 h-3.5" />
                  Live Sponsor Livery
                </div>
                <span className="font-mono-tech text-[10px] px-2 py-0.5 rounded-full bg-[#E85D2A]/20 text-[#E85D2A] border border-[#E85D2A]/35">
                  REAL-TIME 3D
                </span>
              </div>

              <div>
                <label
                  htmlFor="sponsor-brand-input"
                  className="block text-xs font-medium text-[#9CB0C9] mb-1.5"
                >
                  Paint Your Brand on Hull &amp; Mainsail
                </label>
                <input
                  id="sponsor-brand-input"
                  type="text"
                  maxLength={22}
                  value={brandName}
                  onChange={(e) => onBrandNameChange(e.target.value)}
                  placeholder="Enter Sponsor Name"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#040B14] border border-[#D4A253]/35 text-sm font-semibold tracking-wider text-[#F4F1EA] uppercase focus:outline-none focus:border-[#F0C97E]"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-[#9CB0C9] mb-2">
                  Hull Topsides Palette · <strong className="text-[#F4F1EA]">{activeSwatch.name}</strong>
                </span>
                <div className="flex items-center gap-2.5">
                  {HULL_SWATCHES.map((swatch) => {
                    const selected = swatch.id === selectedSwatchId;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() => setSelectedSwatchId(swatch.id)}
                        title={swatch.name}
                        aria-label={`Select ${swatch.name} hull color`}
                        className={`w-9 h-9 rounded-full border-2 transition-transform cursor-pointer flex items-center justify-center ${
                          selected ? 'border-[#F0C97E] scale-110 shadow-[0_0_16px_rgba(240,201,126,0.5)]' : 'border-white/20 hover:scale-105'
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
            <div className="rounded-3xl bg-[#081424] border border-white/10 p-6 flex-1 flex flex-col justify-between space-y-4">
              <div>
                <div className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#D4A253]">
                  {spec.designer} · {spec.yearDesigned}
                </div>
                <h3 className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
                  {spec.name}
                </h3>
                <p className="mt-1 text-xs font-medium text-[#F0C97E]">{spec.heritage}</p>
                <p className="mt-3 text-xs sm:text-sm text-[#9CB0C9] leading-relaxed">{spec.summary}</p>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                  {[
                    ['LOA', spec.loa],
                    ['Displacement', spec.displacement],
                    ['Ballast', spec.ballast],
                    ['Sail Area', spec.sailArea],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-[#040B14]/70 border border-white/5 px-3 py-2">
                      <div className="font-mono-tech text-[10px] text-[#9CB0C9]">{k}</div>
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
                Claim Naming Rights on This Yacht
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
