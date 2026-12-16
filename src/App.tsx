import { useEffect, useState } from 'react';
import {
  BUDGET_COVERS,
  CAMPAIGN_META,
  FUNDING_SHARES,
  ODYSSEY_BENEFITS,
  SUPPORTING_TIERS,
} from './data/campaignData';
import { TITLE_INQUIRY_TIER, type InquiryTierId } from './data/inquiryTiers';
import { t, UI_COPY, type Lang } from './lib/i18n';
import { DEFAULT_GENOA_EMBLEM, SAMPLE_SPONSOR_EMBLEMS } from './lib/sponsorEmblems';
import { DEFAULT_LOGO_OPTIONS, type LogoRenderOptions } from './lib/yachtGeometry';
import { BasqueLineageSection } from './components/BasqueLineageSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { MediaImpactSection } from './components/MediaImpactSection';
import { Navbar } from './components/Navbar';
import { RaceCourseSection } from './components/RaceCourseSection';
import { ScrollMorphStage } from './components/ScrollMorphStage';
import { SkipperSection } from './components/SkipperSection';
import { SponsorInquiryModal } from './components/SponsorInquiryModal';
import { SponsorshipSection } from './components/SponsorshipSection';
import { Yacht3DAssembly } from './components/Yacht3DAssembly';

export default function App() {
  const [lang, setLang] = useState<Lang>('es');
  const [brandName, setBrandName] = useState(SAMPLE_SPONSOR_EMBLEMS[0].brandName);
  const [sponsorLogoDataUrl, setSponsorLogoDataUrl] = useState<string | null>(
    SAMPLE_SPONSOR_EMBLEMS[0].dataUrl
  );
  const [sponsorLogoName, setSponsorLogoName] = useState(SAMPLE_SPONSOR_EMBLEMS[0].label);
  const [genoaLogoDataUrl, setGenoaLogoDataUrl] = useState<string | null>(
    DEFAULT_GENOA_EMBLEM.dataUrl
  );
  const [genoaLogoName, setGenoaLogoName] = useState(DEFAULT_GENOA_EMBLEM.label);
  const [logoOptions, setLogoOptions] = useState<LogoRenderOptions>(DEFAULT_LOGO_OPTIONS);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState<InquiryTierId>(TITLE_INQUIRY_TIER.id);
  const [tierDetail, setTierDetail] = useState('');

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Buttons that name no tier open the form on the title tier.
  const openSponsorModal = (tierId: InquiryTierId = TITLE_INQUIRY_TIER.id, detail = '') => {
    setSelectedTier(tierId);
    setTierDetail(detail);
    setModalOpen(true);
  };

  const scrollTo3D = () => {
    document.getElementById('yacht-studio')?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSponsorLogoChange = (dataUrl: string | null, fileName: string) => {
    setSponsorLogoDataUrl(dataUrl);
    setSponsorLogoName(fileName);
  };

  const handleGenoaLogoChange = (dataUrl: string | null, fileName: string) => {
    setGenoaLogoDataUrl(dataUrl);
    setGenoaLogoName(fileName);
  };

  return (
    <div className="min-h-screen bg-[#040B14] text-[#F4F1EA]">
      <Navbar
        lang={lang}
        onLangChange={setLang}
        brandName={brandName}
        sponsorLogoDataUrl={sponsorLogoDataUrl}
        onSponsorClick={() => openSponsorModal()}
      />

      <main>
        <HeroSection
          lang={lang}
          brandName={brandName}
          sponsorLogoDataUrl={sponsorLogoDataUrl}
          onSponsorClick={() => openSponsorModal()}
        />

        <BasqueLineageSection lang={lang} />

        <ScrollMorphStage
          lang={lang}
          brandName={brandName}
          sponsorLogoDataUrl={sponsorLogoDataUrl}
          onSelectBrandClick={scrollTo3D}
        />

        <Yacht3DAssembly
          lang={lang}
          brandName={brandName}
          onBrandNameChange={setBrandName}
          sponsorLogoDataUrl={sponsorLogoDataUrl}
          sponsorLogoName={sponsorLogoName}
          onSponsorLogoChange={handleSponsorLogoChange}
          genoaLogoDataUrl={genoaLogoDataUrl}
          genoaLogoName={genoaLogoName}
          onGenoaLogoChange={handleGenoaLogoChange}
          logoOptions={logoOptions}
          onLogoOptionsChange={setLogoOptions}
          onSponsorClick={() => openSponsorModal()}
        />

        <RaceCourseSection lang={lang} />

        <SkipperSection lang={lang} />

        <MediaImpactSection lang={lang} />

        <SponsorshipSection
          lang={lang}
          brandName={brandName}
          onBrandNameChange={setBrandName}
          sponsorLogoDataUrl={sponsorLogoDataUrl}
          onUploadLogoClick={scrollTo3D}
          onOpenInquiry={openSponsorModal}
        />
      </main>

      <Footer lang={lang} brandName={brandName} />

      <SponsorInquiryModal
        lang={lang}
        isOpen={modalOpen}
        initialTierId={selectedTier}
        tierDetail={tierDetail}
        brandName={brandName}
        sponsorLogoDataUrl={sponsorLogoDataUrl}
        onBrandNameChange={setBrandName}
        onClose={() => setModalOpen(false)}
      />

      {/* Executive Print-Only PDF Brief */}
      <aside className="hidden print-only-brief p-6 space-y-4">
        <div className="border-b border-slate-300 pb-3 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs uppercase tracking-widest text-slate-600">
              Golden Globe Race 2030 · Euskadi Institutional Pitch · 1522 · 1993 · 2030
            </div>
            <h1 className="text-3xl font-bold text-slate-900 mt-1">
              {(brandName.trim() || 'MINNEHAHA EUSKADI').toUpperCase()} – {CAMPAIGN_META.skipperName} – GGR 2030
            </h1>
            <p className="text-sm text-slate-700 mt-1">
              30,000 NM · Solo, Non-Stop · Pre-1988 Hull Design · 1968 Technology Only · Start: {CAMPAIGN_META.startDateLabel} ({CAMPAIGN_META.startPort})
            </p>
          </div>
          {sponsorLogoDataUrl && (
            <img
              src={sponsorLogoDataUrl}
              alt="Sponsor logo"
              className="w-20 h-20 object-contain border border-slate-200 rounded-lg p-1"
            />
          )}
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs text-slate-800">
          <div>
            <h2 className="font-bold text-sm mb-1">Basque Continuity &amp; Alianza Euskadi Odyssey</h2>
            <p>
              Elcano (1522 Nao Victoria) → José Luis de Ugarte (1992–93 Euskadi Europa 93 BBK, Gobierno Vasco + BBK,
              Itsasmuseum Bilbao) → Carlos Torre (2030 Minnehaha Euskadi). Target: Cape George 36 (e.g. Minnehaha) or Endurance 35.
            </p>
            <ul className="list-disc pl-4 mt-2 space-y-1">
              {ODYSSEY_BENEFITS.map((b) => (
                <li key={b.id}>
                  <strong>{t(b.title, lang)}:</strong> {t(b.subtitle, lang)}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-bold text-sm mb-1">Audited Growth, Pre-1988/1968 Rules &amp; Tiers</h2>
            <p>
              PR Value: €213M in 2022–23 (+30% vs 2018&apos;s $185M), 240,000 Les Sables visitors, 19M web views, plus 2026 live GGR Window surge.
            </p>
            <p className="mt-2">
              <strong>
                {t(UI_COPY.sponsorship.budget.eyebrow, lang)}: {t(UI_COPY.sponsorship.budget.total, lang)} ·{' '}
                {t(UI_COPY.sponsorship.budget.duration, lang)}
              </strong>
            </p>
            <ul className="list-disc pl-4 mt-1 space-y-1">
              {FUNDING_SHARES.map((share) => (
                <li key={share.id}>
                  <strong>{t(share.label, lang)}:</strong> {t(share.amount, lang)} ({t(share.share, lang)})
                </li>
              ))}
            </ul>
            <p className="mt-1">{t(UI_COPY.sponsorship.budget.topUpNote, lang)}</p>
            <p className="mt-1">{t(UI_COPY.sponsorship.investmentNote, lang)}</p>
            <ul className="list-disc pl-4 mt-2 space-y-1">
              {SUPPORTING_TIERS.map((tier) => (
                <li key={tier.id}>
                  <strong>{t(tier.name, lang)}:</strong> {t(tier.allocation, lang)}
                  {tier.availability ? ` · ${t(tier.availability, lang)}` : ''}. {t(tier.deliverables[0], lang)}.
                </li>
              ))}
            </ul>
            <h2 className="font-bold text-sm mt-3 mb-1">{t(UI_COPY.sponsorship.budget.coversHeading, lang)}</h2>
            <ul className="list-disc pl-4 space-y-1">
              {BUDGET_COVERS.map((item) => (
                <li key={item.en}>{t(item, lang)}</li>
              ))}
            </ul>
            <p className="mt-3">
              Skipper: Carlos Torre (43,500 NM ocean / 10,000 NM solo). Official Profile: {CAMPAIGN_META.ggrProfileUrl}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
