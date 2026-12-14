import { useEffect, useState } from 'react';
import { Anchor, Menu, X, Compass } from 'lucide-react';
import { CAMPAIGN_META } from '../data/campaignData';

interface NavbarProps {
  brandName: string;
  sponsorLogoDataUrl?: string | null;
  onSponsorClick: () => void;
}

const NAV_LINKS = [
  { href: '#morph-journey', label: 'The Build' },
  { href: '#yacht-studio', label: '3D Yacht' },
  { href: '#race-course', label: 'The Route' },
  { href: '#skipper', label: 'Skipper' },
  { href: '#sponsorship', label: 'Odyssey Partner' },
];

export function Navbar({ brandName, sponsorLogoDataUrl, onSponsorClick }: NavbarProps) {
  const [scrollProgress, setScrollProgress] = useState(0);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const updateScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      setScrollProgress(ratio);
      setScrolled(window.scrollY > 40);
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  const currentNm = Math.round(scrollProgress * CAMPAIGN_META.totalMiles);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 no-print ${
        scrolled
          ? 'bg-[#040B14]/88 backdrop-blur-xl border-b border-[#D4A253]/20 shadow-[0_10px_40px_rgba(0,0,0,0.45)]'
          : 'bg-gradient-to-b from-[#040B14]/80 via-[#040B14]/40 to-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-4">
        {/* Monogram & Campaign Identifier */}
        <a href="#top" className="flex items-center gap-3 group shrink-0">
          <div className="w-9 h-9 rounded-full border border-[#D4A253]/50 bg-[#081424]/90 flex items-center justify-center group-hover:border-[#F0C97E] transition-colors">
            <Compass className="w-4 h-4 text-[#D4A253] group-hover:rotate-45 transition-transform duration-500" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-2">
              <span className="font-mono-tech text-xs tracking-[0.2em] text-[#D4A253] font-semibold">
                CT · GGR 2030
              </span>
              {(sponsorLogoDataUrl || (brandName && brandName !== 'YOUR BRAND')) && (
                <span className="hidden xl:inline-flex items-center gap-1.5 font-mono-tech text-[10px] px-2 py-0.5 rounded-full border border-[#D4A253]/35 bg-[#D4A253]/10 text-[#F0C97E] max-w-[165px]">
                  {sponsorLogoDataUrl && (
                    <img src={sponsorLogoDataUrl} alt="" className="w-3.5 h-3.5 object-contain shrink-0" />
                  )}
                  <span className="truncate">{brandName}</span>
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#9CB0C9] tracking-wide">Carlos Torre · Solo Circumnavigation</p>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#F4F1EA]/80 hover:text-[#F0C97E] transition-colors relative py-1 after:content-[''] after:absolute after:left-0 after:bottom-0 after:w-0 after:h-[1px] after:bg-[#D4A253] hover:after:w-full after:transition-all"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Live Nautical Mile Odometer + Primary CTA */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <div
            className="hidden sm:flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-[#081424]/80 border border-[#D4A253]/25"
            title="Voyage scroll telemetry"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#E85D2A] animate-pulse" />
            <span className="font-mono-tech text-xs text-[#F4F1EA] tracking-wider">
              {currentNm.toLocaleString('en-US').padStart(5, '0')}
            </span>
            <span className="font-mono-tech text-[10px] text-[#9CB0C9]">/ 30,000 NM</span>
          </div>

          <button
            type="button"
            onClick={onSponsorClick}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#D4A253] to-[#B9822E] text-[#040B14] font-semibold text-xs sm:text-sm tracking-wide hover:from-[#F0C97E] hover:to-[#D4A253] transition-all shadow-[0_0_24px_rgba(212,162,83,0.28)] cursor-pointer"
          >
            <Anchor className="w-3.5 h-3.5" />
            Sponsor the Voyage
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-lg border border-[#D4A253]/30 text-[#F4F1EA] hover:bg-[#0E1E33] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Bottom progress hairline */}
      <div className="h-[2px] w-full bg-[#0E1E33]/70">
        <div
          className="h-full bg-gradient-to-r from-[#D4A253] via-[#F0C97E] to-[#E85D2A] transition-[width] duration-75"
          style={{ width: `${(scrollProgress * 100).toFixed(2)}%` }}
        />
      </div>

      {/* Mobile slide-down drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#040B14]/96 backdrop-blur-2xl border-b border-[#D4A253]/25 px-4 py-5 space-y-3">
          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#081424] border border-[#D4A253]/20">
            <span className="font-mono-tech text-xs text-[#9CB0C9]">VOYAGE LOG</span>
            <span className="font-mono-tech text-xs text-[#F0C97E]">
              {currentNm.toLocaleString('en-US')} / 30,000 NM
            </span>
          </div>
          <div className="grid grid-cols-1 gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2.5 rounded-lg text-sm font-medium text-[#F4F1EA] hover:bg-[#0E1E33] hover:text-[#F0C97E] transition-colors"
              >
                {item.label}
              </a>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onSponsorClick();
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-[#D4A253] to-[#B9822E] text-[#040B14] font-semibold text-sm cursor-pointer"
          >
            <Anchor className="w-4 h-4" />
            Become Odyssey Partner
          </button>
        </div>
      )}
    </header>
  );
}
