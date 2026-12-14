import { Compass, ExternalLink, Instagram, Youtube } from 'lucide-react';
import { CAMPAIGN_META } from '../data/campaignData';

interface FooterProps {
  brandName: string;
}

export function Footer({ brandName }: FooterProps) {
  const displayBrand = brandName.trim() || 'YOUR BRAND';

  return (
    <footer className="bg-[#02060D] border-t border-white/10 py-12 sm:py-16 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-[#D4A253]" />
            <span className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F0C97E]">
              {displayBrand} – Carlos Torre – Golden Globe Race 2030
            </span>
          </div>
          <p className="text-xs text-[#9CB0C9] max-w-lg leading-relaxed">
            Official sponsorship showcase for Spanish provisional 2030 Golden Globe Race entrant Carlos Torre. Start
            port: Les Sables-d’Olonne, France (46°29′47″N 01°47′05″W) · September 8, 2030.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#9CB0C9]">
          <a
            href={CAMPAIGN_META.ggrProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-[#F0C97E] transition-colors"
          >
            Official GGR Page <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <a
            href={CAMPAIGN_META.instagramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-[#F0C97E] transition-colors"
          >
            <Instagram className="w-3.5 h-3.5" /> Instagram
          </a>
          <a
            href={CAMPAIGN_META.youtubeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-[#F0C97E] transition-colors"
          >
            <Youtube className="w-3.5 h-3.5" /> YouTube
          </a>
        </div>
      </div>
    </footer>
  );
}
