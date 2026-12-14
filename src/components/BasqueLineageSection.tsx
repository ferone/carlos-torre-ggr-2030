import { useState } from 'react';
import { Anchor, Compass, Landmark, Milestone, Ship, Waves } from 'lucide-react';
import { BASQUE_LINEAGE, type LineageChapter } from '../data/campaignData';
import { t, UI_COPY, type Lang } from '../lib/i18n';

interface BasqueLineageSectionProps {
  lang: Lang;
}

export function BasqueLineageSection({ lang }: BasqueLineageSectionProps) {
  const [selectedId, setSelectedId] = useState<LineageChapter['id']>('ugarte');
  const active = BASQUE_LINEAGE.find((c) => c.id === selectedId) || BASQUE_LINEAGE[1];

  return (
    <section
      id="lineage"
      className="relative py-20 sm:py-28 bg-[#050E1B] border-t border-white/10 overflow-hidden"
    >
      {/* Subtle Basque heraldic tri-tone top atmospheric glow */}
      <div className="h-[2px] w-full absolute top-0 inset-x-0 bg-gradient-to-r from-[#9B1B30] via-[#F4F1EA]/70 to-[#157A4B] opacity-75" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#081424] border border-[#D4A253]/35">
              <span className="flex items-center gap-1" aria-hidden="true">
                <span className="w-2 h-2 rounded-full bg-[#9B1B30]" />
                <span className="w-2 h-2 rounded-full bg-[#F4F1EA]" />
                <span className="w-2 h-2 rounded-full bg-[#157A4B]" />
              </span>
              <span className="font-mono-tech text-[11px] tracking-[0.18em] uppercase text-[#F0C97E]">
                {t(UI_COPY.lineage.eyebrow, lang)}
              </span>
            </div>

            <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#F4F1EA] leading-[1.04]">
              {t(UI_COPY.lineage.headline1, lang)}
              <br />
              <span className="italic text-[#F0C97E]">{t(UI_COPY.lineage.headline2, lang)}</span>
            </h2>
          </div>

          <p className="text-sm sm:text-base text-[#9CB0C9] max-w-xl leading-relaxed">
            {t(UI_COPY.lineage.subtitle, lang)}
          </p>
        </div>

        {/* 3-Chapter Interactive Visual Triptych */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {BASQUE_LINEAGE.map((chapter) => {
            const isActive = chapter.id === active.id;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => setSelectedId(chapter.id)}
                className={`group text-left rounded-3xl overflow-hidden border transition-all duration-300 flex flex-col cursor-pointer ${
                  isActive
                    ? 'bg-[#0B1D36] border-[#D4A253] shadow-[0_24px_70px_rgba(212,162,83,0.18)] -translate-y-0.5'
                    : 'bg-[#081424]/85 border-white/10 hover:border-[#D4A253]/45'
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#040B14]">
                  <img
                    src={chapter.image}
                    alt={`${chapter.sailor} — ${chapter.vessel}`}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#081424] via-[#081424]/25 to-transparent" />

                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-[10px] tracking-[0.16em] uppercase px-2.5 py-1 rounded-full bg-[#040B14]/85 border border-white/15 text-[#F0C97E]">
                      {chapter.eraCode}
                    </span>
                    <span
                      className="w-2.5 h-2.5 rounded-full ring-2 ring-[#040B14]"
                      style={{ backgroundColor: chapter.accentHex }}
                    />
                  </div>

                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                    <div>
                      <div className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA] leading-none">
                        {chapter.sailor}
                      </div>
                      <div className="mt-1 font-mono-tech text-[11px] text-[#D4A253] truncate">
                        {chapter.vessel}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-display text-2xl font-semibold text-[#F0C97E] leading-none">
                        {chapter.keyStat.val}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#F4F1EA]">{t(chapter.headline, lang)}</div>
                    <p className="mt-1.5 text-xs text-[#9CB0C9] leading-relaxed line-clamp-3">
                      {t(chapter.raceOrExpedition, lang)}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-white/10 flex items-center justify-between gap-2 text-[11px] font-mono-tech">
                    <span className="text-[#9CB0C9] truncate">{t(chapter.origin, lang)}</span>
                    <span className={`whitespace-nowrap shrink-0 ${isActive ? 'text-[#F0C97E] font-semibold' : 'text-[#D4A253]'}`}>
                      {chapter.years}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Active Chapter Deep-Dive Briefing Panel */}
        <div className="rounded-[28px] bg-gradient-to-br from-[#0B1D36]/95 via-[#081424] to-[#040B14] border border-[#D4A253]/35 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-white/10 aspect-[16/10]">
            <img
              src={active.image}
              alt={`${active.sailor} — ${active.vessel}`}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#040B14]/85 via-transparent to-transparent" />
            <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between gap-2">
              <div>
                <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#F0C97E]">
                  {active.eraCode}
                </div>
                <div className="font-display text-2xl font-semibold text-[#F4F1EA]">{active.sailor}</div>
              </div>
              <span className="px-3 py-1 rounded-full bg-[#040B14]/85 border border-[#D4A253]/40 font-mono-tech text-xs text-[#F0C97E]">
                {active.keyStat.val}
              </span>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <div>
              <div className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#E85D2A]">
                <Milestone className="w-4 h-4" />
                {t(active.keyStat.label, lang)}
              </div>
              <h3 className="mt-1.5 font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA]">
                {t(active.headline, lang)}
              </h3>
              <p className="mt-3 text-sm sm:text-base text-[#9CB0C9] leading-relaxed">
                {t(active.narrative, lang)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#040B14]/80 border border-white/10 p-3.5 space-y-1">
                <div className="font-mono-tech text-[10px] text-[#D4A253] flex items-center gap-1.5">
                  <Ship className="w-3.5 h-3.5" /> {t(UI_COPY.lineage.labels.vessel, lang)}
                </div>
                <div className="font-semibold text-[#F4F1EA]">{active.vessel}</div>
              </div>

              <div className="rounded-xl bg-[#040B14]/80 border border-white/10 p-3.5 space-y-1">
                <div className="font-mono-tech text-[10px] text-[#D4A253] flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" /> {t(UI_COPY.lineage.labels.navigation, lang)}
                </div>
                <div className="text-[#F4F1EA]/90">{t(active.navigationStandard, lang)}</div>
              </div>

              <div className="rounded-xl bg-[#040B14]/80 border border-white/10 p-3.5 space-y-1">
                <div className="font-mono-tech text-[10px] text-[#D4A253] flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5" /> {t(UI_COPY.lineage.labels.backing, lang)}
                </div>
                <div className="text-[#F4F1EA]/90">{t(active.institutionalBacking, lang)}</div>
              </div>

              <div className="rounded-xl bg-[#040B14]/80 border border-white/10 p-3.5 space-y-1">
                <div className="font-mono-tech text-[10px] text-[#D4A253] flex items-center gap-1.5">
                  <Anchor className="w-3.5 h-3.5" /> {t(UI_COPY.lineage.labels.legacy, lang)}
                </div>
                <div className="text-[#F4F1EA]/90">{t(active.culturalLegacy, lang)}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Shared Port & Itsasmuseum Civic Proof Banner */}
        <div className="rounded-2xl bg-[#081424]/95 border border-[#157A4B]/45 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 max-w-3xl">
            <div className="inline-flex items-center gap-2 font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#4ADE80]">
              <Waves className="w-4 h-4" />
              {t(UI_COPY.lineage.sharedPortCallout.title, lang)}
            </div>
            <p className="text-xs sm:text-sm text-[#9CB0C9] leading-relaxed">
              {t(UI_COPY.lineage.sharedPortCallout.body, lang)}
            </p>
          </div>
          <div className="lg:max-w-sm rounded-xl bg-[#040B14] border border-[#D4A253]/35 p-4 shrink-0">
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#F0C97E] mb-1">
              Itsasmuseum Bilbao · 1993 → 2030
            </div>
            <p className="text-xs text-[#F4F1EA]/90 leading-relaxed">
              {t(UI_COPY.lineage.sharedPortCallout.civicProof, lang)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
