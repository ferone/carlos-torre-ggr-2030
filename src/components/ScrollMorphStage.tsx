import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { attachFilm, type Playhead } from '../lib/filmStream';
import { ArrowDown, Maximize, Pause, Play, RotateCcw, X } from 'lucide-react';
import { copy, type Lang } from '../lib/i18n';
import type { YachtModelId } from '../lib/yacht/types';

import { CHAPTERS as chapters } from '../lib/yacht/timeline';
const posters = [2, 9, 15, 20, 27, 33];
export const models = ['cape-george-36', 'endurance-35'] as const;
export const modelName = (id: YachtModelId) => (id === models[0] ? 'Cape George 36' : 'Endurance 35');
// Vercel caches the public movie files for a day. Keep each release's
// posters and the streams they stand in for on the same cache key.
export function filmUrl(id: YachtModelId, suffix: string) {
  return '/video/assembly-' + (id === models[0] ? 'george' : 'endurance') + suffix + '?v=uhd30-1';
}
type Props = { lang: Lang; model: YachtModelId; select: (id: YachtModelId) => void };
export function ModelButtons({ model, select, lang }: Props) {
  const t = copy(lang);
  return (
    <div
      className="model-tabs"
      role="group"
      aria-label={t('Yacht design', 'Diseño de barco', 'Ontzi eredua')}
    >
      {models.map((m) => (
        <button key={m} aria-pressed={model === m} onClick={() => select(m)}>
          {modelName(m)}
        </button>
      ))}
    </div>
  );
}
const formats = [
  ['-small', '576p'],
  ['', '1080p'],
  ['-4k', '4K'],
] as const;
type Quality = (typeof formats)[number][0];
function useFilmStream(lang: Lang, model: YachtModelId) {
  const video = useRef<HTMLVideoElement>(null);
  const [quality, change] = useState<Quality>(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    return matchMedia('(max-width: 800px)').matches || connection?.saveData ? '-small' : '';
  });
  const pending = useRef<Playhead | null>(null);
  const stream = filmUrl(model, quality + '.mp4');
  const selector = (
    <select
      className="film-quality"
      aria-label={copy(lang)('Film resolution', 'Resolución del vídeo', 'Bideoaren bereizmena')}
      value={quality}
      onChange={(e) => {
        const v = video.current;
        if (v && !pending.current) pending.current = { time: v.currentTime, playing: !v.paused };
        change(e.target.value as Quality);
      }}
    >
      {formats.map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
  function restore() {
    const resume = pending.current;
    pending.current = null;
    const v = video.current;
    if (v && resume) {
      v.currentTime = resume.time;
      if (resume.playing) void v.play().catch(() => {});
      else v.pause();
      return true;
    }
    return false;
  }
  return { video, stream, selector, restore, pending };
}
export function FilmDialog({ lang, model, close }: { lang: Lang; model: YachtModelId; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { video, stream, selector, restore } = useFilmStream(lang, model);
  const t = copy(lang);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      className="film-dialog"
      ref={ref}
      aria-label={modelName(model)}
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) ref.current?.close();
      }}
    >
      <button
        className="close"
        aria-label={t('Close', 'Cerrar', 'Itxi')}
        onClick={() => ref.current?.close()}
      >
        <X />
      </button>
      {selector}
      <video
        src={stream}
        ref={video}
        onLoadedMetadata={restore}
        aria-label={modelName(model) + ' · 3D'}
        autoPlay
        muted
        controls
        playsInline
        poster={filmUrl(model, '-33.webp')}
      />
    </dialog>
  );
}

export function ScrollMorphStage({ model, select, lang }: Props) {
  const t = copy(lang);
  const container = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const { video, stream, selector, restore, pending } = useFilmStream(lang, model);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [unavailable, fail] = useState(false);
  const [loading, setLoading] = useState(true);
  const [buffering, setBuffering] = useState(false);
  const [inRange, inView] = useState(false);
  const [resident, load] = useState<YachtModelId | null>(null);
  // Release the decoder and any in-flight video ranges when the user has
  // moved on to the 3D studio. Restore a manual seek on returning.
  const attached = inRange && resident === model;
  const [manual, setManual] = useState(false);
  const [scrub, setScrub] = useState(
    () =>
      matchMedia('(min-width: 900px) and (min-height: 660px) and (prefers-reduced-motion: no-preference)')
        .matches,
  );
  useEffect(() => {
    // The shared model can also change in the live studio below.
    setLoading(true);
    fail(false);
    setPlaying(false);
    setTime(0);
    setManual(false);
  }, [model]);
  useEffect(() => {
    fail(false);
    setLoading(true);
  }, [stream]);
  const chapter = chapters.reduce<number>((acc, start, i) => (time >= start ? i : acc), 0);
  const poster = filmUrl(model, '-' + posters[chapter] + '.webp');
  const titles = [
    t('Lines & hull', 'Líneas y casco', 'Lerroak eta kroskoa'),
    t('Below deck', 'Bajo cubierta', 'Bizkar azpia'),
    t('Deck & cabin', 'Cubierta y cabina', 'Bizkarra eta kabina'),
    t('Steering', 'Gobierno', 'Gobernua'),
    t('Rig & sails', 'Aparejo y velas', 'Aparailua eta belak'),
    t('Sea trials', 'Pruebas de mar', 'Itsas probak'),
  ];
  useEffect(() => {
    const mq = matchMedia(
      '(min-width: 900px) and (min-height: 660px) and (prefers-reduced-motion: no-preference)',
    );
    const update = () => setScrub(mq.matches);
    update();
    mq.addEventListener('change', update);
    const observer = new IntersectionObserver(
      ([entry]) => {
        inView(entry.isIntersecting);
        if (!entry.isIntersecting && video.current) {
          video.current.pause();
          if (video.current.readyState) setTime(video.current.currentTime);
          setPlaying(false);
          setLoading(true);
        }
      },
      // A shared studio link opens just below the sticky section. Observe the
      // picture, excluding the fixed header and the trailing chapter controls.
      { rootMargin: '-64px 0px 240px' },
    );
    observer.observe(stage.current!);
    return () => {
      observer.disconnect();
      mq.removeEventListener('change', update);
    };
  }, []);
  // Passing the film on a navigation jump, or changing the design in the
  // studio, should not start downloading another movie in the background.
  useEffect(() => {
    if (!inRange || attached) return;
    const timer = setTimeout(() => load(model), 180);
    return () => clearTimeout(timer);
  }, [inRange, model, attached]);
  useLayoutEffect(() => {
    const element = video.current;
    if (!element || !attached || unavailable) return;
    return attachFilm(element, stream, (state) => {
      pending.current ??= state;
    });
  }, [attached, stream, unavailable, video, pending]);
  // A slow byte-range response should never leave the old chapter on
  // screen. Use its successor's high-resolution still until decoding catches up.
  useEffect(() => {
    const clip = video.current;
    setBuffering(false);
    if (!clip || !attached || unavailable) return;
    let timer: number | undefined;
    function waiting() {
      if (timer !== undefined) return;
      timer = window.setTimeout(() => setBuffering(true), 170);
    }
    function resume() {
      if (clip?.seeking || (clip && clip.readyState < 2)) return;
      clearTimeout(timer);
      timer = undefined;
      setBuffering(false);
    }
    clip.addEventListener('seeking', waiting);
    clip.addEventListener('waiting', waiting);
    clip.addEventListener('canplay', resume);
    clip.addEventListener('playing', resume);
    clip.addEventListener('seeked', resume);
    return () => {
      clearTimeout(timer);
      clip.removeEventListener('seeking', waiting);
      clip.removeEventListener('waiting', waiting);
      clip.removeEventListener('canplay', resume);
      clip.removeEventListener('playing', resume);
      clip.removeEventListener('seeked', resume);
    };
  }, [attached, stream, unavailable, video]);
  useEffect(() => {
    if (!scrub || manual || !inRange || !attached) return;
    const section = container.current!;
    const clip = video.current;
    let frame = 0,
      desired = 0,
      firstMiss = 0,
      remote: number | undefined;
    function sync() {
      if (!clip || !clip.readyState) return;
      if (Math.abs(clip.currentTime - desired) < 0.045) {
        if (!clip.seeking && clip.readyState >= 2) setBuffering(false);
        return;
      }
      const ranges = clip.buffered;
      for (let i = 0; i < ranges.length; i++) {
        if (ranges.start(i) <= desired && ranges.end(i) >= desired) {
          firstMiss = 0;
          if (!clip.seeking) clip.currentTime = desired;
          return;
        }
      }
      // Scrolling can cross several unbuffered chapters in a single gesture.
      // Collapse fast flings but keep a long continuous scroll moving. Give
      // an outstanding bounded range time to complete before requesting another.
      const chunked = clip.dataset.delivery === 'ranges';
      if (chunked && clip.seeking && Math.abs(clip.currentTime - desired) < 0.6) return;
      firstMiss ||= performance.now();
      const elapsed = performance.now() - firstMiss;
      clearTimeout(remote);
      remote = window.setTimeout(
        () => {
          firstMiss = 0;
          if (Math.abs(clip.currentTime - desired) >= 0.045) clip.currentTime = desired;
        },
        chunked ? Math.max(0, Math.min(125, 360 - elapsed)) : 120,
      );
    }
    function seek() {
      frame = 0;
      clearTimeout(remote);
      const rect = section.getBoundingClientRect();
      const fraction = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - innerHeight)));
      // Start on the chapter still. An immediate two-second seek used to
      // cancel the initial progressive download on slower connections.
      desired = rect.top < -2 ? 2 + 32.94 * fraction : 0;
      sync();
      setTime(desired);
    }
    function request() {
      if (!frame) frame = requestAnimationFrame(seek);
    }
    seek();
    clip?.addEventListener('seeked', sync);
    clip?.addEventListener('loadedmetadata', seek);
    addEventListener('scroll', request, { passive: true });
    addEventListener('resize', request);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(remote);
      clip?.removeEventListener('seeked', sync);
      clip?.removeEventListener('loadedmetadata', seek);
      removeEventListener('scroll', request);
      removeEventListener('resize', request);
    };
  }, [scrub, manual, inRange, model, attached, stream, video]);

  function jump(at: number) {
    if (!attached) load(model);
    setManual(true);
    setBuffering(false);
    setTime(at);
    if (video.current) {
      video.current.pause();
      video.current.currentTime = at;
    }
  }
  function toggle() {
    const v = video.current;
    if (!v) return;
    setManual(true);
    if (playing) v.pause();
    else {
      if (v.ended || v.currentTime > 34.8) v.currentTime = 0;
      void v.play().catch((e) => {
        if (e.name !== 'AbortError') fail(true);
      });
    }
  }
  return (
    <section ref={container} className={'build-area ' + (scrub ? 'scrub' : '')} id="boat-build">
      <div className="build-sticky">
        <div className="wrap">
          <div className="split-heading">
            <div>
              <div className="eyebrow">
                <i />
                {t('The two candidates', 'Los dos candidatos', 'Bi hautagaiak')}
              </div>
              <h2>
                {t('From the keel', 'De la quilla', 'Gilatik')}{' '}
                <em>{t('to open water', 'al océano', 'itsas zabalera')}</em>
              </h2>
            </div>
            <ModelButtons lang={lang} model={model} select={select} />
          </div>
          <div ref={stage} className="film-stage">
            <div aria-hidden className={'film-edge' + (chapter === 5 ? ' at-sea' : '')} />
            {selector}
            {(unavailable || loading || buffering || !attached || (!manual && !playing && time === 0)) && (
              <img loading="lazy" fetchPriority="low" src={poster} alt={titles[chapter]} />
            )}
            {!unavailable && attached && (
              <video
                ref={video}
                key={model}
                data-file={stream}
                onLoadedMetadata={(event) => {
                  if (!restore() && manual) event.currentTarget.currentTime = time;
                }}
                muted
                playsInline
                preload="auto"
                aria-label={modelName(model) + ' · 3D'}
                onLoadedData={() => setLoading(false)}
                onError={(e) => {
                  if (e.currentTarget.error && e.currentTarget.dataset.delivery === 'native') fail(true);
                }}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onTimeUpdate={(e) => {
                  // A load() on detach also dispatches timeupdate at zero.
                  if ((manual || !scrub) && e.currentTarget.readyState) setTime(e.currentTarget.currentTime);
                }}
              />
            )}
            <span className="film-title" aria-busy={attached && !unavailable && (loading || buffering)}>
              0{chapter + 1} &nbsp; / &nbsp; {titles[chapter]}
            </span>
            {!unavailable && (
              <div className="playbar">
                <button
                  onClick={toggle}
                  disabled={!attached}
                  aria-label={
                    playing ? t('Pause', 'Pausar', 'Gelditu') : t('Play', 'Reproducir', 'Erreproduzitu')
                  }
                >
                  {playing ? <Pause /> : time >= 34.8 ? <RotateCcw /> : <Play fill="currentColor" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="35"
                  step=".05"
                  value={time}
                  onChange={(e) => jump(+e.target.value)}
                  aria-label={t('Film time', 'Tiempo', 'Denbora')}
                />
                <span>00:{String(Math.floor(time)).padStart(2, '0')} / 00:35</span>
                <button
                  aria-label={t('Fullscreen', 'Pantalla completa', 'Pantaila osoa')}
                  onClick={() => {
                    const v = video.current;
                    if (v) {
                      v.controls = true;
                      v.onfullscreenchange = () => {
                        v.controls = !!document.fullscreenElement;
                      };
                      if (!playing) toggle();
                      if (v.requestFullscreen)
                        void v.requestFullscreen().catch(() => {
                          v.controls = false;
                        });
                      else
                        (
                          v as HTMLVideoElement & { webkitEnterFullscreen?: () => void }
                        ).webkitEnterFullscreen?.();
                    }
                  }}
                >
                  <Maximize />
                </button>
              </div>
            )}
          </div>
          <div className="chapters">
            {titles.map((title, i) => (
              <button
                key={title}
                aria-pressed={chapter === i}
                onClick={() => jump(chapters[i] + (i === 0 ? 2 : 1.75))}
              >
                <span>0{i + 1}</span> {title}
              </button>
            ))}
          </div>
          <div className="film-caption">
            <span>
              {t(
                'Illustrative assembly · Yacht selection pending',
                'Montaje ilustrativo · Elección pendiente',
                'Muntaketa irudikatua · Ontzia aukeratzeke',
              )}
            </span>
            {scrub && manual && (
              <button
                onClick={() => {
                  video.current?.pause();
                  setManual(false);
                }}
              >
                {t('Resume scroll', 'Volver al desplazamiento', 'Jarraitu korritzen')}
              </button>
            )}
            <a className="text-link" href="#yacht-studio">
              {t('Open 3D studio', 'Abrir estudio 3D', 'Ireki 3D estudioa')} <ArrowDown size={16} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
