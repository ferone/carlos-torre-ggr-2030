import { useState } from 'react';
import {
  BUDGET_COVERS,
  CAMPAIGN_META,
  FUNDING_COMPOSITION,
  FUNDING_PLAN,
  ODYSSEY_BENEFITS,
  SUPPORTING_TIERS,
  TITLE_AMOUNT_LABEL,
  TITLE_TIER_LABEL,
  formatEur,
  numberWord,
  shareOfTotal,
} from './data/campaignData';
import { SAMPLE_SPONSOR_EMBLEMS } from './lib/sponsorEmblems';
import { DEFAULT_LOGO_OPTIONS, type LogoRenderOptions } from './lib/yachtGeometry';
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
  const [brandName, setBrandName] = useState('YOUR BRAND');
  const [sponsorLogoDataUrl, setSponsorLogoDataUrl] = useState<string | null>(null);
  const [sponsorLogoName, setSponsorLogoName] = useState('');
  const [genoaLogoDataUrl, setGenoaLogoDataUrl] = useState<string | null>(
    SAMPLE_SPONSOR_EMBLEMS[0].dataUrl
  );
  const [genoaLogoName, setGenoaLogoName] = useState(`${SAMPLE_SPONSOR_EMBLEMS[0].label} Emblem`);
  const [logoOptions, setLogoOptions] = useState<LogoRenderOptions>(DEFAULT_LOGO_OPTIONS);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState(TITLE_TIER_LABEL);

  const openSponsorModal = (tierName?: string) => {
    if (tierName) setSelectedTier(tierName);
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
        brandName={brandName}
        sponsorLogoDataUrl={sponsorLogoDataUrl}
        onSponsorClick={() =>
          openSponsorModal(TITLE_TIER_LABEL)
        }
      />

      <main>
        <HeroSection
          brandName={brandName}
          sponsorLogoDataUrl={sponsorLogoDataUrl}
          onSponsorClick={() =>
            openSponsorModal(TITLE_TIER_LABEL)
          }
        />

        <ScrollMorphStage
          brandName={brandName}
          sponsorLogoDataUrl={sponsorLogoDataUrl}
          onSelectBrandClick={scrollTo3D}
        />

        <Yacht3DAssembly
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
          onSponsorClick={() =>
            openSponsorModal(TITLE_TIER_LABEL)
          }
        />

        <RaceCourseSection />

        <SkipperSection />

        <MediaImpactSection />

        <SponsorshipSection
          brandName={brandName}
          onBrandNameChange={setBrandName}
          sponsorLogoDataUrl={sponsorLogoDataUrl}
          onUploadLogoClick={scrollTo3D}
          onOpenInquiry={openSponsorModal}
        />
      </main>

      <Footer brandName={brandName} />

      <SponsorInquiryModal
        isOpen={modalOpen}
        initialTier={selectedTier}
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
              Golden Globe Race 2030 · Executive Sponsorship Brief
            </div>
            <h1 className="text-3xl font-bold text-slate-900 mt-1">
              {(brandName.trim() || 'YOUR BRAND').toUpperCase()} – {CAMPAIGN_META.skipperName} – Golden Globe Race
            </h1>
            <p className="text-sm text-slate-700 mt-1">
              30,000 Nautical Miles · Solo, Non-Stop, Pre-1988 Technology · Start: {CAMPAIGN_META.startDateLabel} (
              {CAMPAIGN_META.startPort})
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
            <h2 className="font-bold text-sm mb-1">The Odyssey Partner (Exclusive Title)</h2>
            <p>
              Investment: {TITLE_AMOUNT_LABEL} (plus mandatory GGR Sponsor Supplement AU$14,000 /
              AU$22,000 late).
              Target Yacht: Cape George 36 or Endurance 35 (2027 Spanish Refit).
            </p>
            <ul className="list-disc pl-4 mt-2 space-y-1">
              {ODYSSEY_BENEFITS.map((b) => (
                <li key={b.id}>
                  <strong>{b.title}:</strong> {b.subtitle}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-bold text-sm mb-1">Partner Tiers &amp; Media Proof</h2>
            <p>
              2018 Golden Globe Race PR Value: $185M · 45M Facebook users reached · 250+ solo ocean days.
            </p>
            <ul className="list-disc pl-4 mt-2 space-y-1">
              {SUPPORTING_TIERS.map((t) => (
                <li key={t.id}>
                  <strong>{t.name}:</strong> {t.allocation}
                  {t.availability ? ` (${t.availability})` : ''}
                  {t.printNote ? `. ${t.printNote}.` : ''}
                </li>
              ))}
            </ul>
            <p className="mt-3">
              Skipper: Carlos Torre (Spain, 43,500 NM ocean / 10,000 NM solo). Links: {CAMPAIGN_META.ggrProfileUrl}
            </p>
          </div>
        </div>

        <div className="border-t border-slate-300 pt-3 text-xs text-slate-800">
          <h2 className="font-bold text-sm mb-1">
            Campaign Budget: {formatEur(FUNDING_PLAN.totalEur)} · {numberWord(FUNDING_PLAN.years)} years of preparation and the race
          </h2>
          <p>
            {FUNDING_COMPOSITION.map(
              (part) => `${part.label} ${part.detail} (${shareOfTotal(part.amountEur)}%)`
            ).join(' + ')}{' '}
            = {formatEur(FUNDING_COMPOSITION.reduce((sum, part) => sum + part.amountEur, 0))}. Official suppliers,
            supporting partners and nautical-mile pledges come on top of this figure and add to the reserve for unplanned costs.
          </p>
          <ul className="list-disc pl-4 mt-2 space-y-1">
            {BUDGET_COVERS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
