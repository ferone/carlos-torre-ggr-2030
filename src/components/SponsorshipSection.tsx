import { useState } from 'react';
import {
  Anchor,
  Award,
  Check,
  Compass,
  Crown,
  Film,
  Landmark,
  HeartHandshake,
  Mic,
  Sailboat,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  BUDGET_COVERS,
  CAMPAIGN_META,
  FUNDING_COMPOSITION,
  FUNDING_PLAN,
  NAUTICAL_MILE_MILESTONES,
  NAUTICAL_MILE_TIER_LABEL,
  ODYSSEY_BENEFITS,
  SUPPORTING_TIERS,
  TITLE_AMOUNT_LABEL,
  TITLE_TIER_LABEL,
  formatEur,
  numberWord,
  shareOfTotal,
} from '../data/campaignData';

interface SponsorshipSectionProps {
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
  brandName,
  onBrandNameChange,
  sponsorLogoDataUrl,
  onUploadLogoClick,
  onOpenInquiry,
}: SponsorshipSectionProps) {
  const [nmPledge, setNmPledge] = useState(250);
  const displayBrand = brandName.trim() || 'YOUR BRAND';
  const pledgeEur = nmPledge * 10;

  const yearsWord = numberWord(FUNDING_PLAN.years);
  const titlePositionsWord = numberWord(FUNDING_PLAN.titlePositions);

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
            Sponsorship Architecture · {titlePositionsWord} Exclusive Title Partner
          </div>
          <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-[#F4F1EA] leading-[1.05]">
            Co-Author a Modern-Day
            <br />
            <span className="italic text-[#F0C97E]">Solo Ocean Epic</span>
          </h2>
          <p className="text-sm sm:text-base text-[#9CB0C9] leading-relaxed">
            Weave your brand into every chapter of Carlos Torre’s multi-year Golden Globe Race campaign—from buying
            the boat and refitting it in Spain, through seasons of sea trials, to Cape Horn and home.
          </p>
        </div>

        {/* Campaign Budget: total, composition and what it pays for (all figures from FUNDING_PLAN) */}
        <div className="rounded-3xl bg-[#081424] border border-[#D4A253]/30 p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs uppercase tracking-[0.18em] text-[#D4A253]">
              <Landmark className="w-4 h-4" />
              Campaign Budget · {yearsWord}-year campaign
            </div>
            <div>
              <div className="font-display text-5xl sm:text-6xl font-semibold text-[#F4F1EA]">
                {formatEur(FUNDING_PLAN.totalEur)}
              </div>
              <p className="mt-2 text-sm text-[#9CB0C9] leading-relaxed max-w-xl">
                Funds {yearsWord} years of full-time work on the campaign: buying a pre-1988 yacht, preparing boat and
                skipper for {CAMPAIGN_META.totalMiles.toLocaleString('en-US')} solo, non-stop miles, and getting both
                to the finish.
              </p>
            </div>

            <div className="space-y-3">
              <div
                className="flex h-3 w-full overflow-hidden rounded-full bg-[#040B14] border border-white/10"
                role="img"
                aria-label={FUNDING_COMPOSITION.map(
                  (part) => `${part.label}: ${shareOfTotal(part.amountEur)}%`
                ).join(', ')}
              >
                {FUNDING_COMPOSITION.map((part) => (
                  <div
                    key={part.id}
                    className="h-full border-r border-[#040B14] last:border-r-0"
                    style={{ width: `${shareOfTotal(part.amountEur)}%`, backgroundColor: part.color }}
                  />
                ))}
              </div>
              <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3">
                {FUNDING_COMPOSITION.map((part) => (
                  <li
                    key={part.id}
                    className="rounded-2xl bg-[#040B14]/85 border border-white/10 px-3.5 py-2.5 sm:py-3.5 flex items-center justify-between gap-3 sm:flex-col sm:items-start sm:justify-start sm:gap-1"
                  >
                    <div className="min-w-0 space-y-0.5 sm:space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: part.color }} />
                        <span className="font-mono-tech text-[10px] uppercase tracking-[0.14em] text-[#9CB0C9]">
                          {shareOfTotal(part.amountEur)}%
                        </span>
                      </div>
                      <div className="text-sm font-semibold text-[#F4F1EA]">{part.label}</div>
                    </div>
                    <div className="font-mono-tech text-[11px] text-[#D4A253] text-right sm:text-left shrink-0">
                      {part.detail}
                    </div>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-[#9CB0C9] leading-relaxed">
                Official suppliers, supporting partners and nautical-mile pledges come on top of this figure
                and add to the reserve for unplanned costs.
              </p>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#040B14]/85 border border-white/10 p-6 space-y-4">
            <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#E85D2A]">
              What the budget covers
            </div>
            <ul className="space-y-3">
              {BUDGET_COVERS.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#F4F1EA]/90 leading-relaxed">
                  <Check className="w-4 h-4 text-[#D4A253] shrink-0 mt-1" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Flagship Hero Card: The "Odyssey Partner" */}
        <div className="relative rounded-[32px] overflow-hidden bg-gradient-to-br from-[#0D1E35] via-[#081424] to-[#040B14] border border-[#D4A253]/50 shadow-[0_30px_100px_rgba(212,162,83,0.12)] p-6 sm:p-10 lg:p-12">
          {/* Corner glow */}
          <div className="absolute -top-28 -right-28 w-80 h-80 rounded-full bg-[#D4A253]/12 blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pb-10 border-b border-white/10">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#D4A253] text-[#040B14] font-mono-tech text-[11px] font-bold tracking-wider uppercase">
                <Crown className="w-3.5 h-3.5" />
                Exclusive Title Sponsorship · Only {FUNDING_PLAN.titlePositions} Available
              </div>
              <h3 className="font-display text-4xl sm:text-5xl font-semibold text-[#F4F1EA]">
                The “Odyssey Partner”
              </h3>
              <p className="text-sm sm:text-base text-[#9CB0C9] leading-relaxed max-w-2xl">
                A single, all-encompassing partnership that names Carlos’s campaign and places your brand at the heart
                of the story from refit hangar to Les Sables-d’Olonne finish line.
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
                      Official GGR Leaderboard &amp; Boat Name Preview
                    </div>
                    <div className="mt-0.5 font-display text-xl sm:text-2xl text-[#F0C97E] truncate">
                      {displayBrand} – Carlos Torre – Golden Globe Race
                    </div>
                  </div>
                </div>
                <input
                  type="text"
                  maxLength={22}
                  value={brandName}
                  onChange={(e) => onBrandNameChange(e.target.value)}
                  placeholder="Type your brand..."
                  aria-label="Preview your brand name as Odyssey Partner"
                  className="sm:w-44 shrink-0 px-4 py-3 rounded-2xl bg-[#040B14] border border-white/15 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#F4F1EA] focus:outline-none focus:border-[#D4A253]"
                />
              </div>
              {onUploadLogoClick && (
                <button
                  type="button"
                  onClick={onUploadLogoClick}
                  className="text-xs font-mono-tech text-[#D4A253] hover:text-[#F0C97E] underline cursor-pointer"
                >
                  {sponsorLogoDataUrl
                    ? 'Edit or resize your logo on the 3D yacht →'
                    : 'Upload your company logo to preview it on the 3D hull & mainsail →'}
                </button>
              )}
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-[#040B14]/85 border border-[#D4A253]/30 p-6 space-y-4">
              <div>
                <div className="font-mono-tech text-[11px] uppercase tracking-[0.18em] text-[#D4A253]">
                  Title Investment Package
                </div>
                <div className="mt-1 font-display text-4xl sm:text-5xl font-semibold text-[#F4F1EA]">
                  {TITLE_AMOUNT_LABEL}
                </div>
                <p className="mt-2 text-xs text-[#F0C97E]">
                  {shareOfTotal(FUNDING_PLAN.titleMinEur)}% of the {formatEur(FUNDING_PLAN.totalEur, 'short')}{' '}
                  {yearsWord}-year campaign budget.
                </p>
                <p className="mt-2 text-xs text-[#9CB0C9] leading-relaxed">
                  Plus mandatory GGR Sponsor Supplement fee of <strong className="text-[#F4F1EA]">AU$14,000</strong>{' '}
                  (or <strong className="text-[#F4F1EA]">AU$22,000</strong> if paid late).
                </p>
              </div>

              <button
                type="button"
                onClick={() => onOpenInquiry(TITLE_TIER_LABEL)}
                className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-gradient-to-r from-[#D4A253] to-[#C08935] text-[#040B14] font-semibold text-sm sm:text-base hover:from-[#F0C97E] hover:to-[#D4A253] transition-all shadow-[0_0_32px_rgba(212,162,83,0.3)] cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                Request Exclusive Title Dossier
              </button>
            </div>
          </div>

          {/* 7 Exclusive Asset Pillars */}
          <div className="relative z-10 pt-8">
            <div className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#D4A253] mb-5">
              7 Exclusive Assets &amp; Activation Rights Included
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
                        0{idx + 1} · Pillar
                      </span>
                    </div>
                    <h4 className="font-display text-2xl font-semibold text-[#F4F1EA]">{benefit.title}</h4>
                    <div className="text-xs font-medium text-[#F0C97E]">{benefit.subtitle}</div>
                    <p className="text-xs text-[#9CB0C9] leading-relaxed">{benefit.detail}</p>
                    <div className="pt-1 font-mono-tech text-[10px] text-[#D4A253]/90">{benefit.highlight}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Supporting Tiers Portfolio */}
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <div className="font-mono-tech text-xs uppercase tracking-[0.2em] text-[#D4A253]">
                Partner Portfolio
              </div>
              <h3 className="mt-1 font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA]">
                Principal, Sail, Supplier &amp; Supporting Partners
              </h3>
            </div>
            <span className="text-xs text-[#9CB0C9]">Category exclusivity available for technical suppliers</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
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
                      {tier.badge}
                    </span>
                  </div>
                  <div>
                    <h4 className="font-display text-3xl xl:text-[28px] font-semibold text-[#F4F1EA]">{tier.name}</h4>
                    <div className="mt-1 font-mono-tech text-xs text-[#D4A253]">{tier.allocation}</div>
                    {tier.availability && (
                      <div className="mt-1 font-mono-tech text-[10px] uppercase tracking-[0.16em] text-[#9CB0C9]">
                        {tier.availability}
                      </div>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[#9CB0C9] leading-relaxed">{tier.summary}</p>
                  <ul className="space-y-2 pt-1">
                    {tier.deliverables.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-xs text-[#F4F1EA]/90">
                        <Check className="w-4 h-4 text-[#D4A253] shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onOpenInquiry(tier.inquiryLabel)}
                  className="w-full py-3 rounded-xl border border-[#D4A253]/40 text-sm font-semibold text-[#F0C97E] hover:bg-[#D4A253] hover:text-[#040B14] transition-colors cursor-pointer"
                >
                  Select {tier.name}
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
              Grassroots &amp; Patron Support · Fund the 2027 Spanish Refit
            </div>
            <h3 className="font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA]">
              Sponsor a Nautical Mile of the Voyage
            </h3>
            <p className="text-sm text-[#9CB0C9]">
              Every mile backed funds critical safety gear, Dacron ocean sails, and windvane engineering ahead of the
              2027 refit deadline.
            </p>

            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs font-mono-tech">
                <span className="text-[#9CB0C9]">DISTANCE BACKED:</span>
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
              Equipment Milestone Unlocked
            </div>
            <div className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
              {activeMilestone.unlocks}
            </div>
            <p className="text-xs text-[#9CB0C9]">
              Your name is inscribed on the permanent chartroom bulkhead plaque carried 30,000 miles around Cape Horn.
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenInquiry(`${NAUTICAL_MILE_TIER_LABEL} — ${nmPledge} NM (€${pledgeEur.toLocaleString('en-US')})`)
              }
              className="w-full py-3 rounded-xl bg-[#D4A253] text-[#040B14] font-semibold text-sm hover:bg-[#F0C97E] transition-colors cursor-pointer"
            >
              Back {nmPledge} Nautical Miles
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
