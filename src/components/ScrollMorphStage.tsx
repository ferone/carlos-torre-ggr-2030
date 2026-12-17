import { useEffect, useRef, useState } from 'react';
import { ArrowDown, Maximize, Pause, Play, RotateCcw, X } from 'lucide-react';
import { copy, type Lang } from '../lib/i18n';
import type { YachtModelId } from '../lib/yacht/types';

import { CHAPTERS as chapters } from '../lib/yacht/timeline';
const posters = [2, 9, 15, 20, 27, 33];
export const models = ['cape-george-36', 'endurance-35'] as const;
export const modelName = (id: YachtModelId) => (id === models[0] ? 'Cape George 36' : 'Endurance 35');
export const filmUrl = (id: YachtModelId) => '/video/assembly-' + (id === models[0] ? 'george' : 'endurance');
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
export function FilmDialog({ lang, model, close }: { lang: Lang; model: YachtModelId; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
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
      <video
        src={filmUrl(model) + '.mp4'}
        aria-label={modelName(model) + ' · 3D'}
        autoPlay
        muted
        controls
        playsInline
        poster={filmUrl(model) + '-33.webp'}
      />
    </dialog>
  );
}

export function ScrollMorphStage({ model, select, lang }: Props) {
  const t = copy(lang);
  const container = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [unavailable, fail] = useState(false);
  const [loading, setLoading] = useState(true);
  const [inRange, load] = useState(false);
  const [manual, setManual] = useState(false);
  const [scrub, setScrub] = useState(
    () =>
      matchMedia('(min-width: 900px) and (min-height: 660px) and (prefers-reduced-motion: no-preference)')
        .matches,
  );
  const src = filmUrl(model);
  const chapter = chapters.reduce<number>((acc, start, i) => (time >= start ? i : acc), 0);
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
        if (entry.isIntersecting) load(true);
        else video.current?.pause();
      },
      { rootMargin: '360px' },
    );
    observer.observe(container.current!);
    return () => {
      observer.disconnect();
      mq.removeEventListener('change', update);
    };
  }, []);
  useEffect(() => {
    if (!scrub || manual || !inRange) return;
    const section = container.current!;
    const clip = video.current;
    let frame = 0,
      desired = 0;
    function seek() {
      frame = 0;
      const rect = section.getBoundingClientRect();
      desired = 2 + 32.94 * Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - innerHeight)));
      if (clip && clip.readyState > 0 && !clip.seeking && Math.abs(clip.currentTime - desired) > 0.04)
        clip.currentTime = desired;
      setTime(desired);
    }
    function sync() {
      if (clip && Math.abs(clip.currentTime - desired) > 0.05) clip.currentTime = desired;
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
      clip?.removeEventListener('seeked', sync);
      clip?.removeEventListener('loadedmetadata', seek);
      removeEventListener('scroll', request);
      removeEventListener('resize', request);
    };
  }, [scrub, manual, inRange, model]);

  function jump(at: number) {
    setManual(true);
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
            <ModelButtons
              lang={lang}
              model={model}
              select={(id) => {
                if (id === model) return;
                select(id);
                setLoading(true);
                fail(false);
                setPlaying(false);
                setTime(0);
                setManual(false);
              }}
            />
          </div>
          <div className="film-stage">
            {(unavailable || loading || !inRange) && (
              <img loading="lazy" src={src + '-' + posters[chapter] + '.webp'} alt={titles[chapter]} />
            )}
            {!unavailable && inRange && (
              <video
                ref={video}
                key={src}
                muted
                playsInline
                preload="auto"
                aria-label={modelName(model) + ' · 3D'}
                onLoadedData={(e) => {
                  setLoading(false);
                  if (!scrub && !manual && e.currentTarget.currentTime === 0) e.currentTarget.currentTime = 2;
                }}
                onError={(e) => {
                  if (e.currentTarget.error) fail(true);
                }}
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onTimeUpdate={(e) => {
                  if (manual || !scrub) setTime(e.currentTarget.currentTime);
                }}
              >
                <source media="(max-width: 800px)" src={src + '-small.mp4'} type="video/mp4" />
                <source src={src + '.mp4'} type="video/mp4" />
              </video>
            )}
            <span className="film-title">
              0{chapter + 1} &nbsp; / &nbsp; {titles[chapter]}
            </span>
            {!unavailable && (
              <div className="playbar">
                <button
                  onClick={toggle}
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
