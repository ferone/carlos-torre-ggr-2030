import {
  Camera,
  Check,
  Compass,
  FileDown,
  Printer,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  CAMPAIGN_META,
  FUNDING_COMPOSITION,
  FUNDING_PLAN,
  NAUTICAL_MILE_TIER_LABEL,
  TIER_INQUIRY_OPTIONS,
  formatEur,
  numberWord,
  shareOfTotal,
} from '../data/campaignData';

interface SponsorInquiryModalProps {
  isOpen: boolean;
  initialTier: string;
  brandName: string;
  sponsorLogoDataUrl?: string | null;
  onBrandNameChange: (val: string) => void;
  onClose: () => void;
}


export function SponsorInquiryModal({
  isOpen,
  initialTier,
  brandName,
  sponsorLogoDataUrl,
  onBrandNameChange,
  onClose,
}: SponsorInquiryModalProps) {
  const [selectedTier, setSelectedTier] = useState(initialTier || TIER_INQUIRY_OPTIONS[0]);
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen && initialTier) {
      setSelectedTier(initialTier);
      setSubmitted(false);
    }
  }, [initialTier, isOpen]);

  if (!isOpen) return null;

  const effectiveBrand = brandName.trim() || 'YOUR BRAND';
  const activeTier = selectedTier || initialTier || TIER_INQUIRY_OPTIONS[0];
  // The pledge bar passes "Nautical Mile Expedition Patron — <distance> (<amount>)": that specific
  // pledge takes the place of the generic nautical-mile option instead of being added next to it.
  const baseOptions = TIER_INQUIRY_OPTIONS.map((opt) =>
    opt === NAUTICAL_MILE_TIER_LABEL && initialTier.startsWith(`${NAUTICAL_MILE_TIER_LABEL} —`) ? initialTier : opt
  );
  const allOptions = baseOptions.includes(activeTier) ? baseOptions : [activeTier, ...baseOptions];
  const fundingLine = FUNDING_COMPOSITION.map(
    (part) => `${part.label} ${part.detail} (${shareOfTotal(part.amountEur)}%)`
  ).join(' + ');

  const briefSummary = [
    `GOLDEN GLOBE RACE 2030 — SPONSORSHIP BRIEF`,
    `Campaign Title: ${effectiveBrand} – Carlos Torre – Golden Globe Race`,
    `Selected Tier: ${activeTier}`,
    `Campaign Budget: ${formatEur(FUNDING_PLAN.totalEur)} for ${numberWord(FUNDING_PLAN.years)} years of preparation and the race`,
    `Funding Plan: ${fundingLine}`,
    `Skipper: ${CAMPAIGN_META.skipperName} (Spain · Provisional 2030 Entrant)`,
    `Yacht Target: Cape George 36 or Endurance 35 (2027 Spanish Refit)`,
    `Start: September 8, 2030 · Les Sables-d'Olonne, France (30,000 NM Solo Non-Stop)`,
    contactName ? `Partner Contact: ${contactName}` : '',
    email ? `Contact Email: ${email}` : '',
    notes ? `Strategic Objectives: ${notes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(briefSummary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-[#02060D]/85 backdrop-blur-lg overflow-y-auto no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sponsor-modal-title"
    >
      <div className="relative w-full max-w-2xl rounded-3xl bg-[#081424] border border-[#D4A253]/40 shadow-[0_30px_90px_rgba(0,0,0,0.85)] overflow-hidden my-auto">
        {/* Top Accent Bar */}
        <div className="h-1.5 w-full bg-gradient-to-r from-[#D4A253] via-[#F0C97E] to-[#E85D2A]" />

        <div className="p-6 sm:p-8 max-h-[88vh] overflow-y-auto">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-[#D4A253] font-mono-tech text-[11px] uppercase tracking-[0.2em]">
                <Compass className="w-3.5 h-3.5" />
                Partnership Concierge · GGR 2030
              </div>
              <h3 id="sponsor-modal-title" className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA]">
                Commission Your Campaign Dossier
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full border border-white/10 text-[#9CB0C9] hover:text-[#F4F1EA] hover:border-[#D4A253]/50 transition-colors cursor-pointer"
              aria-label="Close partnership modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Live Naming Preview Card */}
          <div className="mt-5 rounded-2xl bg-[#040B14] border border-[#D4A253]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {sponsorLogoDataUrl && (
                <img
                  src={sponsorLogoDataUrl}
                  alt="Sponsor emblem"
                  className="w-10 h-10 object-contain rounded-lg bg-white/10 p-1 shrink-0"
                />
              )}
              <div className="min-w-0">
                <div className="font-mono-tech text-[10px] uppercase tracking-[0.18em] text-[#9CB0C9]">
                  Official Campaign Title Preview
                </div>
                <div className="mt-1 font-display text-xl sm:text-2xl text-[#F0C97E] truncate">
                  {effectiveBrand} – Carlos Torre – Golden Globe Race
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#9CB0C9] shrink-0">
              <Camera className="w-4 h-4 text-[#D4A253]" />
              <span>Refit 2027 · Race 2030</span>
            </div>
          </div>

          {submitted ? (
            <div className="mt-6 rounded-2xl bg-[#0E1E33]/90 border border-[#D4A253]/40 p-6 text-center space-y-4">
              <div className="mx-auto w-12 h-12 rounded-full bg-[#D4A253]/20 border border-[#D4A253] flex items-center justify-center">
                <Check className="w-6 h-6 text-[#F0C97E]" />
              </div>
              <h4 className="font-display text-2xl text-[#F4F1EA]">Partnership Dossier Prepared</h4>
              <p className="text-sm text-[#9CB0C9] max-w-md mx-auto leading-relaxed">
                Your custom brief for <strong className="text-[#F0C97E]">{effectiveBrand}</strong> ({activeTier}) is
                ready. Save the executive PDF, copy the brief below, or connect directly with Carlos via his official
                campaign channels.
              </p>
              <pre className="text-left text-xs font-mono-tech bg-[#040B14] border border-white/10 rounded-xl p-4 text-[#F4F1EA]/90 whitespace-pre-wrap">
                {briefSummary}
              </pre>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCopyBrief}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#D4A253] text-[#040B14] font-semibold text-xs sm:text-sm cursor-pointer hover:bg-[#F0C97E] transition-colors"
                >
                  {copied ? <Check className="w-4 h-4" /> : <FileDown className="w-4 h-4" />}
                  {copied ? 'Copied Brief to Clipboard' : 'Copy Executive Brief'}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#D4A253]/40 text-[#F4F1EA] font-medium text-xs sm:text-sm cursor-pointer hover:border-[#F0C97E] transition-colors"
                >
                  <Printer className="w-4 h-4 text-[#D4A253]" />
                  Print / Save PDF Brief
                </button>
                <a
                  href={`mailto:?subject=${encodeURIComponent(
                    `${effectiveBrand} – Carlos Torre GGR 2030 Sponsorship Inquiry`
                  )}&body=${encodeURIComponent(briefSummary)}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/15 text-[#9CB0C9] hover:text-[#F4F1EA] text-xs sm:text-sm transition-colors"
                >
                  <Send className="w-4 h-4" />
                  Open in Email Client
                </a>
              </div>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs text-[#9CB0C9] underline hover:text-[#F0C97E] cursor-pointer"
              >
                Edit details
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono-tech uppercase tracking-wider text-[#9CB0C9] mb-1.5">
                    Brand / Organization Name
                  </label>
                  <input
                    type="text"
                    value={brandName}
                    onChange={(e) => onBrandNameChange(e.target.value)}
                    placeholder="e.g. OCEANIC CHRONOMETERS"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#040B14] border border-white/15 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4A253]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono-tech uppercase tracking-wider text-[#9CB0C9] mb-1.5">
                    Partnership Tier
                  </label>
                  <select
                    value={activeTier}
                    onChange={(e) => setSelectedTier(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#040B14] border border-white/15 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4A253]"
                  >
                    {allOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono-tech uppercase tracking-wider text-[#9CB0C9] mb-1.5">
                    Your Name &amp; Title
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Elena Vance, VP Brand Partnerships"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#040B14] border border-white/15 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4A253]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono-tech uppercase tracking-wider text-[#9CB0C9] mb-1.5">
                    Corporate Email
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="partnerships@brand.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#040B14] border border-white/15 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4A253]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono-tech uppercase tracking-wider text-[#9CB0C9] mb-1.5">
                  Activation Focus (Hospitality, Product R&amp;D, Co-Skipper Series, CSR)
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Tell us what makes this voyage meaningful for your brand and clients..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#040B14] border border-white/15 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4A253]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="inline-flex items-center gap-2 text-xs text-[#9CB0C9]">
                  <ShieldCheck className="w-4 h-4 text-[#D4A253]" />
                  <span>Direct GGR 2030 Campaign Brief · No intermediary</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-white/15 text-[#F4F1EA] text-xs sm:text-sm hover:border-[#D4A253] transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-[#D4A253]" />
                    Print PDF
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#D4A253] to-[#B9822E] text-[#040B14] font-semibold text-xs sm:text-sm hover:from-[#F0C97E] hover:to-[#D4A253] transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    Generate Sponsor Brief
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
