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
  Wallet,
} from 'lucide-react';
import {
  BUDGET_COVERS,
  FUNDING_PLAN,
  FUNDING_SHARES,
  formatEur,
  NAUTICAL_MILE_MILESTONES,
  ODYSSEY_BENEFITS,
  SUPPORTING_TIERS,
  type FundingShare,
  type SupportingTier,
} from '../data/campaignData';
import {
  NAUTICAL_MILE_INQUIRY_TIER,
  TITLE_INQUIRY_TIER,
  type InquiryTierId,
} from '../data/inquiryTiers';
import { t, UI_COPY, type Lang } from '../lib/i18n';

interface SponsorshipSectionProps {
  lang: Lang;
  brandName: string;
  onBrandNameChange: (name: string) => void;
  sponsorLogoDataUrl?: string | null;
  onUploadLogoClick?: () => void;
  onOpenInquiry: (tierId: InquiryTierId, detail?: string) => void;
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

const TIER_BADGE_STYLES: Record<SupportingTier['accent'], string> = {
  brass: 'bg-[#D4A253]/15 border-[#D4A253]/40 text-[#F0C97E]',
  chalk: 'bg-[#F4F1EA]/10 border-[#F4F1EA]/35 text-[#F4F1EA]',
  flare: 'bg-[#E85D2A]/15 border-[#E85D2A]/40 text-[#E85D2A]',
  mist: 'bg-white/5 border-white/15 text-[#9CB0C9]',
};

// Fills of the funding bar. Each block also prints its share and the list
// below names it, so the colour is never the only way to tell the parts apart.
const FUNDING_SHARE_FILLS: Record<FundingShare['id'], string> = {
  title: 'bg-[#D4A253]',
  principal: 'bg-[#9CB0C9]',
  sail: 'bg-[#F4F1EA]',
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

  // Any part of the total that the three shares do not cover stays visible as an empty track.
  const unassignedEur = Math.max(
    0,
    FUNDING_PLAN.totalEur - FUNDING_SHARES.reduce((sum, share) => sum + share.eur, 0)
  );
  const fundingSummary = FUNDING_SHARES.map(
    (share) => `${t(share.label, lang)}: ${t(share.amount, lang)} (${t(share.share, lang)})`
  ).join(' · ');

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
                  {t(UI_COPY.sponsorship.investmentRange, lang)}
                </div>
                <p className="mt-2.5 text-xs text-[#9CB0C9] leading-relaxed">
                  {t(UI_COPY.sponsorship.investmentNote, lang)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onOpenInquiry(TITLE_INQUIRY_TIER.id)}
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

        {/* Campaign budget: the total, who funds it, and what it pays for */}
        <div className="rounded-3xl bg-[#081424] border border-white/10 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-[0.18em] text-[#D4A253]">
              <Wallet className="w-4 h-4" />
              {t(UI_COPY.sponsorship.budget.eyebrow, lang)}
            </div>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <div className="font-display text-5xl sm:text-6xl font-semibold text-[#F4F1EA] leading-none">
                {t(UI_COPY.sponsorship.budget.total, lang)}
              </div>
              <div className="font-mono-tech text-xs uppercase tracking-[0.16em] text-[#F0C97E]">
                {t(UI_COPY.sponsorship.budget.duration, lang)}
              </div>
            </div>

            <div className="space-y-3">
              <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#9CB0C9]">
                {t(UI_COPY.sponsorship.budget.fundingHeading, lang)}
              </div>
              <div role="img" aria-label={fundingSummary} className="flex h-7 gap-0.5">
                {FUNDING_SHARES.map((share) => (
                  <div
                    key={share.id}
                    title={`${t(share.label, lang)}: ${t(share.amount, lang)} (${t(share.share, lang)})`}
                    style={{ flex: `${share.eur} 1 0%` }}
                    className={`min-w-0 rounded flex items-center px-2 font-mono-tech text-[11px] font-semibold text-[#040B14] ${FUNDING_SHARE_FILLS[share.id]}`}
                  >
                    {t(share.share, lang)}
                  </div>
                ))}
                {unassignedEur > 0 && (
                  <div
                    style={{ flex: `${unassignedEur} 1 0%` }}
                    className="min-w-0 rounded border border-dashed border-white/20"
                  />
                )}
              </div>
              <ul className="space-y-2">
                {FUNDING_SHARES.map((share) => (
                  <li key={share.id} className="flex items-baseline justify-between gap-4 text-xs sm:text-sm">
                    <span className="flex items-baseline gap-2.5 min-w-0 text-[#F4F1EA]">
                      <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${FUNDING_SHARE_FILLS[share.id]}`} />
                      {t(share.label, lang)}
                    </span>
                    <span className="font-mono-tech text-[#F4F1EA] whitespace-nowrap">{t(share.amount, lang)}</span>
                  </li>
                ))}
                <li className="flex items-baseline justify-between gap-4 pt-2 border-t border-white/10 text-xs sm:text-sm">
                  <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#9CB0C9]">
                    {t(UI_COPY.sponsorship.budget.totalLabel, lang)}
                  </span>
                  <span className="font-mono-tech font-semibold text-[#F0C97E] whitespace-nowrap">
                    {t(UI_COPY.sponsorship.budget.total, lang)}
                  </span>
                </li>
              </ul>
            </div>

            <p className="text-xs text-[#9CB0C9] leading-relaxed">{t(UI_COPY.sponsorship.budget.topUpNote, lang)}</p>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#040B14]/85 border border-white/10 p-6 space-y-4">
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#E85D2A]">
              {t(UI_COPY.sponsorship.budget.coversHeading, lang)}
            </div>
            <ul className="space-y-3">
              {BUDGET_COVERS.map((item) => (
                <li key={item.en} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#F4F1EA]/90 leading-relaxed">
                  <Check className="w-4 h-4 text-[#D4A253] shrink-0 mt-0.5" />
                  <span>{t(item, lang)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Supporting Co-Anchor, Sail, Basque Cluster & Cultural Tiers */}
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

          {/* Four cards: one column on a phone, two by two on a tablet, four across on a wide desktop */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
            {SUPPORTING_TIERS.map((tier) => (
              <div
                key={tier.id}
                className="rounded-3xl bg-[#081424] border border-white/10 p-6 flex flex-col justify-between gap-6 hover:border-[#D4A253]/40 transition-colors"
              >
                <div className="space-y-4">
                  <span
                    className={`inline-block font-mono-tech text-[10px] uppercase tracking-[0.16em] px-2.5 py-1 rounded-full border ${TIER_BADGE_STYLES[tier.accent]}`}
                  >
                    {t(tier.badge, lang)}
                  </span>
                  <h4 className="font-display text-3xl xl:text-[26px] font-semibold text-[#F4F1EA] leading-tight">
                    {t(tier.name, lang)}
                  </h4>
                  <div className="rounded-2xl bg-[#040B14]/85 border border-white/10 px-4 py-3 space-y-1">
                    {tier.price && (
                      <div className="font-display text-3xl xl:text-[26px] font-semibold text-[#F0C97E] leading-tight">
                        {t(tier.price, lang)}
                      </div>
                    )}
                    <div className="font-mono-tech text-xs text-[#D4A253]">{t(tier.terms, lang)}</div>
                    {tier.availability && (
                      <div className="font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#9CB0C9]">
                        {t(tier.availability, lang)}
                      </div>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm xl:text-xs text-[#9CB0C9] leading-relaxed">{t(tier.summary, lang)}</p>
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
                  onClick={() => onOpenInquiry(tier.id)}
                  className="w-full py-3 px-3 rounded-xl border border-[#D4A253]/40 text-sm font-semibold text-[#F0C97E] hover:bg-[#D4A253] hover:text-[#040B14] transition-colors cursor-pointer"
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
                  {nmPledge} NM ({formatEur(pledgeEur, lang)})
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
                <span>25 NM ({formatEur(250, lang)})</span>
                <span>250 NM ({formatEur(2500, lang)})</span>
                <span>500 NM ({formatEur(5000, lang)})</span>
                <span>{formatEur(1000, lang).slice(1)} NM ({formatEur(10000, lang)})</span>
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
                  NAUTICAL_MILE_INQUIRY_TIER.id,
                  `${nmPledge} NM (€${pledgeEur.toLocaleString('en-US')})`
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
