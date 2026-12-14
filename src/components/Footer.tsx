import { Compass, ExternalLink, Instagram, Youtube } from 'lucide-react';
import { CAMPAIGN_META } from '../data/campaignData';
import { t, UI_COPY, type Lang } from '../lib/i18n';

interface FooterProps {
  lang: Lang;
  brandName: string;
}

export function Footer({ lang, brandName }: FooterProps) {
  const displayBrand = brandName.trim() || 'MINNEHAHA EUSKADI';

  return (
    <footer className="bg-[#02060D] border-t border-white/10 py-12 sm:py-16 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-[#D4A253]" />
            <span className="font-mono-tech text-xs tracking-[0.2em] uppercase text-[#F0C97E]">
              {displayBrand} – {CAMPAIGN_META.skipperName} – Golden Globe Race 2030
            </span>
          </div>
          <p className="text-xs text-[#9CB0C9] max-w-xl leading-relaxed">
            {t(UI_COPY.footer.summary, lang)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-[#9CB0C9]">
          <a
            href={CAMPAIGN_META.ggrProfileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 hover:text-[#F0C97E] transition-colors"
          >
            {t(UI_COPY.footer.ggrLink, lang)} <ExternalLink className="w-3.5 h-3.5" />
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
