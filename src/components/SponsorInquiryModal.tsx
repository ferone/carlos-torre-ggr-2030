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
import { CAMPAIGN_META, FUNDING_SHARES } from '../data/campaignData';
import { INQUIRY_TIERS, TITLE_INQUIRY_TIER, type InquiryTierId } from '../data/inquiryTiers';
import { t, UI_COPY, type Lang } from '../lib/i18n';

interface SponsorInquiryModalProps {
  lang: Lang;
  isOpen: boolean;
  initialTierId: InquiryTierId;
  /** Detail for the tier the form was opened with, e.g. a nautical-mile pledge "250 NM (€2,500)". */
  tierDetail?: string;
  brandName: string;
  sponsorLogoDataUrl?: string | null;
  onBrandNameChange: (val: string) => void;
  onClose: () => void;
}

export function SponsorInquiryModal({
  lang,
  isOpen,
  initialTierId,
  tierDetail,
  brandName,
  sponsorLogoDataUrl,
  onBrandNameChange,
  onClose,
}: SponsorInquiryModalProps) {
  const [selectedTierId, setSelectedTierId] = useState<InquiryTierId>(initialTierId);
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSelectedTierId(initialTierId);
      setSubmitted(false);
    }
  }, [initialTierId, isOpen]);

  if (!isOpen) return null;

  const effectiveBrand = brandName.trim() || 'MINNEHAHA EUSKADI';
  const activeTier = INQUIRY_TIERS.find((tier) => tier.id === selectedTierId) ?? TITLE_INQUIRY_TIER;
  // The detail belongs to the tier the form was opened with; it is dropped if the visitor picks another.
  const activeDetail = tierDetail && activeTier.id === initialTierId ? tierDetail : '';
  const activeTierLabel = activeDetail
    ? `${t(activeTier.label, lang)} — ${activeDetail}`
    : t(activeTier.label, lang);
  const fundingPlanLine = [
    `${t(UI_COPY.sponsorship.budget.eyebrow, lang)}: ${t(UI_COPY.sponsorship.budget.total, lang)}`,
    t(UI_COPY.sponsorship.budget.duration, lang),
    ...FUNDING_SHARES.map((share) => `${t(share.label, lang)}: ${t(share.amount, lang)}`),
  ].join(' · ');

  const briefSummary = [
    `GOLDEN GLOBE RACE 2030 — EUSKADI INSTITUTIONAL BRIEF`,
    `Proposed Identity: ${effectiveBrand} – Carlos Torre – Golden Globe Race 2030`,
    `Lineage: Juan Sebastián Elcano (1522) -> José Luis de Ugarte (Euskadi Europa 93 BBK, 1992–93) -> Carlos Torre (2030)`,
    `Selected Tier: ${activeTierLabel}`,
    fundingPlanLine,
    `GGR Rule Compliance: Pre-1988 Full-Keel Hull Design (Cape George 36 Minnehaha / Endurance 35) · Strictly 1968 Technology`,
    `Start Port: Les Sables-d'Olonne, France (September 8, 2030) · 30,000 NM Non-Stop Solo`,
    `Audience Growth: €213M PR Value in 2022–23 (+30%), 240K Village Visitors, 2026 GGR Window Live Surge`,
    contactName ? `Partner Contact: ${contactName}` : '',
    email ? `Contact Email: ${email}` : '',
    notes ? `Strategic Focus: ${notes}` : '',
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
        <div className="h-1.5 w-full bg-gradient-to-r from-[#9B1B30] via-[#D4A253] to-[#157A4B]" />

        <div className="p-6 sm:p-8 max-h-[88vh] overflow-y-auto">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-[#D4A253] font-mono-tech text-[11px] uppercase tracking-[0.2em]">
                <Compass className="w-3.5 h-3.5" />
                {t(UI_COPY.modal.eyebrow, lang)}
              </div>
              <h3 id="sponsor-modal-title" className="mt-2 font-display text-3xl sm:text-4xl font-semibold text-[#F4F1EA]">
                {t(UI_COPY.modal.title, lang)}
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
                  {t(UI_COPY.modal.previewLabel, lang)}
                </div>
                <div className="mt-1 font-display text-xl sm:text-2xl text-[#F0C97E] truncate">
                  {effectiveBrand} – {CAMPAIGN_META.skipperName} – GGR 2030
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#9CB0C9] shrink-0">
              <Camera className="w-4 h-4 text-[#D4A253]" />
              <span>{t(UI_COPY.modal.subReady, lang)}</span>
            </div>
          </div>

          {submitted ? (
            <div className="mt-6 rounded-2xl bg-[#0E1E33]/90 border border-[#D4A253]/40 p-6 text-center space-y-4">
              <div className="mx-auto w-12 h-12 rounded-full bg-[#D4A253]/20 border border-[#D4A253] flex items-center justify-center">
                <Check className="w-6 h-6 text-[#F0C97E]" />
              </div>
              <h4 className="font-display text-2xl text-[#F4F1EA]">{t(UI_COPY.modal.readyTitle, lang)}</h4>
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
                  {copied ? t(UI_COPY.modal.copiedBtn, lang) : t(UI_COPY.modal.copyBtn, lang)}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-[#D4A253]/40 text-[#F4F1EA] font-medium text-xs sm:text-sm cursor-pointer hover:border-[#F0C97E] transition-colors"
                >
                  <Printer className="w-4 h-4 text-[#D4A253]" />
                  {t(UI_COPY.modal.printSaveBtn, lang)}
                </button>
                <a
                  href={`mailto:?subject=${encodeURIComponent(
                    `${effectiveBrand} – Carlos Torre GGR 2030 Euskadi Proposal`
                  )}&body=${encodeURIComponent(briefSummary)}`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-white/15 text-[#9CB0C9] hover:text-[#F4F1EA] text-xs sm:text-sm transition-colors"
                >
                  <Send className="w-4 h-4" />
                  {t(UI_COPY.modal.emailBtn, lang)}
                </a>
              </div>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="text-xs text-[#9CB0C9] underline hover:text-[#F0C97E] cursor-pointer"
              >
                {t(UI_COPY.modal.editDetails, lang)}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono-tech uppercase tracking-wider text-[#9CB0C9] mb-1.5">
                    {t(UI_COPY.modal.fieldOrg, lang)}
                  </label>
                  <input
                    type="text"
                    value={brandName}
                    onChange={(e) => onBrandNameChange(e.target.value)}
                    placeholder="MINNEHAHA EUSKADI"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#040B14] border border-white/15 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4A253]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono-tech uppercase tracking-wider text-[#9CB0C9] mb-1.5">
                    {t(UI_COPY.modal.fieldTier, lang)}
                  </label>
                  <select
                    value={activeTier.id}
                    onChange={(e) => {
                      const next = INQUIRY_TIERS.find((tier) => tier.id === e.target.value);
                      if (next) setSelectedTierId(next.id);
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#040B14] border border-white/15 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4A253]"
                  >
                    {INQUIRY_TIERS.map((tier) => (
                      <option key={tier.id} value={tier.id}>
                        {t(tier.label, lang)}
                      </option>
                    ))}
                  </select>
                  {activeDetail && (
                    <div className="mt-1.5 font-mono-tech text-[11px] text-[#F0C97E]">{activeDetail}</div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-mono-tech uppercase tracking-wider text-[#9CB0C9] mb-1.5">
                    {t(UI_COPY.modal.fieldName, lang)}
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder="Ane Etxebarria · Kultur eta Turismo Saila"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#040B14] border border-white/15 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4A253]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-mono-tech uppercase tracking-wider text-[#9CB0C9] mb-1.5">
                    {t(UI_COPY.modal.fieldEmail, lang)}
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="instituciones@euskadi.eus"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#040B14] border border-white/15 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4A253]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono-tech uppercase tracking-wider text-[#9CB0C9] mb-1.5">
                  {t(UI_COPY.modal.fieldNotes, lang)}
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Itsasmuseum Bilbao, Elkano Fundazioa, Basque Country..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#040B14] border border-white/15 text-sm text-[#F4F1EA] focus:outline-none focus:border-[#D4A253]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="inline-flex items-center gap-2 text-xs text-[#9CB0C9]">
                  <ShieldCheck className="w-4 h-4 text-[#D4A253]" />
                  <span>{t(UI_COPY.modal.directNote, lang)}</span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-white/15 text-[#F4F1EA] text-xs sm:text-sm hover:border-[#D4A253] transition-colors cursor-pointer"
                  >
                    <Printer className="w-4 h-4 text-[#D4A253]" />
                    {t(UI_COPY.modal.printBtn, lang)}
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#D4A253] to-[#B9822E] text-[#040B14] font-semibold text-xs sm:text-sm hover:from-[#F0C97E] hover:to-[#D4A253] transition-all cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    {t(UI_COPY.modal.submitBtn, lang)}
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
