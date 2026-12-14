import { useState } from 'react';
import {
  Anchor,
  Award,
  Check,
  Compass,
  Crown,
  Film,
  HeartHandshake,
  Landmark,
  Mic,
  Sailboat,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  NAUTICAL_MILE_MILESTONES,
  ODYSSEY_BENEFITS,
  SUPPORTING_TIERS,
} from '../data/campaignData';
import { t, UI_COPY, type Lang } from '../lib/i18n';

interface SponsorshipSectionProps {
  lang: Lang;
  brandName: string;
  onBrandNameChange: (name: string) => void;
  sponsorLogoDataUrl?: string | null;
  onUploadLogoClick?: () => void;
  onOpenInquiry: (tierName: string) => void;
}

const BENEFIT_ICONS: Record<string, typeof Award> = {
  Award,
  Sailboat,
  Film,
  Compass,
  Mic,
  ShieldCheck,
  HeartHandshake,
};

export function SponsorshipSection({
  lang,
  brandName,
  onBrandNameChange,
  sponsorLogoDataUrl,
  onUploadLogoClick,
  onOpenInquiry,
}: SponsorshipSectionProps) {
  const [nmPledge, setNmPledge] = useState(250);
  const displayBrand = brandName.trim() || 'MINNEHAHA EUSKADI';
  const pledgeEur = nmPledge * 10;

  const activeMilestone =
    [...NAUTICAL_MILE_MILESTONES].reverse().find((m) => nmPledge >= m.nm) ||
    NAUTICAL_MILE_MILESTONES[0];

  return (
    <section id="sponsorship" className="relative py-20 sm:py-28 bg-[#040B14] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#D4A253]/15 border border-[#D4A253]/40 font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F0C97E]">
            <Crown className="w-4 h-4 text-[#D4A253]" />
            {t(UI_COPY.sponsorship.eyebrow, lang)}
          </div>
          <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#F4F1EA] leading-[1.05]">
            {t(UI_COPY.sponsorship.headline1, lang)}
            <br />
            <span className="italic text-[#F0C97E]">{t(UI_COPY.sponsorship.headline2, lang)}</span>
          </h2>
          <p className="text-sm sm:text-base text-[#9CB0C9] leading-relaxed">
            {t(UI_COPY.sponsorship.subtitle, lang)}
          </p>
        </div>

        {/* Flagship Hero Card: Alianza Euskadi Odyssey */}
        <div className="relative rounded-[32px] overflow-hidden bg-gradient-to-br from-[#0D1E35] via-[#081424] to-[#040B14] border border-[#D4A253]/50 shadow-[0_30px_100px_rgba(212,162,83,0.12)] p-6 sm:p-10 lg:p-12">
          <div className="absolute -top-28 -right-28 w-80 h-80 rounded-full bg-[#D4A253]/12 blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-10 border-b border-white/10">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4A253] text-[#040B14] font-mono-tech text-[11px] font-bold tracking-wider uppercase">
                <Crown className="w-3.5 h-3.5" />
                {t(UI_COPY.sponsorship.flagshipBadge, lang)}
              </div>
              <h3 className="font-display text-3xl sm:text-5xl font-semibold text-[#F4F1EA]">
                {t(UI_COPY.sponsorship.flagshipTitle, lang)}
              </h3>
              <p className="text-sm sm:text-base text-[#9CB0C9] leading-relaxed max-w-2xl">
                {t(UI_COPY.sponsorship.flagshipDesc, lang)}
              </p>

              {/* Interactive Campaign Identity Previewer */}
              <div className="pt-2 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center min-w-0">
                <div className="flex-1 min-w-0 rounded-2xl bg-[#040B14]/85 border border-[#D4A253]/35 px-4 py-3 flex items-center gap-3">
                  {sponsorLogoDataUrl && (
                    <img
                      src={sponsorLogoDataUrl}
                      alt="Sponsor emblem"
                      className="w-9 h-9 object-contain rounded-lg bg-white/10 p-1 shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#9CB0C9]">
                      {t(UI_COPY.sponsorship.previewLabel, lang)}
                    </div>
                    <div className="mt-0.5 font-display text-xl sm:text-2xl text-[#F0C97E] truncate">
                      {displayBrand} – Carlos Torre – GGR 2030
                    </div>
                  </div>
                </div>
                <input
                  type="text"
                  maxLength={24}
                  value={brandName}
                  onChange={(e) => onBrandNameChange(e.target.value)}
                  placeholder="MINNEHAHA EUSKADI"
                  aria-label="Preview campaign title"
                  className="sm:w-48 shrink-0 px-4 py-3 rounded-2xl bg-[#040B14] border border-white/15 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#F4F1EA] focus:outline-none focus:border-[#D4A253]"
                />
              </div>
              {onUploadLogoClick && (
                <button
                  type="button"
                  onClick={onUploadLogoClick}
                  className="text-xs font-mono-tech text-[#D4A253] hover:text-[#F0C97E] underline cursor-pointer"
                >
                  {t(UI_COPY.sponsorship.edit3dLink, lang)}
                </button>
              )}

              {/* 1992-93 Precedent Callout */}
              <div className="mt-4 rounded-2xl bg-[#040B14]/85 border border-[#157A4B]/45 p-4 flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#157A4B]/20 border border-[#157A4B]/45 flex items-center justify-center shrink-0 mt-0.5">
                  <Landmark className="w-4 h-4 text-[#4ADE80]" />
                </div>
                <div className="space-y-1">
                  <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#4ADE80]">
                    {t(UI_COPY.sponsorship.precedentCard.eyebrow, lang)}
                  </div>
                  <div className="font-display text-xl font-semibold text-[#F4F1EA]">
                    {t(UI_COPY.sponsorship.precedentCard.title, lang)}
                  </div>
                  <p className="text-xs text-[#9CB0C9] leading-relaxed">
                    {t(UI_COPY.sponsorship.precedentCard.body, lang)}
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-[#040B14]/85 border border-[#D4A253]/30 p-6 space-y-4">
              <div>
                <div className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#D4A253]">
                  {t(UI_COPY.sponsorship.investmentTitle, lang)}
                </div>
                <div className="mt-1 font-display text-4xl sm:text-5xl font-semibold text-[#F4F1EA]">
                  {UI_COPY.sponsorship.investmentRange}
                </div>
                <p className="mt-2.5 text-xs text-[#9CB0C9] leading-relaxed">
                  {t(UI_COPY.sponsorship.investmentNote, lang)}
                </p>
              </div>

              <button
                type="button"
                onClick={() =>
                  onOpenInquiry(`${t(UI_COPY.sponsorship.flagshipTitle, lang)} (€150k–€250k+)`)
                }
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-[#D4A253] to-[#C08935] text-[#040B14] font-semibold text-sm sm:text-base hover:from-[#F0C97E] hover:to-[#D4A253] transition-all shadow-[0_0_32px_rgba(212,162,83,0.3)] cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {t(UI_COPY.sponsorship.requestDossierBtn, lang)}
              </button>
            </div>
          </div>

          {/* 7 Institutional Asset Pillars */}
          <div className="relative z-10 pt-8">
            <div className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#D4A253] mb-5">
              {t(UI_COPY.sponsorship.pillarsHeading, lang)}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {ODYSSEY_BENEFITS.map((benefit, idx) => {
                const Icon = BENEFIT_ICONS[benefit.icon] || Award;
                return (
                  <div
                    key={benefit.id}
                    className={`rounded-2xl bg-[#040B14]/75 border border-white/10 p-5 space-y-2.5 hover:border-[#D4A253]/45 transition-colors ${
                      idx === 6 ? 'md:col-span-2 lg:col-span-1' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-9 h-9 rounded-xl bg-[#D4A253]/12 border border-[#D4A253]/30 flex items-center justify-center">
                        <Icon className="w-4 h-4 text-[#D4A253]" />
                      </div>
                      <span className="font-mono-tech text-[10px] text-[#E85D2A] uppercase tracking-wider">
                        0{idx + 1} · EUSKADI
                      </span>
                    </div>
                    <h4 className="font-display text-2xl font-semibold text-[#F4F1EA]">
                      {t(benefit.title, lang)}
                    </h4>
                    <div className="text-xs font-medium text-[#F0C97E]">{t(benefit.subtitle, lang)}</div>
                    <p className="text-xs text-[#9CB0C9] leading-relaxed">{t(benefit.detail, lang)}</p>
                    <div className="pt-1 font-mono-tech text-[10px] text-[#D4A253]/90">
                      {t(benefit.highlight, lang)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Supporting Co-Anchor & Basque Cluster Tiers */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#D4A253]">
                {t(UI_COPY.sponsorship.portfolioEyebrow, lang)}
              </div>
              <h3 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA]">
                {t(UI_COPY.sponsorship.portfolioTitle, lang)}
              </h3>
            </div>
            <span className="text-xs text-[#9CB0C9]">{t(UI_COPY.sponsorship.portfolioNote, lang)}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {SUPPORTING_TIERS.map((tier) => (
              <div
                key={tier.id}
                className="rounded-3xl bg-[#081424] border border-white/10 p-6 sm:p-7 flex flex-col justify-between space-y-6 hover:border-[#D4A253]/40 transition-colors"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono-tech text-[10px] uppercase tracking-[0.16em] px-2.5 py-1 rounded-full border ${
                        tier.accent === 'brass'
                          ? 'bg-[#D4A253]/15 border-[#D4A253]/40 text-[#F0C97E]'
                          : tier.accent === 'flare'
                          ? 'bg-[#E85D2A]/15 border-[#E85D2A]/40 text-[#E85D2A]'
                          : 'bg-white/5 border-white/15 text-[#9CB0C9]'
                      }`}
                    >
                      {t(tier.badge, lang)}
                    </span>
                  </div>
                  <div>
                    <h4 className="font-display text-3xl font-semibold text-[#F4F1EA]">
                      {t(tier.name, lang)}
                    </h4>
                    <div className="mt-1 font-mono-tech text-xs text-[#D4A253]">
                      {t(tier.allocation, lang)}
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-[#9CB0C9] leading-relaxed">{t(tier.summary, lang)}</p>
                  <ul className="space-y-2 pt-1">
                    {tier.deliverables.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-[#F4F1EA]/90">
                        <Check className="w-4 h-4 text-[#D4A253] shrink-0 mt-0.5" />
                        <span>{t(item, lang)}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenInquiry(`${t(tier.name, lang)} (${t(tier.allocation, lang)})`)}
                  className="w-full py-3 rounded-xl border border-[#D4A253]/40 text-sm font-semibold text-[#F0C97E] hover:bg-[#D4A253] hover:text-[#040B14] transition-colors cursor-pointer"
                >
                  {t(tier.name, lang)}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive "Sponsor a Nautical Mile" Campaign Pledge Bar */}
        <div className="rounded-3xl bg-[#081424] border border-[#D4A253]/30 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-[0.18em] text-[#D4A253]">
              <Anchor className="w-4 h-4" />
              {t(UI_COPY.sponsorship.patronEyebrow, lang)}
            </div>
            <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA]">
              {t(UI_COPY.sponsorship.patronTitle, lang)}
            </h3>
            <p className="text-sm text-[#9CB0C9]">{t(UI_COPY.sponsorship.patronDesc, lang)}</p>

            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs font-mono-tech">
                <span className="text-[#9CB0C9]">{t(UI_COPY.sponsorship.distanceBacked, lang)}</span>
                <span className="text-[#F0C97E] font-semibold">
                  {nmPledge} NM (€{pledgeEur.toLocaleString('en-US')})
                </span>
              </div>
              <input
                type="range"
                min={25}
                max={1000}
                step={25}
                value={nmPledge}
                onChange={(e) => setNmPledge(Number(e.target.value))}
                aria-label="Select nautical miles to sponsor"
                className="w-full accent-[#D4A253] h-2 cursor-pointer bg-[#040B14] rounded-lg"
              />
              <div className="flex justify-between font-mono-tech text-[10px] text-[#9CB0C9]">
                <span>25 NM (€250)</span>
                <span>250 NM (€2,500)</span>
                <span>500 NM (€5,000)</span>
                <span>1,000 NM (€10,000)</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#040B14]/85 border border-white/10 p-6 space-y-4">
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#E85D2A]">
              {t(UI_COPY.sponsorship.milestoneUnlocked, lang)}
            </div>
            <div className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
              {t(activeMilestone.unlocks, lang)}
            </div>
            <p className="text-xs text-[#9CB0C9]">{t(UI_COPY.sponsorship.plaqueNote, lang)}</p>
            <button
              type="button"
              onClick={() =>
                onOpenInquiry(
                  `${t(UI_COPY.sponsorship.patronTitle, lang)} — ${nmPledge} NM (€${pledgeEur.toLocaleString('en-US')})`
                )
              }
              className="w-full py-3 rounded-xl bg-[#D4A253] text-[#040B14] font-semibold text-sm hover:bg-[#F0C97E] transition-colors cursor-pointer"
            >
              {t(UI_COPY.sponsorship.backMilesBtn, lang)} ({nmPledge} NM)
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
