import { BarChart3, Clock, Globe2, TrendingUp } from 'lucide-react';

export function MediaImpactSection() {
  return (
    <section className="relative py-20 sm:py-24 bg-[#060F1C] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs tracking-[0.2em] uppercase text-[#D4A253] mb-3">
              <TrendingUp className="w-4 h-4" />
              Proven Global Media Economics
            </div>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[#F4F1EA] leading-[1.06]">
              Why Brands Back the Golden Globe:
              <br />
              <span className="italic text-[#F0C97E]">Multi-Year Narrative vs. Fleeting Ad Spend</span>
            </h2>
          </div>

          <p className="text-sm text-[#9CB0C9] max-w-md leading-relaxed">
            The 2018 Golden Globe Race alone generated <strong className="text-[#F4F1EA]">$185M in PR value</strong>{' '}
            and reached <strong className="text-[#F4F1EA]">45M users on Facebook</strong>—because audiences stay hooked
            on a human story spanning years of refit and 250+ days at sea.
          </p>
        </div>

        {/* 4 Impact Proof Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: BarChart3,
              metric: '$185M',
              label: 'Verified GGR PR Value',
              detail: 'Documented media equivalency from the 2018 edition across international broadcast, print & digital.',
            },
            {
              icon: Globe2,
              metric: '45M+',
              label: 'Social Audience Reach',
              detail: '45 million users reached on Facebook alone, amplified by film-gate dispatches and live tracker maps.',
            },
            {
              icon: Clock,
              metric: '250+ Days',
              label: 'Continuous Ocean Broadcast',
              detail: 'Compare 250 days of solo high-drama news coverage against a single 90-minute stadium fixture.',
            },
            {
              icon: TrendingUp,
              metric: '2026–2031',
              label: 'Multi-Year Content Runway',
              detail: 'Boat search, 2027 Spanish refit, Fireside Chats, VIP start/finish hospitality & post-race keynotes.',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.label}
                className="rounded-3xl bg-[#081424] border border-white/10 p-6 space-y-3 hover:border-[#D4A253]/40 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-[#D4A253]/12 border border-[#D4A253]/30 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-[#D4A253]" />
                </div>
                <div className="font-display text-4xl font-semibold text-[#F0C97E] leading-none">
                  {card.metric}
                </div>
                <div className="text-sm font-semibold text-[#F4F1EA]">{card.label}</div>
                <p className="text-xs text-[#9CB0C9] leading-relaxed">{card.detail}</p>
              </div>
            );
          })}
        </div>

        {/* Multi-Year Campaign Timeline Comparison */}
        <div className="rounded-3xl bg-[#040B14] border border-[#D4A253]/25 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
              From Refit Hangar to Finish Line: 4-Phase Story Engine
            </h3>
            <span className="font-mono-tech text-xs text-[#D4A253]">INCLUDED IN ODYSSEY PARTNER</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[
              {
                phase: 'PHASE 01 · 2026–2027',
                title: 'Acquisition & Spanish Refit',
                copy: 'Monthly refit video diaries, bare-hull commissioning, sponsor paint reveal & engineering case studies.',
                bar: '100%',
              },
              {
                phase: 'PHASE 02 · 2028–2030',
                title: 'Fireside Chats & Sea Trials',
                copy: 'Corporate speaking keynotes, ocean trials in Biscay & UK, product testing, and pre-start PR momentum.',
                bar: '100%',
              },
              {
                phase: 'PHASE 03 · SEP 2030–MAY 2031',
                title: '250+ Days Non-Stop Race',
                copy: 'VIP start hospitality, monthly satellite updates, Cape Town & Hobart film drops, and Cape Horn global coverage.',
                bar: '100%',
              },
              {
                phase: 'PHASE 04 · 2031+',
                title: 'Triumphant Return & Legacy',
                copy: 'Finish-line hospitality lounge, documentary archive, school philanthropy tour, and executive leadership series.',
                bar: '100%',
              },
            ].map((p) => (
              <div key={p.phase} className="rounded-2xl bg-[#081424]/90 border border-white/10 p-4 space-y-2.5">
                <div className="font-mono-tech text-[10px] tracking-[0.16em] text-[#E85D2A]">{p.phase}</div>
                <div className="font-display text-xl font-semibold text-[#F4F1EA]">{p.title}</div>
                <p className="text-xs text-[#9CB0C9] leading-relaxed">{p.copy}</p>
                <div className="h-1 w-full rounded-full bg-[#0E1E33] overflow-hidden pt-0">
                  <div className="h-full bg-gradient-to-r from-[#D4A253] to-[#E85D2A]" style={{ width: p.bar }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
