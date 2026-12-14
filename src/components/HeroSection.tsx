import { useEffect, useState } from 'react';
import { ArrowDown, Award, Compass, Sparkles } from 'lucide-react';
import { CAMPAIGN_META } from '../data/campaignData';

interface HeroSectionProps {
  brandName: string;
  sponsorLogoDataUrl?: string | null;
  onSponsorClick: () => void;
}

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getCountdown(): TimeRemaining {
  const target = new Date(CAMPAIGN_META.startDateIso).getTime();
  const diff = Math.max(0, target - Date.now());
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds };
}

export function HeroSection({ brandName, sponsorLogoDataUrl, onSponsorClick }: HeroSectionProps) {
  const [parallaxY, setParallaxY] = useState(0);
  const [pointerShift, setPointerShift] = useState({ x: 0, y: 0 });
  const [countdown, setCountdown] = useState<TimeRemaining>(getCountdown);

  useEffect(() => {
    const timer = window.setInterval(() => setCountdown(getCountdown()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      if (window.scrollY < window.innerHeight * 1.3) {
        setParallaxY(window.scrollY * 0.25);
      }
    };
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 14;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 10;
      setPointerShift({ x: -nx, y: -ny });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mousemove', onMove);
    };
  }, []);

  const displayBrand = brandName.trim() || 'YOUR BRAND';

  return (
    <section
      id="top"
      className="relative min-h-screen flex flex-col justify-between pt-24 pb-10 overflow-hidden bg-[#040B14]"
    >
      {/* Full-bleed 2.5D Parallax Key Visual */}
      <div
        className="absolute inset-0 will-change-transform pointer-events-none transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${pointerShift.x.toFixed(1)}px, ${(parallaxY + pointerShift.y).toFixed(1)}px, 0) scale(1.08)`,
        }}
      >
        <img
          src="/images/art/hero-ocean.webp"
          alt="Solo 36-foot full-keel ocean cutter sailing through vast Southern Ocean swells"
          className="w-full h-full object-cover object-center opacity-75"
        />
      </div>

      {/* Multi-layered editorial dark vignettes */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#040B14]/80 via-[#040B14]/35 to-[#040B14] pointer-events-none" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#040B14]/90 via-[#040B14]/45 to-transparent pointer-events-none" />

      {/* Animated Rotating Brass Compass Rose Watermark */}
      <div className="absolute -right-24 top-1/2 -translate-y-1/2 w-[520px] h-[520px] opacity-[0.09] pointer-events-none hidden md:block">
        <svg viewBox="0 0 400 400" className="w-full h-full animate-spin-slow" fill="none">
          <circle cx="200" cy="200" r="185" stroke="#D4A253" strokeWidth="1" strokeDasharray="4 6" />
          <circle cx="200" cy="200" r="150" stroke="#D4A253" strokeWidth="1.2" />
          <circle cx="200" cy="200" r="95" stroke="#F0C97E" strokeWidth="0.7" />
          <path d="M200 10 L215 185 L200 200 L185 185 Z" fill="#D4A253" />
          <path d="M200 390 L215 215 L200 200 L185 215 Z" stroke="#D4A253" strokeWidth="1" />
          <path d="M10 200 L185 185 L200 200 L185 215 Z" stroke="#D4A253" strokeWidth="1" />
          <path d="M390 200 L215 185 L200 200 L215 215 Z" stroke="#D4A253" strokeWidth="1" />
          <path d="M65 65 L192 192 M335 65 L208 192 M65 335 L192 208 M335 335 L208 208" stroke="#D4A253" strokeWidth="0.7" />
        </svg>
      </div>

      {/* Main Hero Content */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 my-auto py-8 sm:py-12">
        <div className="max-w-3xl">
          {/* Eyebrow */}
          <div className="inline-flex flex-wrap items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#081424]/85 border border-[#D4A253]/35 backdrop-blur-md mb-6">
            <Compass className="w-3.5 h-3.5 text-[#D4A253]" />
            <span className="font-mono-tech text-[11px] sm:text-xs tracking-[0.18em] text-[#F0C97E] uppercase">
              Golden Globe Race 2030 · Spanish Solo Entrant
            </span>
            <span className="w-1 h-1 rounded-full bg-[#E85D2A]" />
            <span className="font-mono-tech text-[11px] text-[#9CB0C9]">46°29′N 01°47′W</span>
          </div>

          <h1 className="font-display text-5xl sm:text-6xl lg:text-[78px] font-semibold leading-[0.98] tracking-tight text-[#F4F1EA]">
            30,000 Miles.
            <br />
            <span className="italic font-medium text-transparent bg-clip-text bg-gradient-to-r from-[#F0C97E] via-[#D4A253] to-[#E85D2A]">
              One Sailor. Zero Technology.
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-lg lg:text-xl text-[#9CB0C9] leading-relaxed max-w-2xl">
            Join Spanish ocean veteran <strong className="text-[#F4F1EA] font-semibold">Carlos Torre</strong> on a
            non-stop solo circumnavigation around the planet’s three great capes—armed with only a paper chart, a
            brass sextant, and a pre-1988 full-keel yacht bearing your name.
          </p>

          {/* Dynamic Title Partnership Banner */}
          <div className="mt-6 inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#081424]/80 border border-[#D4A253]/30 backdrop-blur-md">
            {sponsorLogoDataUrl ? (
              <img
                src={sponsorLogoDataUrl}
                alt="Sponsor emblem"
                className="w-6 h-6 object-contain rounded bg-white/10 p-0.5 shrink-0"
              />
            ) : (
              <Award className="w-4 h-4 text-[#D4A253] shrink-0" />
            )}
            <p className="font-mono-tech text-xs sm:text-sm text-[#F4F1EA] tracking-wide">
              <span className="text-[#F0C97E] font-semibold">[{displayBrand}]</span>
              <span className="text-[#9CB0C9]"> – Carlos Torre – Golden Globe Race</span>
            </p>
          </div>

          {/* CTA Buttons */}
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onSponsorClick}
              className="inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-gradient-to-r from-[#D4A253] to-[#C08935] text-[#040B14] font-semibold text-sm sm:text-base tracking-wide hover:from-[#F0C97E] hover:to-[#D4A253] transition-all shadow-[0_0_32px_rgba(212,162,83,0.35)] cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Explore Odyssey Partner
            </button>
            <a
              href="#morph-journey"
              className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-full border border-[#F4F1EA]/25 bg-[#081424]/70 backdrop-blur-md text-[#F4F1EA] font-medium text-sm sm:text-base hover:border-[#D4A253] hover:text-[#F0C97E] transition-all"
            >
              Begin the Scroll Journey
              <ArrowDown className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Telemetry Strip: Countdown + Core KPIs */}
      <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Countdown to Sept 8, 2030 */}
          <div className="lg:col-span-5 rounded-2xl bg-[#081424]/85 border border-[#D4A253]/25 backdrop-blur-xl px-5 py-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="font-mono-tech text-[11px] uppercase tracking-[0.16em] text-[#D4A253]">
                Start Gun · Les Sables-d&apos;Olonne
              </span>
              <span className="font-mono-tech text-[11px] text-[#9CB0C9]">08 SEP 2030</span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              {[
                { label: 'DAYS', val: countdown.days },
                { label: 'HRS', val: countdown.hours },
                { label: 'MIN', val: countdown.minutes },
                { label: 'SEC', val: countdown.seconds },
              ].map((cell) => (
                <div key={cell.label} className="rounded-lg bg-[#040B14]/70 border border-white/5 py-1.5">
                  <div className="font-mono-tech text-lg sm:text-xl font-semibold text-[#F4F1EA]">
                    {String(cell.val).padStart(2, '0')}
                  </div>
                  <div className="font-mono-tech text-[9px] tracking-[0.18em] text-[#9CB0C9]">{cell.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 4 Headline Metrics */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { value: '30,000 NM', label: 'Non-Stop Solo', sub: 'East-About Globe' },
              { value: '250+ Days', label: 'At Sea Alone', sub: 'Moving Billboard' },
              { value: 'Pre-1988', label: 'Analog Rule', sub: 'Sextant & Paper' },
              { value: '$185M PR', label: '2018 GGR Value', sub: '45M Social Reach' },
            ].map((kpi) => (
              <div
                key={kpi.label}
                className="rounded-2xl bg-[#081424]/80 border border-white/10 backdrop-blur-xl px-4 py-3.5 flex flex-col justify-center hover:border-[#D4A253]/40 transition-colors"
              >
                <div className="font-display text-2xl sm:text-[26px] font-semibold text-[#F0C97E] leading-none">
                  {kpi.value}
                </div>
                <div className="mt-1.5 text-xs font-semibold text-[#F4F1EA]">{kpi.label}</div>
                <div className="text-[11px] text-[#9CB0C9]">{kpi.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
