import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Camera,
  Download,
  Maximize,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { basque, HULL_SWATCHES, pdfPath, sources } from '../data/campaignData';
import { copy, type Lang } from '../lib/i18n';
import { SAMPLE_SPONSOR_EMBLEMS } from '../lib/sponsorEmblems';
import { DEFAULT_LOGO_OPTIONS, type YachtModelId } from '../lib/yacht/types';
import type { createPlayer } from '../lib/yacht/player';
import type { Paint, View } from '../lib/yacht/scene';
import { BUILD_STOPS, RUN_TIME, filmShot, type Orbit } from '../lib/yacht/timeline';
import { CAMERA_PRESETS, INTERIOR_STATIONS, type CameraPreset } from '../lib/yacht/cameras';
import {
  AutoQuality,
  modesBySize,
  renderSize,
  requestedMode,
  sizes,
  type RenderMode,
} from '../lib/yacht/resolution';
import { designs } from '../lib/yacht/lines';

import { ModelButtons, filmUrl, modelName, models } from './ScrollMorphStage';

type Props = {
  onExit: () => void;
  near: boolean;
  suspended: boolean;
  lang: Lang;
  model: YachtModelId;
  select: (id: YachtModelId) => void;
  brand: string;
  setBrand: (s: string) => void;
  contact: () => void;
  watchFilm: () => void;
};
type Mark = { image: HTMLImageElement; name: string } | null;
const readMark = async (src: string, name: string) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  if (!image.naturalWidth || image.naturalWidth * image.naturalHeight > 24e6) throw Error('Image size');
  return { image, name };
};
const requested = requestedMode(new URLSearchParams(location.search).get('studio'));
const qualityKey = 'carlos-torre-3d-quality';
function initialQuality(): RenderMode {
  if (requested) return requested;
  try {
    const saved = localStorage.getItem(qualityKey);
    return modesBySize.find((mode) => mode === saved) ?? 'auto';
  } catch {
    return 'auto';
  }
}
const initialCamera = () => ({ ...CAMERA_PRESETS.hero });
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const modes = ['daylight', 'dawn', 'sunset', 'storm', 'drydock'] as const;

export default function Yacht3DAssembly({
  onExit,
  near,
  suspended,
  model,
  lang,
  select,
  brand,
  setBrand,
  contact,
  watchFilm,
}: Props) {
  const t = copy(lang);
  const design = designs[model];
  const canvas = useRef<HTMLCanvasElement>(null);
  const [runtime, setRuntime] = useState<typeof import('../lib/yacht/player') | null>(null);
  const [ready, setReady] = useState(false);
  const [unavailable, fail] = useState(false);
  const [delayed, showAlternative] = useState(false);
  const [fallback, setFallback] = useState(false);
  const [swatch, setSwatch] = useState<(typeof HULL_SWATCHES)[number]>(HULL_SWATCHES[0]);
  const [options, setOptions] = useState({ ...DEFAULT_LOGO_OPTIONS });
  const [logo, setLogo] = useState<Mark>(null);
  const [genoa, setGenoa] = useState<Mark>(null);
  const [preset, setPreset] = useState<CameraPreset>('hero');
  const [room, setRoom] = useState('');
  const [full, setFull] = useState(!!requested);
  function fullscreen(next: boolean) {
    setFull(next);
    if (!next) onExit();
  }
  const [quality, setQuality] = useState<RenderMode>(initialQuality);
  const resolution = useRef<HTMLSpanElement>(null);
  const [zoom, setZoom] = useState(false);
  const [playing, play] = useState(false);
  const [motion, setMotion] = useState(!reduced());
  const [explode, explodeSet] = useState(false);
  const [progress, setProgress] = useState(1);
  const [mood, weather] = useState<View['mood']>('daylight');
  const [problem, warn] = useState('');
  const [busy, working] = useState(false);
  const orbit = useRef<Orbit>(initialCamera());
  const instruments = useRef<HTMLSpanElement>(null);
  const scene = useRef<ReturnType<typeof createPlayer> | null>(null);
  const snapshot = useRef<(pdf: boolean) => Promise<Blob>>(async () => {
    throw Error('Studio loading');
  });
  const props = useRef({ mood, playing, motion, progress, explode, zoom, full, preset, quality, suspended });
  const paint: Paint = {
    name: brand,
    logo: logo?.image ?? null,
    genoa: genoa?.image ?? null,
    options,
    swatch,
    basque,
  };
  props.current = { mood, playing, motion, progress, explode, zoom, full, preset, quality, suspended };
  const paintRef = useRef(paint);
  paintRef.current = paint;
  const [attempt, retry] = useState(0);
  const invalidate = useRef<() => void>(() => {});
  useEffect(() => {
    invalidate.current();
  }, [mood, playing, motion, progress, explode, quality, preset, room, suspended, full]);
  useEffect(() => {
    if (!full) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) fullscreen(false);
    };
    document.addEventListener('keydown', key);
    const box = canvas.current?.closest('.studio-stage');
    const siblings: HTMLElement[] = [];
    // Keep keyboard focus in the expanded studio while the rest of the site is covered.
    let node: Element | null = box ?? null;
    while (node?.parentElement && node.parentElement !== document.body) {
      for (const other of node.parentElement.children) {
        if (other !== node && other instanceof HTMLElement && !other.inert) {
          other.inert = true;
          siblings.push(other);
        }
      }
      node = node.parentElement;
    }
    const previous = document.activeElement;
    canvas.current?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener('keydown', key);
      for (const child of siblings) child.inert = false;
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, [full]);
  const eligible = near || !!requested || attempt > 0;
  useEffect(() => {
    if (!eligible || ready || unavailable) return;
    const slow = window.setTimeout(() => showAlternative(true), 3800);
    return () => {
      clearTimeout(slow);
      showAlternative(false);
    };
  }, [eligible, ready, unavailable, model]);
  useEffect(() => {
    if (!eligible || runtime || unavailable) return;
    let active = true;
    const timeout = window.setTimeout(() => {
      active = false;
      fail(true);
    }, 14000);
    // Browsers remember rejected dynamic imports. Give a deliberate retry
    // a new URL so a transient network failure does not require a page reload.
    const url = '/assets/ct-v1-player.js?retry=' + attempt;
    const module =
      attempt && import.meta.env.PROD ? import(/* @vite-ignore */ url) : import('../lib/yacht/player');
    void module
      .then((lib) => {
        if (active) setRuntime(lib);
      })
      .catch(() => {
        if (active) fail(true);
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [eligible, runtime, attempt, unavailable]);
  useEffect(() => {
    if (!runtime) return;
    const { createPlayer, orbitControls } = runtime;
    const el = canvas.current!,
      container = el.parentElement!;
    const desktop = window.innerWidth > 820 || props.current.full;
    const view: View = {
      orbit: { ...orbit.current },
      progress: props.current.progress,
      cut: 0,
      explode: 0,
      mood: props.current.mood,
      time: 2,
      delta: 1 / 60,
    };
    const keys = ['theta', 'phi', 'radius', 'targetX', 'targetY', 'targetZ'] as const;
    const auto = new AutoQuality();
    let first = true,
      prepared = false,
      active = true,
      onScreen = false,
      dragging = false,
      software = false;
    let lastSize = 0,
      width = 0,
      height = 0,
      maxSize = 4096,
      lastMeter = 0,
      rateStart = 0,
      rateCount = 0,
      rate = 0,
      lastProgress = 0;
    let previous = performance.now(),
      raf = 0;
    let applied: RenderMode | undefined;
    setReady(false);
    fail(false);
    const engine = createPlayer(
      el,
      {
        model,
        paint: paintRef.current,
        // Keep textures and antialiasing available if the user switches up from a saved Lite mode.
        highQuality: desktop,
      },
      (msg) => {
        switch (msg.kind) {
          case 'prepared':
            prepared = true;
            maxSize = msg.maxSize;
            software = msg.software;
            resize();
            previous = performance.now();
            void engine.repaint(paintRef.current).catch(() => fail(true));
            requestDraw();
            break;
          case 'size':
            if (resolution.current) resolution.current.textContent = msg.width + ' × ' + msg.height;
            break;
          case 'frame': {
            if (first) {
              first = false;
              setReady(true);
            }
            const now = performance.now();
            // Measure actual renderer replies, not the page's animation loop.
            if (!props.current.motion && !props.current.playing) {
              rateStart = rateCount = rate = 0;
            } else if (!rateStart) {
              rateStart = now;
            } else {
              rateCount++;
              if (now - rateStart >= 1000) {
                rate = Math.round((1000 * rateCount) / (now - rateStart));
                rateStart = now;
                rateCount = 0;
              }
            }
            if (instruments.current && (now - lastMeter > 180 || !rateStart)) {
              lastMeter = now;
              const label = [
                msg.speed > 0.1 ? msg.speed.toFixed(1) + ' kn' : '',
                msg.speed > 0.1 ? msg.heel.toFixed(0) + '°' : '',
                rate ? rate + ' FPS' : '',
                software ? 'CPU' : '',
              ]
                .filter(Boolean)
                .join('   /   ');
              if (instruments.current.textContent !== label) instruments.current.textContent = label;
            }
            break;
          }
          case 'focus': {
            const target = orbit.current;
            target.targetX = Math.min(7, Math.max(-6.5, msg.x));
            target.targetY = Math.min(12, Math.max(-1.2, msg.y));
            target.targetZ = Math.min(2.5, Math.max(-2.5, msg.z));
            target.radius = Math.max(1.85, Math.min(target.radius * 0.42, 3.6));
            requestDraw();
            break;
          }
          case 'failed':
            if (!active) return;
            active = false;
            cancelAnimationFrame(raf);
            if (!fallback && el.dataset.engine !== 'main') {
              setFallback(true);
            } else {
              console.error('Studio', msg.reason);
              fail(true);
            }
            break;
        }
      },
      fallback,
    );
    scene.current = engine;
    // Schedule a single frame on demand while paused. Hidden, offscreen and
    // covered studios have no animation loop, even on high-refresh screens.
    const visible = () => active && prepared && onScreen && !document.hidden && !props.current.suspended;
    function requestDraw() {
      if (!raf && visible()) raf = requestAnimationFrame(draw);
    }
    function resume() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      auto.skip();
      rateStart = rateCount = rate = 0;
      previous = performance.now();
      requestDraw();
    }
    invalidate.current = requestDraw;
    function resize() {
      if (!prepared) return;
      const mode = props.current.quality;
      const w = Math.max(1, container.clientWidth),
        h = Math.max(1, container.clientHeight);
      const nativeEdge = Math.round(Math.max(w, h) * devicePixelRatio);
      if (lastSize !== nativeEdge || applied !== mode) {
        auto.reset(nativeEdge, innerWidth < 820 || navigator.hardwareConcurrency <= 4, software);
        lastSize = nativeEdge;
      }
      const level = mode === 'auto' ? auto.mode : mode;
      const dims = renderSize(w, h, sizes[level], maxSize);
      if (width !== dims.width || height !== dims.height) {
        rateStart = rateCount = rate = 0;
        width = dims.width;
        height = dims.height;
        engine.send({ kind: 'resize', width, height });
      }
      applied = mode;
      requestDraw();
    }
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      resume();
    });
    io.observe(container);
    const move = () => {
      if (dragging) requestDraw();
    };
    el.addEventListener('pointermove', move, { passive: true });
    el.addEventListener('wheel', requestDraw, { passive: true });
    el.addEventListener('keydown', requestDraw);
    document.addEventListener('visibilitychange', resume);
    addEventListener('resize', resize);
    const ro = new ResizeObserver(resize);
    ro.observe(container);
    const detach = orbitControls(
      el,
      orbit.current,
      (x, y) => engine.send({ kind: 'focus', x, y }),
      (next) => {
        dragging = next;
      },
      () => props.current.zoom || props.current.full,
    );
    function draw(now: number) {
      raf = 0;
      if (!visible()) return;
      if (engine.saturated) {
        requestDraw();
        return;
      }
      const state = props.current;
      if (state.quality !== applied) resize();
      if (state.quality === 'auto' && (state.motion || state.playing) && auto.sample(now - previous))
        resize();
      const dt = Math.max(0.001, Math.min(0.09, (now - previous) / 1000));
      previous = now;
      const target = orbit.current;
      const damping = state.motion ? 1 - Math.exp(-dt * 10.8) : 1;
      const follow = dragging ? 1 - Math.exp(-dt * 48) : damping;
      if (state.motion || state.playing) view.time += dt;
      if (state.playing) {
        view.progress = Math.min(1, view.progress + dt / RUN_TIME);
        Object.assign(target, filmShot(view.progress * RUN_TIME));
        Object.assign(view.orbit, target);
        if (view.progress >= 1 || now - lastProgress > 80) {
          setProgress(view.progress);
          lastProgress = now;
        }
        if (view.progress >= 1) play(false);
      } else {
        for (const k of keys) view.orbit[k] += (target[k] - view.orbit[k]) * follow;
        view.progress += (state.progress - view.progress) * damping;
      }
      view.explode += (Number(state.explode) - view.explode) * damping;
      view.cut += (Number(state.preset === 'interior') - view.cut) * damping;
      view.snap = !state.motion && !state.playing;
      view.delta = view.snap ? 0 : dt;
      view.mood = state.mood;
      engine.frame(view);
      if (state.motion || state.playing) requestDraw();
    }
    const start = () => {
      if (props.current.playing && props.current.progress >= 0.999) view.progress = 0;
    };
    el.addEventListener('assembly', start);
    snapshot.current = async (pdf) => {
      await engine.repaint(paintRef.current);
      return engine.snapshot(view, pdf);
    };
    return () => {
      active = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      removeEventListener('resize', resize);
      el.removeEventListener('assembly', start);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('wheel', requestDraw);
      el.removeEventListener('keydown', requestDraw);
      document.removeEventListener('visibilitychange', resume);
      invalidate.current = () => {};
      detach();
      engine.dispose();
      scene.current = null;
    };
  }, [model, attempt, runtime, fallback]);

  useEffect(() => {
    if (!scene.current) return;
    const timer = setTimeout(async () => {
      try {
        await scene.current?.repaint(paintRef.current);
        invalidate.current();
      } catch {
        fail(true);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [brand, swatch, logo, genoa, options]);
  useEffect(() => {
    if (playing) canvas.current?.dispatchEvent(new Event('assembly'));
  }, [playing]);

  function apply(name: CameraPreset) {
    if (name === 'genoaFlag' && mood === 'storm') weather('daylight');
    setPreset(name);
    setRoom('');
    play(false);
    explodeSet(false);
    setProgress(1);
    Object.assign(orbit.current, CAMERA_PRESETS[name]);
    invalidate.current();
  }
  async function upload(file: File | undefined, jib: boolean) {
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      if (
        file.size > 5_000_000 ||
        !['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'].includes(file.type)
      )
        throw Error();
      const mark = await readMark(url, file.name);
      if (jib) setGenoa(mark);
      else setLogo(mark);
      warn('');
      apply(jib ? 'genoaFlag' : 'sailCrest');
    } catch {
      warn(
        t(
          'Choose a valid logo up to 5 MB.',
          'Usa un logotipo válido de hasta 5 MB.',
          'Erabili 5 MB arteko logotipo bat.',
        ),
      );
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  function uploader(jib: boolean) {
    const mark = jib ? genoa : logo;
    return (
      <div className="upload-row">
        <label
          className="upload"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            void upload(e.dataTransfer.files[0], jib);
          }}
        >
          <Upload size={15} />
          <span>
            {mark?.name ??
              (jib
                ? t('Genoa logo', 'Logo del génova', 'Genoaren logotipoa')
                : t('Upload your logo', 'Subir logotipo', 'Igo logotipoa'))}
          </span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/svg+xml"
            onChange={(e) => {
              void upload(e.target.files?.[0], jib);
              e.target.value = '';
            }}
          />
        </label>
        {mark && (
          <button
            aria-label={t('Remove logo', 'Quitar logo', 'Kendu logotipoa')}
            onClick={() => (jib ? setGenoa(null) : setLogo(null))}
          >
            <X size={16} />
          </button>
        )}
      </div>
    );
  }
  async function download(pdf: boolean) {
    working(true);
    warn('');
    try {
      const a = document.createElement('a');
      if (pdf) {
        // Start the print render and both downloads together, only on request.
        const [plate, publication, { personalize }] = await Promise.all([
          snapshot.current(true).then((blob) => blob.arrayBuffer()),
          fetch(pdfPath(lang)).then((res) => {
            if (!res.ok) throw Error('Missing publication');
            return res.arrayBuffer();
          }),
          import('../lib/personalize'),
        ]);
        a.href = await personalize(
          lang,
          publication,
          plate,
          brand,
          modelName(model),
          options.layout,
          logo?.image,
        );
      } else {
        a.href = URL.createObjectURL(await snapshot.current(false));
      }
      a.download = 'Carlos-Torre-2030-' + model + (pdf ? '-' + lang + '.pdf' : '.png');
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    } catch {
      warn(
        pdf
          ? t(
              'Could not create the PDF. Check your connection and try again.',
              'No se pudo crear el PDF. Comprueba tu conexión e inténtalo de nuevo.',
              'Ezin izan da PDFa sortu. Egiaztatu konexioa eta saiatu berriro.',
            )
          : t(
              'Could not save the image. Please try again.',
              'No se pudo guardar la imagen. Inténtalo de nuevo.',
              'Ezin izan da irudia gorde. Saiatu berriro.',
            ),
      );
    } finally {
      working(false);
    }
  }
  const alternative = (
    <button className="studio-film" onClick={watchFilm}>
      <Play size={15} fill="currentColor" />
      {t('Watch the build', 'Ver el montaje', 'Ikusi muntaketa')}
    </button>
  );
  const station = INTERIOR_STATIONS.find((r) => r.id === room);
  const names = [
    t('Day', 'Día', 'Eguna'),
    t('Dawn', 'Alba', 'Egunsentia'),
    t('Sunset', 'Ocaso', 'Ilunabarra'),
    t('Storm', 'Tormenta', 'Ekaitza'),
    t('Drydock', 'Dique', 'Dikea'),
  ];
  const zoomBy = (n: number) => {
    orbit.current.radius = Math.max(1.5, Math.min(42, orbit.current.radius * n));
    invalidate.current();
  };
  return (
    <div className="wrap section studio">
      <div className="split-heading">
        <div>
          <div className="eyebrow">
            <i />
            {t('Interactive 3D studio', 'Estudio 3D interactivo', '3D estudio interaktiboa')}
          </div>
          <h2>
            {t('Your colours', 'Tus colores', 'Zure koloreak')}{' '}
            <em>{t('at sea', 'en el mar', 'itsasoan')}</em>
          </h2>
        </div>
        <ModelButtons
          lang={lang}
          model={model}
          select={(id) => {
            select(id);
            apply('hero');
          }}
        />
      </div>
      <div className="studio-grid">
        <div className={'studio-stage ' + (full ? 'full' : '')}>
          <div className="viewport">
            {!unavailable && !ready && (
              <div className="studio-poster" aria-live="polite">
                <img
                  src={filmUrl(model, '-loading.webp')}
                  loading="lazy"
                  fetchPriority="low"
                  alt={modelName(model)}
                />
                <div className="studio-recovery">
                  <span>{t('Loading the model…', 'Cargando el modelo…', 'Eredua kargatzen…')}</span>
                  {delayed && alternative}
                </div>
              </div>
            )}
            <canvas
              key={model + attempt + String(fallback)}
              ref={canvas}
              aria-label={modelName(model) + ' 3D'}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') orbit.current.theta += 0.15;
                else if (e.key === 'ArrowLeft') orbit.current.theta -= 0.15;
                else if (e.key === 'ArrowUp') zoomBy(0.9);
                else if (e.key === 'ArrowDown') zoomBy(1.1);
                else return;
                e.preventDefault();
              }}
            />
            {unavailable ? (
              <div className="no-webgl">
                <img src={filmUrl(model, '-33.webp')} alt={modelName(model)} />
                {full && (
                  <div className="view-buttons">
                    <button
                      onClick={() => fullscreen(false)}
                      aria-label={t('Exit fullscreen', 'Salir de pantalla completa', 'Irten pantaila osotik')}
                    >
                      <X />
                    </button>
                  </div>
                )}
                <div className="studio-recovery">
                  {alternative}
                  <button
                    className="action"
                    onClick={() => {
                      fail(false);
                      setFallback(false);
                      retry(attempt + 1);
                    }}
                  >
                    {t(
                      '3D unavailable · Retry',
                      '3D no disponible · Reintentar',
                      '3D ez dago erabilgarri · Saiatu berriro',
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="render-mode">
                  <select
                    title={t(
                      'Auto adapts to your computer. Lite uses the least power.',
                      'Auto se adapta al equipo. Ligera consume menos recursos.',
                      'Auto ordenagailura egokitzen da. Arinak baliabide gutxiago erabiltzen ditu.',
                    )}
                    aria-label={t('3D resolution', 'Resolución 3D', '3D bereizmena')}
                    value={quality}
                    onChange={(event) => {
                      const mode = event.target.value as RenderMode;
                      setQuality(mode);
                      // An explicit choice supersedes a shared preset on reload.
                      if (requested) {
                        const url = new URL(location.href);
                        url.searchParams.delete('studio');
                        history.replaceState(history.state, '', url);
                      }
                      try {
                        localStorage.setItem(qualityKey, mode);
                      } catch {
                        /* Private browsing. */
                      }
                    }}
                  >
                    <option value="auto">Auto</option>
                    <option value="basic">{t('Lite', 'Ligera', 'Arina')} · 640</option>
                    <option value="eco">{t('Eco', 'Eco', 'Eko')} · 960</option>
                    <option value="hd">HD · 1280</option>
                    <option value="fullhd">Full HD · 1920</option>
                    <option value="high">QHD · 2560</option>
                    <option value="ultra">4K · 3840</option>
                  </select>
                  <span ref={resolution} />
                </div>
                <span
                  className="meter"
                  ref={instruments}
                  title={t(
                    'Boat speed, heel and rendered frames per second. CPU indicates software rendering.',
                    'Velocidad, escora y fotogramas por segundo. CPU indica renderizado por software.',
                    'Abiadura, inklinazioa eta segundoko fotogramak. CPU ikurrak software bidezko errendatzea adierazten du.',
                  )}
                />
                {full && (
                  <select
                    className="full-model"
                    aria-label={t('Yacht design', 'Diseño de barco', 'Ontzi eredua')}
                    value={model}
                    onChange={(event) => {
                      select(event.target.value as YachtModelId);
                      apply('hero');
                    }}
                  >
                    {models.map((id) => (
                      <option key={id} value={id}>
                        {modelName(id)}
                      </option>
                    ))}
                  </select>
                )}
                <div className="view-buttons">
                  <button aria-label={t('Zoom in', 'Acercar', 'Hurbildu')} onClick={() => zoomBy(0.82)}>
                    <Plus />
                  </button>
                  <button aria-label={t('Zoom out', 'Alejar', 'Urrundu')} onClick={() => zoomBy(1.18)}>
                    <Minus />
                  </button>
                  <button
                    aria-label={t('Reset view', 'Restablecer', 'Berrezarri')}
                    onClick={() => apply('hero')}
                  >
                    <RotateCcw />
                  </button>
                  <button
                    aria-label={
                      full
                        ? t('Exit fullscreen', 'Salir de pantalla completa', 'Irten pantaila osotik')
                        : t('Fullscreen', 'Pantalla completa', 'Pantaila osoa')
                    }
                    onClick={() => fullscreen(!full)}
                  >
                    {full ? <X /> : <Maximize />}
                  </button>
                </div>
                <div className="view-toolbar">
                  <select
                    aria-label={t('Camera', 'Cámara', 'Kamera')}
                    value={preset}
                    onChange={(e) => apply(e.target.value as CameraPreset)}
                  >
                    {Object.entries(CAMERA_PRESETS).map(([id, o]) => (
                      <option key={id} value={id}>
                        {o.label[lang]}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label={t('Conditions', 'Condiciones', 'Baldintzak')}
                    value={mood}
                    onChange={(e) => {
                      weather(e.target.value as View['mood']);
                      if (preset === 'interior' || preset === 'genoaFlag' || explode || progress < 1)
                        apply('hero');
                    }}
                  >
                    {modes.map((id, i) => (
                      <option key={id} value={id}>
                        {names[i]}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>
          {!unavailable && (
            <>
              <div className="viewer-row">
                <button
                  onClick={() => {
                    if (playing) play(false);
                    else {
                      setPreset('hero');
                      setRoom('');
                      explodeSet(false);
                      weather('dawn');
                      play(true);
                    }
                  }}
                  aria-label={t('Play or pause build', 'Ver o pausar montaje', 'Ikusi edo gelditu muntaketa')}
                >
                  {playing ? <Pause /> : <Play />}
                </button>
                <input
                  aria-label={t('Assembly', 'Montaje', 'Muntaketa')}
                  type="range"
                  min="0"
                  max="1"
                  list="stops"
                  step=".001"
                  value={progress}
                  onChange={(e) => {
                    play(false);
                    setRoom('');
                    setPreset('hero');
                    setProgress(+e.target.value);
                    Object.assign(orbit.current, filmShot(+e.target.value * RUN_TIME));
                  }}
                />
                <datalist id="stops">
                  {BUILD_STOPS.map((p) => (
                    <option value={p} key={p} />
                  ))}
                </datalist>
                <strong>{Math.round(progress * 100)}%</strong>
                <button
                  aria-pressed={explode}
                  onClick={() => {
                    apply('hero');
                    explodeSet(!explode);
                    if (!explode) {
                      orbit.current.radius = 34;
                      orbit.current.targetY = 8;
                    }
                  }}
                >
                  {t('Explode', 'Despiece', 'Piezak')}
                </button>
                <button
                  aria-pressed={preset === 'interior'}
                  onClick={() => apply(preset === 'interior' ? 'hero' : 'interior')}
                >
                  {t('Cutaway', 'Interior', 'Barrualdea')}
                </button>
              </div>
              {preset === 'interior' && (
                <div className="room-panel">
                  <select
                    value={room}
                    onChange={(e) => {
                      const dest = INTERIOR_STATIONS.find((r) => r.id === e.target.value);
                      setRoom(e.target.value);
                      Object.assign(orbit.current, dest ?? CAMERA_PRESETS.interior);
                    }}
                  >
                    <option value="">{t('Explore inside', 'Explorar interior', 'Ikusi barrualdea')}</option>
                    {INTERIOR_STATIONS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label[lang]}
                      </option>
                    ))}
                  </select>
                  <p>{station?.detail[lang]}</p>
                </div>
              )}
              <div className="viewer-help">
                <span>
                  {mood === 'storm' && progress === 1 && !explode && preset !== 'interior'
                    ? t(
                        'Reefed main · Outer jib furled',
                        'Mayor rizada · Foque enrollado',
                        'Nagusia errizatuta · Fokea bilduta',
                      )
                    : matchMedia('(pointer:coarse)').matches
                      ? t(
                          'Drag to orbit · Pinch to zoom',
                          'Arrastra para girar · Pellizca para ampliar',
                          'Arrastatu biratzeko · Bi hatzekin handitu',
                        )
                      : t(
                          'Drag to orbit · Double-click to focus',
                          'Arrastra para girar · Doble clic para enfocar',
                          'Arrastatu biratzeko · Klik bikoitza fokuratzeko',
                        )}
                </span>
                {!full && (
                  <button className="wheel-zoom" aria-pressed={zoom} onClick={() => setZoom(!zoom)}>
                    {t('Wheel zoom', 'Zoom con rueda', 'Zooma gurpilarekin')}
                  </button>
                )}
                <button aria-pressed={motion} onClick={() => setMotion(!motion)}>
                  {t('Motion', 'Movimiento', 'Mugimendua')}
                </button>
              </div>
            </>
          )}
        </div>
        <aside className="customizer">
          <h3>{t('Your livery', 'Tu diseño', 'Zure diseinua')}</h3>
          <label>
            {t('Name on board', 'Nombre a bordo', 'Ontziko izena')}
            <input
              type="text"
              placeholder={basque ? 'Euskadi' : 'Carlos Torre'}
              maxLength={22}
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
            />
          </label>
          <div className="model-tabs">
            <button
              aria-pressed={options.layout === 'race'}
              onClick={() => setOptions({ ...options, layout: 'race' })}
            >
              {t('Race study', 'Regata', 'Estropada')}
            </button>
            <button
              aria-pressed={options.layout === 'concept'}
              onClick={() => setOptions({ ...options, layout: 'concept' })}
            >
              {t('Concept', 'Concepto', 'Kontzeptua')}
            </button>
          </div>
          {uploader(false)}
          {options.layout === 'concept' && uploader(true)}
          <small>PNG · JPG · SVG · WEBP &nbsp; / &nbsp; 5 MB</small>
          <div className="samples">
            {t('Try', 'Probar', 'Probatu')}{' '}
            {SAMPLE_SPONSOR_EMBLEMS.map((sample, i) => (
              <button
                key={sample.id}
                onClick={async () => {
                  const mark = await readMark(sample.dataUrl, sample.label);
                  if (i === 1) {
                    setGenoa(mark);
                    setOptions({ ...options, layout: 'concept' });
                    apply('genoaFlag');
                  } else {
                    setLogo(mark);
                    setBrand(sample.brandName);
                    apply('sailCrest');
                  }
                }}
              >
                <img alt={sample.label} src={sample.dataUrl} />
              </button>
            ))}
          </div>
          <div className="swatches">
            {t('Hull', 'Casco', 'Kroskoa')}
            {HULL_SWATCHES.map((o) => (
              <button
                key={o.id}
                aria-pressed={o === swatch}
                aria-label={o.name[lang]}
                onClick={() => setSwatch(o)}
                style={{ backgroundColor: o.hex }}
              />
            ))}
          </div>
          <details>
            <summary>{t('Logo settings', 'Ajustes de logo', 'Logotipoaren doikuntzak')}</summary>
            <label>
              {t('Size', 'Tamaño', 'Tamaina')}{' '}
              <input
                type="range"
                min=".45"
                max={options.layout === 'race' ? 1 : 1.4}
                step=".05"
                value={options.scale}
                onChange={(e) => setOptions({ ...options, scale: +e.target.value })}
              />
            </label>
            <label>
              <input
                type="checkbox"
                checked={options.showNameWithLogo}
                onChange={(e) => setOptions({ ...options, showNameWithLogo: e.target.checked })}
              />
              {t('Include name', 'Incluir nombre', 'Erakutsi izena')}
            </label>
            <label>
              <input
                type="checkbox"
                checked={options.sailTone === 'navy'}
                onChange={(e) => setOptions({ ...options, sailTone: e.target.checked ? 'navy' : 'original' })}
              />
              {t('Navy sail logo', 'Logo azul en vela', 'Logo urdina belan')}
            </label>
            {options.layout === 'concept' && (
              <label>
                <input
                  type="checkbox"
                  checked={options.hullTone === 'white'}
                  onChange={(e) =>
                    setOptions({ ...options, hullTone: e.target.checked ? 'white' : 'original' })
                  }
                />
                {t('White hull logo', 'Logo blanco en casco', 'Logo zuria kroskoan')}
              </label>
            )}
          </details>
          {!unavailable && (
            <div className="studio-exports">
              <button disabled={busy || !ready} onClick={() => download(false)}>
                <Camera size={17} /> PNG
              </button>
              <button disabled={busy || !ready} onClick={() => download(true)}>
                <Download size={17} />
                {busy ? '…' : t('Custom PDF', 'PDF a medida', 'Zure PDFa')}
              </button>
            </div>
          )}
          {problem && <p role="alert">{problem}</p>}
          <button className="action primary" onClick={contact}>
            {t('Discuss a partnership', 'Hablar con el equipo', 'Hitz egin taldearekin')}
            <ArrowUpRight size={17} />
          </button>
        </aside>
      </div>
      <div className="boat-spec">
        <strong>
          {modelName(model)} ·{' '}
          {model === models[0] ? t('Cutter', 'Cúter', 'Kuterra') : t('Ketch', 'Queche', 'Ketxa')}
        </strong>
        <span>
          {t('Hull', 'Eslora', 'Luzera')} {design.length.toFixed(2)} m
        </span>
        <span>
          {t('Beam', 'Manga', 'Zabalera')} {design.maxBeam.toFixed(2)} m
        </span>
        <span>
          {t('Draft', 'Calado', 'Zingoa')} {design.draft.toFixed(2)} m
        </span>
        <a
          href={model === models[0] ? sources.cutter : sources.ketch}
          className="text-link"
          target="_blank"
          rel="noreferrer"
        >
          {t('Design reference', 'Referencia', 'Erreferentzia')}
          <ArrowUpRight size={15} />
        </a>
      </div>
      <p className="disclosure">
        {t(
          'Reconstructed design. Layout and equipment vary by boat. Race study shows a restrained proposal. Concept mode includes placements outside race limits. All race artwork requires approval. Logos stay on this device.',
          'Reconstrucción orientativa. La distribución y el equipo varían. El modo Regata es una propuesta limitada. El modo Concepto incluye ubicaciones fuera del reglamento. Todo diseño requiere aprobación. Los logos se quedan en tu dispositivo.',
          'Gutxi gorabeherako eredua. Banaketa eta ekipamendua aldatu egiten dira. Estropada moduan proposamen mugatua ageri da. Kontzeptu moduak arauditik kanpoko aukerak ditu. Diseinuak baimena behar du. Logoak zure gailuan geratzen dira.',
        )}
      </p>
    </div>
  );
}
