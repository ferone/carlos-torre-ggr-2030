import { useEffect, useState } from 'react';
import {
  Anchor,
  Compass,
  Expand,
  ExternalLink,
  Globe2,
  Instagram,
  Quote,
  X,
  Youtube,
} from 'lucide-react';
import { CAMPAIGN_META, SKIPPER_TIMELINE } from '../data/campaignData';
import { t, UI_COPY, type Lang, type LocalizedText } from '../lib/i18n';

interface SkipperSectionProps {
  lang: Lang;
}

interface SkipperPhoto {
  src: string;
  alt: string;
  caption: LocalizedText;
}

const SKIPPER_PHOTOS: SkipperPhoto[] = [
  {
    src: '/images/carlos/carlos-helm.jpg',
    alt: 'Carlos Torre at the helm in offshore lifejacket',
    caption: {
      es: 'Carlos Torre al timón — 43.500+ millas oceánicas y travesías de altura',
      eu: 'Carlos Torre leman — 43.500+ ozeano-milia eta zeharkaldiak',
      en: 'Carlos Torre at the wheel — 43,500+ NM ocean & passage experience',
    },
  },
  {
    src: '/images/carlos/carlos-fjord.jpg',
    alt: 'Carlos Torre in Arctic Svalbard fjords',
    caption: {
      es: 'Expediciones en altas latitudes por Svalbard y los fiordos noruegos',
      eu: 'Latitude altuetako espedizioak Svalbard eta Norvegiako fiordoetan',
      en: 'High-latitude Svalbard & Norwegian fjord expeditions',
    },
  },
  {
    src: '/images/carlos/carlos-tiller.jpg',
    alt: 'Carlos Torre sailing offshore with wooden tiller',
    caption: {
      es: 'Navegación tradicional con caña de madera en mar abierto',
      eu: 'Ohiko egurrezko lemarekin itsas zabalean nabigatzen',
      en: 'Traditional wooden tiller seamanship in open ocean swells',
    },
  },
  {
    src: '/images/carlos/carlos-arctic-lookout.jpg',
    alt: 'Carlos Torre scanning pack ice with binoculars aboard Arctic expedition yacht',
    caption: {
      es: 'Primer oficial en el velero polar Qilak vigilando hielo en el Mar de Barents',
      eu: 'Lehen ofiziala Qilak espedizio-ontzian Barentseko izotza zaintzen',
      en: 'First mate aboard Qilak scanning sea ice across the Barents Sea',
    },
  },
];

export function SkipperSection({ lang }: SkipperSectionProps) {
  const [lightboxPhoto, setLightboxPhoto] = useState<SkipperPhoto | null>(null);

  useEffect(() => {
    if (!lightboxPhoto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxPhoto(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxPhoto]);

  return (
    <section id="skipper" className="relative py-20 sm:py-28 bg-[#040B14] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Top Skipper Bio Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Authentic Portrait + Expedition Mosaic with Click-to-Expand Lightbox */}
          <div className="lg:col-span-6 grid grid-cols-12 gap-3.5">
            <button
              type="button"
              onClick={() => setLightboxPhoto(SKIPPER_PHOTOS[0])}
              className="col-span-7 group relative rounded-3xl overflow-hidden border border-[#D4A253]/30 aspect-[4/4.3] shadow-2xl text-left cursor-pointer"
            >
              <img
                src={SKIPPER_PHOTOS[0].src}
                alt={SKIPPER_PHOTOS[0].alt}
                className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#040B14]/85 via-transparent to-transparent" />
              <div className="absolute top-3 right-3 p-2 rounded-full bg-[#040B14]/70 border border-white/15 opacity-0 group-hover:opacity-100 transition-opacity">
                <Expand className="w-3.5 h-3.5 text-[#F0C97E]" />
              </div>
              <div className="absolute bottom-4 left-4 right-4">
                <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#F0C97E]">
                  {t(UI_COPY.skipper.badgePhoto, lang)}
                </div>
                <div className="font-display text-2xl font-semibold text-[#F4F1EA]">
                  {CAMPAIGN_META.skipperName}
                </div>
              </div>
            </button>

            <div className="col-span-5 flex flex-col gap-3.5">
              <button
                type="button"
                onClick={() => setLightboxPhoto(SKIPPER_PHOTOS[1])}
                className="group relative rounded-2xl overflow-hidden border border-white/10 flex-1 min-h-[145px] cursor-pointer"
              >
                <img
                  src={SKIPPER_PHOTOS[1].src}
                  alt={SKIPPER_PHOTOS[1].alt}
                  className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-[#040B14]/70 border border-white/15 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Expand className="w-3 h-3 text-[#F0C97E]" />
                </div>
              </button>
              <button
                type="button"
                onClick={() => setLightboxPhoto(SKIPPER_PHOTOS[2])}
                className="group relative rounded-2xl overflow-hidden border border-white/10 flex-1 min-h-[145px] cursor-pointer"
              >
                <img
                  src={SKIPPER_PHOTOS[2].src}
                  alt={SKIPPER_PHOTOS[2].alt}
                  className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-[#040B14]/70 border border-white/15 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Expand className="w-3 h-3 text-[#F0C97E]" />
                </div>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setLightboxPhoto(SKIPPER_PHOTOS[3])}
              className="col-span-12 group relative rounded-3xl overflow-hidden border border-white/10 aspect-[16/8.2] text-left cursor-pointer"
            >
              <img
                src={SKIPPER_PHOTOS[3].src}
                alt={SKIPPER_PHOTOS[3].alt}
                className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#040B14]/85 via-transparent to-transparent" />
              <div className="absolute top-3 right-3 p-2 rounded-full bg-[#040B14]/70 border border-white/15 opacity-0 group-hover:opacity-100 transition-opacity">
                <Expand className="w-3.5 h-3.5 text-[#F0C97E]" />
              </div>
              <div className="absolute bottom-3.5 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-tech text-[11px] text-[#F4F1EA]">
                  {t(UI_COPY.skipper.qilakCaption, lang)}
                </span>
                <span className="font-mono-tech text-[11px] px-2.5 py-0.5 rounded-full bg-[#D4A253]/20 border border-[#D4A253]/40 text-[#F0C97E]">
                  {CAMPAIGN_META.status}
                </span>
              </div>
            </button>
          </div>

          {/* Right Narrative Column */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <div className="inline-flex items-center gap-2 font-mono-tech text-xs tracking-[0.2em] uppercase text-[#D4A253] mb-3">
                <Anchor className="w-4 h-4" />
                {t(UI_COPY.skipper.eyebrow, lang)}
              </div>
              <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[#F4F1EA] leading-[1.06]">
                {t(UI_COPY.skipper.headline1, lang)}
                <br />
                <span className="italic text-[#F0C97E]">{t(UI_COPY.skipper.headline2, lang)}</span>
              </h2>
            </div>

            {/* Verified Sea-Time Metrics */}
            <div className="grid grid-cols-3 gap-3">
              {UI_COPY.skipper.metrics.map((m) => (
                <div key={m.val} className="rounded-2xl bg-[#081424] border border-[#D4A253]/25 p-3.5">
                  <div className="font-display text-2xl sm:text-3xl font-semibold text-[#F0C97E]">{m.val}</div>
                  <div className="mt-1 text-[11px] text-[#9CB0C9]">{t(m, lang)}</div>
                </div>
              ))}
            </div>

            <p className="text-sm sm:text-base text-[#9CB0C9] leading-relaxed">
              {t(UI_COPY.skipper.bioParagraph, lang)}
            </p>

            {/* Official Skipper Quotes */}
            <div className="rounded-2xl bg-[#081424]/90 border-l-4 border-[#D4A253] p-5 space-y-3">
              <div className="flex items-start gap-3">
                <Quote className="w-5 h-5 text-[#D4A253] shrink-0 mt-0.5" />
                <blockquote className="font-display text-xl sm:text-2xl italic text-[#F4F1EA] leading-snug">
                  {t(UI_COPY.skipper.quote1, lang)}
                </blockquote>
              </div>
              <p className="text-xs sm:text-sm text-[#9CB0C9] pl-8">
                {t(UI_COPY.skipper.quote2, lang)}
              </p>
            </div>

            {/* Verified External Links */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={CAMPAIGN_META.ggrProfileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#081424] border border-[#D4A253]/40 text-xs sm:text-sm font-medium text-[#F0C97E] hover:bg-[#D4A253] hover:text-[#040B14] transition-colors"
              >
                <Globe2 className="w-4 h-4" />
                {t(UI_COPY.skipper.profileLink, lang)}
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={CAMPAIGN_META.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#081424] border border-white/15 text-xs sm:text-sm text-[#F4F1EA] hover:border-[#D4A253] transition-colors"
              >
                <Instagram className="w-4 h-4 text-[#D4A253]" />
                @carlosgoldenglobe
              </a>
              <a
                href={CAMPAIGN_META.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#081424] border border-white/15 text-xs sm:text-sm text-[#F4F1EA] hover:border-[#E85D2A] transition-colors"
              >
                <Youtube className="w-4 h-4 text-[#E85D2A]" />
                YouTube
              </a>
            </div>
          </div>
        </div>

        {/* Campaign Timeline & Road to 2030 */}
        <div className="rounded-3xl bg-[#081424]/90 border border-white/10 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-[0.18em] text-[#D4A253]">
              <Compass className="w-4 h-4" />
              {t(UI_COPY.skipper.roadmapTitle, lang)}
            </div>
            <span className="font-mono-tech text-xs text-[#F0C97E]">{t(UI_COPY.skipper.roadmapBadge, lang)}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {SKIPPER_TIMELINE.map((item, idx) => (
              <div
                key={item.period}
                className={`rounded-2xl p-4 border transition-colors ${
                  idx >= 3
                    ? 'bg-[#0E1E33]/90 border-[#D4A253]/35'
                    : 'bg-[#040B14]/70 border-white/10'
                }`}
              >
                <div className="font-mono-tech text-[11px] font-semibold text-[#F0C97E]">{item.period}</div>
                <h3 className="mt-1.5 font-display text-xl font-semibold text-[#F4F1EA] leading-snug">
                  {t(item.title, lang)}
                </h3>
                <p className="mt-2 text-xs text-[#9CB0C9] leading-relaxed">{t(item.detail, lang)}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Expedition Photo Lightbox Modal */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-[110] bg-[#02060D]/92 backdrop-blur-xl flex items-center justify-center p-4 sm:p-8 no-print"
          onClick={() => setLightboxPhoto(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-w-4xl w-full rounded-3xl overflow-hidden bg-[#081424] border border-[#D4A253]/40 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              className="absolute top-4 right-4 z-10 p-2 rounded-full bg-[#040B14]/80 border border-white/15 text-[#F4F1EA] hover:border-[#D4A253] cursor-pointer"
              aria-label="Close photo viewer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={lightboxPhoto.src}
              alt={lightboxPhoto.alt}
              className="w-full max-h-[75vh] object-contain bg-[#040B14]"
            />
            <div className="p-4 sm:p-5 border-t border-white/10 flex items-center justify-between gap-4">
              <p className="text-sm text-[#F4F1EA]">{t(lightboxPhoto.caption, lang)}</p>
              <span className="font-mono-tech text-xs text-[#D4A253] shrink-0">Carlos Torre · GGR 2030</span>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
