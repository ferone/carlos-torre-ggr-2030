import { useEffect, useMemo, useRef, useState } from 'react';
import { feature } from 'topojson-client';
import worldLand from 'world-atlas/land-110m.json';
import {
  Anchor,
  Compass,
  Maximize2,
  Navigation,
  Pause,
  Play,
  Radio,
  ShieldAlert,
  Waves,
} from 'lucide-react';
import { ROUTE_LEGS, TECH_RULES, type RouteLeg } from '../data/campaignData';
import { t, UI_COPY, type Lang } from '../lib/i18n';

interface RaceCourseSectionProps {
  lang: Lang;
}

const SVG_W = 1000;
const SVG_H = 500;
const CENTER_LON = 0;

function wrapLon(lon: number): number {
  return ((((lon - CENTER_LON + 180) % 360) + 360) % 360) - 180;
}

function projectPoint(lon: number, lat: number): [number, number] {
  const x = ((wrapLon(lon) + 180) / 360) * SVG_W;
  const clampedLat = Math.max(-72, Math.min(72, lat));
  const y = ((72 - clampedLat) / 144) * SVG_H;
  return [x, y];
}

function ringToSvgPaths(coords: number[][]): string[] {
  const paths: string[] = [];
  let seg: [number, number][] = [];
  let prevX: number | null = null;

  for (const [lon, lat] of coords) {
    const pt = projectPoint(lon, lat);
    if (prevX !== null && Math.abs(pt[0] - prevX) > SVG_W * 0.45) {
      if (seg.length >= 3) {
        const xs = seg.map((p) => p[0]);
        const ys = seg.map((p) => p[1]);
        const minY = Math.min(...ys);
        const isAnt = minY > projectPoint(0, -61)[1];
        if (Math.max(...xs) - Math.min(...xs) <= SVG_W * 0.65 || isAnt) {
          paths.push('M' + seg.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z');
        }
      }
      seg = [];
    }
    seg.push(pt);
    prevX = pt[0];
  }
  if (seg.length >= 3) {
    const xs = seg.map((p) => p[0]);
    const ys = seg.map((p) => p[1]);
    const minY = Math.min(...ys);
    const isAnt = minY > projectPoint(0, -61)[1];
    if (Math.max(...xs) - Math.min(...xs) <= SVG_W * 0.65 || isAnt) {
      paths.push('M' + seg.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z');
    }
  }
  return paths;
}

const SVG_ROUTE_COORDS: [number, number][] = [
  [-1.8, 46.5],
  [-8.5, 43.2],
  [-16.5, 28.5],
  [-25.0, 15.0],
  [-28.0, 3.0],
  [-32.5, -14.0],
  [-26.0, -30.0],
  [-4.0, -36.5],
  [18.4, -34.2],
  [36.0, -42.5],
  [68.0, -45.2],
  [105.0, -44.8],
  [138.0, -43.8],
  [147.3, -42.9],
  [167.0, -47.5],
  [195.0, -49.2],
  [236.6, -48.9],
  [268.0, -53.2],
  [292.7, -55.9],
  [304.0, -51.5],
  [317.0, -34.0],
  [326.0, -14.0],
  [328.0, 2.0],
  [324.0, 22.0],
  [332.0, 38.5],
  [348.0, 45.0],
  [358.2, 46.5],
];

function buildRouteSvgSegments(): string[] {
  const segs: string[] = [];
  let current: [number, number][] = [];
  let prevX: number | null = null;

  for (const [lonRaw, lat] of SVG_ROUTE_COORDS) {
    const lonStd = ((((lonRaw + 180) % 360) + 360) % 360) - 180;
    const [x, y] = projectPoint(lonStd, lat);
    if (prevX !== null && Math.abs(x - prevX) > SVG_W * 0.45) {
      if (current.length >= 2) {
        segs.push('M' + current.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join('L'));
      }
      current = [[x, y]];
    } else {
      current.push([x, y]);
    }
    prevX = x;
  }
  if (current.length >= 2) {
    segs.push('M' + current.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join('L'));
  }
  return segs;
}

export function RaceCourseSection({ lang }: RaceCourseSectionProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoCardRef = useRef<HTMLDivElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [videoProgress, setVideoProgress] = useState(0);
  const [activeLeg, setActiveLeg] = useState<RouteLeg>(ROUTE_LEGS[0]);

  const landPaths = useMemo(() => {
    const topo = worldLand as unknown as Parameters<typeof feature>[0];
    const landObj = (worldLand as unknown as { objects: { land: Parameters<typeof feature>[1] } }).objects.land;
    const geo = feature(topo, landObj);
    const paths: string[] = [];

    const walk = (geom: { type: string; coordinates?: unknown; geometries?: unknown[] }) => {
      if (geom.type === 'Polygon' && Array.isArray(geom.coordinates)) {
        const outer = geom.coordinates[0] as number[][];
        paths.push(...ringToSvgPaths(outer));
      } else if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
        for (const poly of geom.coordinates as number[][][][]) {
          paths.push(...ringToSvgPaths(poly[0]));
        }
      } else if (geom.type === 'GeometryCollection' && Array.isArray(geom.geometries)) {
        for (const g of geom.geometries as { type: string; coordinates?: unknown }[]) {
          walk(g);
        }
      }
    };

    if ('geometry' in geo && geo.geometry) {
      walk(geo.geometry);
    } else if ('features' in geo && Array.isArray(geo.features)) {
      for (const f of geo.features) {
        if (f.geometry) walk(f.geometry);
      }
    }
    return paths;
  }, []);

  const routeSegments = useMemo(() => buildRouteSvgSegments(), []);

  useEffect(() => {
    const card = videoCardRef.current;
    const vid = videoRef.current;
    if (!card || !vid) return;

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            vid.play().then(() => setIsPlaying(true)).catch(() => {});
          } else {
            vid.pause();
            setIsPlaying(false);
          }
        }
      },
      { threshold: 0.35 }
    );
    obs.observe(card);
    return () => obs.disconnect();
  }, []);

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().then(() => setIsPlaying(true)).catch(() => {});
    } else {
      vid.pause();
      setIsPlaying(false);
    }
  };

  const seekChapter = (leg: RouteLeg) => {
    setActiveLeg(leg);
    const vid = videoRef.current;
    if (vid && Number.isFinite(vid.duration) && vid.duration > 0) {
      vid.currentTime = Math.min(vid.duration - 0.5, leg.videoTimestampSec);
      vid.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const requestFullscreen = () => {
    const vid = videoRef.current;
    if (vid?.requestFullscreen) {
      vid.requestFullscreen().catch(() => {});
    }
  };

  return (
    <section id="race-course" className="relative py-20 sm:py-28 bg-[#060F1C] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs tracking-[0.2em] uppercase text-[#D4A253] mb-3">
              <Navigation className="w-4 h-4" />
              {t(UI_COPY.route.eyebrow, lang)}
            </div>
            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#F4F1EA] leading-[1.05]">
              {t(UI_COPY.route.headline1, lang)}
              <br />
              <span className="italic text-[#F0C97E]">{t(UI_COPY.route.headline2, lang)}</span>
            </h2>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
            {UI_COPY.route.stats.map((stat) => (
              <div key={stat.val} className="rounded-2xl bg-[#081424] border border-white/10 px-4 py-3">
                <div className="font-display text-xl sm:text-2xl font-semibold text-[#F0C97E]">{stat.val}</div>
                <div className="text-[11px] text-[#9CB0C9]">{t(stat, lang)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Shared Port Continuity Callout */}
        <div className="rounded-2xl bg-[#081424] border border-[#D4A253]/35 px-5 py-4 flex items-center gap-3.5">
          <div className="w-9 h-9 rounded-xl bg-[#D4A253]/15 border border-[#D4A253]/40 flex items-center justify-center shrink-0">
            <Anchor className="w-4 h-4 text-[#F0C97E]" />
          </div>
          <p className="text-xs sm:text-sm text-[#F4F1EA]/90 leading-relaxed">
            {t(UI_COPY.route.lesSablesStrip, lang)}
          </p>
        </div>

        {/* HD Animated Race Course Video Player */}
        <div
          ref={videoCardRef}
          className="rounded-3xl overflow-hidden bg-[#040B14] border border-[#D4A253]/30 shadow-[0_24px_80px_rgba(0,0,0,0.65)]"
        >
          <div className="relative aspect-video bg-[#040B14]">
            <video
              ref={videoRef}
              src="/video/ggr-route.mp4"
              poster="/video/ggr-route-poster.webp"
              muted
              loop
              playsInline
              preload="metadata"
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration > 0) setVideoProgress(v.currentTime / v.duration);
              }}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Cinema Controls + Chapter Scrubber */}
          <div className="p-4 sm:p-5 bg-[#081424] border-t border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#D4A253] text-[#040B14] font-semibold text-xs sm:text-sm hover:bg-[#F0C97E] transition-colors cursor-pointer"
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  {isPlaying ? t(UI_COPY.route.pauseFilm, lang) : t(UI_COPY.route.playFilm, lang)}
                </button>
                <span className="font-mono-tech text-xs text-[#9CB0C9] hidden sm:inline">
                  {t(UI_COPY.route.telemetryNote, lang)}
                </span>
              </div>

              <button
                type="button"
                onClick={requestFullscreen}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-white/15 text-xs text-[#9CB0C9] hover:text-[#F4F1EA] hover:border-[#D4A253] transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                {t(UI_COPY.route.fullscreen, lang)}
              </button>
            </div>

            <input
              type="range"
              min={0}
              max={1}
              step={0.005}
              value={videoProgress}
              onChange={(e) => {
                const ratio = parseFloat(e.target.value);
                setVideoProgress(ratio);
                const vid = videoRef.current;
                if (vid && Number.isFinite(vid.duration) && vid.duration > 0) {
                  vid.currentTime = ratio * vid.duration;
                }
              }}
              aria-label="Scrub race route video"
              className="w-full accent-[#D4A253] h-1.5 cursor-pointer bg-[#0E1E33] rounded-lg"
            />

            <div className="flex flex-wrap gap-2">
              {ROUTE_LEGS.map((leg) => (
                <button
                  key={leg.id}
                  type="button"
                  onClick={() => seekChapter(leg)}
                  className={`px-3 py-1.5 rounded-full font-mono-tech text-[11px] transition-all cursor-pointer border ${
                    activeLeg.id === leg.id
                      ? 'bg-[#D4A253]/20 border-[#D4A253] text-[#F0C97E]'
                      : 'bg-[#040B14]/60 border-white/10 text-[#9CB0C9] hover:text-[#F4F1EA]'
                  }`}
                >
                  0{leg.id} · {t(leg.name, lang).split('→')[0].trim()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Interactive SVG Vector Route Explorer + Selected Leg Briefing */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 rounded-3xl bg-[#040B14] border border-white/10 p-4 sm:p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#D4A253]">
                {t(UI_COPY.route.mapTitle, lang)}
              </span>
              <span className="font-mono-tech text-[11px] text-[#9CB0C9]">
                {t(UI_COPY.route.antarcticaRule, lang)}
              </span>
            </div>

            <div className="relative w-full overflow-hidden rounded-2xl bg-[#061222] border border-white/5">
              <svg viewBox={`0 0 ${SVG_W} ${SVG_H}`} className="w-full h-auto block" role="img" aria-label="Interactive Golden Globe Race course map">
                <rect x={0} y={((72 + 40) / 144) * SVG_H} width={SVG_W} height={(18 / 144) * SVG_H} fill="rgba(232,93,42,0.08)" />
                <line
                  x1={0}
                  y1={SVG_H / 2}
                  x2={SVG_W}
                  y2={SVG_H / 2}
                  stroke="rgba(212,162,83,0.22)"
                  strokeDasharray="4 4"
                />
                {landPaths.map((d, i) => (
                  <path key={i} d={d} fill="#112339" stroke="rgba(212,162,83,0.42)" strokeWidth={0.7} />
                ))}
                {routeSegments.map((d, i) => (
                  <path
                    key={i}
                    d={d}
                    fill="none"
                    stroke="#E85D2A"
                    strokeWidth={2.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                ))}
                {ROUTE_LEGS.map((leg) => {
                  const [px, py] = projectPoint(leg.lon, leg.lat);
                  const selected = leg.id === activeLeg.id;
                  return (
                    <g
                      key={leg.id}
                      className="cursor-pointer"
                      onClick={() => seekChapter(leg)}
                    >
                      {selected && (
                        <circle
                          cx={px}
                          cy={py}
                          r={14}
                          fill="none"
                          stroke="#F0C97E"
                          strokeWidth={1.5}
                          opacity={0.85}
                        />
                      )}
                      <circle
                        cx={px}
                        cy={py}
                        r={selected ? 6.5 : 4.8}
                        fill={selected ? '#F0C97E' : leg.gateType === 'cape' ? '#E85D2A' : '#D4A253'}
                        stroke="#040B14"
                        strokeWidth={1.6}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-3xl bg-[#081424] border border-[#D4A253]/30 p-6 sm:p-7 flex flex-col justify-between space-y-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#E85D2A] font-semibold">
                  0{activeLeg.id} · {t(activeLeg.estDays, lang)}
                </span>
                <span className="font-mono-tech text-[11px] text-[#9CB0C9]">
                  {activeLeg.cumulativeNm.toLocaleString('en-US')} {t(UI_COPY.route.cumulative, lang)}
                </span>
              </div>

              <h3 className="mt-2 font-display text-3xl font-semibold text-[#F4F1EA] leading-tight">
                {t(activeLeg.name, lang)}
              </h3>
              <p className="mt-1 text-xs font-medium text-[#F0C97E]">{t(activeLeg.region, lang)}</p>
              <p className="mt-4 text-sm text-[#9CB0C9] leading-relaxed">{t(activeLeg.brief, lang)}</p>

              <div className="mt-5 space-y-2.5 text-xs">
                <div className="rounded-xl bg-[#040B14]/75 border border-white/5 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-[#9CB0C9] inline-flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-[#D4A253]" /> {t(UI_COPY.route.coordinates, lang)}
                  </span>
                  <span className="font-mono-tech text-[#F4F1EA]">{activeLeg.coordinates}</span>
                </div>
                <div className="rounded-xl bg-[#040B14]/75 border border-white/5 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-[#9CB0C9] inline-flex items-center gap-1.5">
                    <Waves className="w-3.5 h-3.5 text-[#D4A253]" /> {t(UI_COPY.route.windSystem, lang)}
                  </span>
                  <span className="text-[#F4F1EA] text-right">{t(activeLeg.windSystem, lang)}</span>
                </div>
                <div className="rounded-xl bg-[#040B14]/75 border border-white/5 px-3.5 py-2.5 flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-[#9CB0C9] inline-flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-[#E85D2A]" /> {t(UI_COPY.route.seaState, lang)}
                  </span>
                  <span className="text-[#F4F1EA] text-right">{t(activeLeg.seaState, lang)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  const prevIdx = (activeLeg.id - 2 + ROUTE_LEGS.length) % ROUTE_LEGS.length;
                  seekChapter(ROUTE_LEGS[prevIdx]);
                }}
                className="text-xs font-mono-tech text-[#9CB0C9] hover:text-[#F0C97E] cursor-pointer"
              >
                {t(UI_COPY.route.prevSector, lang)}
              </button>
              <button
                type="button"
                onClick={() => {
                  const nextIdx = activeLeg.id % ROUTE_LEGS.length;
                  seekChapter(ROUTE_LEGS[nextIdx]);
                }}
                className="text-xs font-mono-tech text-[#D4A253] hover:text-[#F0C97E] font-semibold cursor-pointer"
              >
                {t(UI_COPY.route.nextSector, lang)}
              </button>
            </div>
          </div>
        </div>

        {/* Dual-Era GGR Rules: Pre-1988 Hull Design + Strictly 1968 Technology Only */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch rounded-3xl overflow-hidden bg-[#081424] border border-[#D4A253]/25">
          <div className="lg:col-span-5 relative min-h-[280px]">
            <img
              src="/images/art/sextant-chartroom.webp"
              alt="Brass marine sextant, dividers, chronometer and paper chart inside classic wooden yacht chartroom"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#081424] hidden lg:block" />
            <div className="absolute bottom-4 left-4 px-3 py-1.5 rounded-full bg-[#040B14]/88 border border-[#D4A253]/45 backdrop-blur-md">
              <span className="font-mono-tech text-[11px] text-[#F0C97E]">
                {t(UI_COPY.route.rulesBadge, lang)}
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-center space-y-5">
            <div>
              <div className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-[0.18em] text-[#D4A253]">
                <Radio className="w-4 h-4" />
                {t(UI_COPY.route.rulesEyebrow, lang)}
              </div>
              <h3 className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA]">
                {t(UI_COPY.route.rulesHeadline, lang)}
              </h3>
              <p className="mt-2 text-sm text-[#9CB0C9] leading-relaxed">
                {t(UI_COPY.route.rulesSubtitle, lang)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TECH_RULES.map((rule, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl bg-[#040B14]/75 border border-white/10 p-4 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-mono-tech text-[11px] uppercase tracking-wider text-[#F0C97E] font-semibold">
                      {t(rule.category, lang)}
                    </div>
                    <span className="font-mono-tech text-[9px] px-2 py-0.5 rounded-full bg-[#D4A253]/15 border border-[#D4A253]/35 text-[#D4A253]">
                      {t(rule.eraTag, lang)}
                    </span>
                  </div>
                  <p className="text-xs text-[#F4F1EA]/90 leading-snug">
                    <span className="text-[#D4A253] font-semibold">{t(UI_COPY.route.allowed, lang)}</span>{' '}
                    {t(rule.allowed, lang)}
                  </p>
                  <p className="text-[11px] text-[#9CB0C9] leading-snug">
                    <span className="text-[#E85D2A] font-semibold">{t(UI_COPY.route.banned, lang)}</span>{' '}
                    {t(rule.banned, lang)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
