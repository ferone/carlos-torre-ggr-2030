import { UI_COPY, type LocalizedText } from '../lib/i18n';
import { FUNDING_PLAN, SUPPORTING_TIERS, formatEur, type SupportingTierId } from './campaignData';

/**
 * The tiers a visitor can ask about in the inquiry form.
 * Callers pass an id, never a label: the form renders its options from
 * INQUIRY_TIERS, so an id that compiles is an option that exists.
 */
export type InquiryTierId = 'title-alliance' | SupportingTierId | 'nautical-miles';

export interface InquiryTier {
  id: InquiryTierId;
  label: LocalizedText;
}

const titleName = UI_COPY.sponsorship.flagshipTitle;

/** The title tier: the default for every button that names no tier. */
export const TITLE_INQUIRY_TIER: InquiryTier = {
  id: 'title-alliance',
  label: {
    es: `${titleName.es} (${formatEur(FUNDING_PLAN.titleMinEur, 'es', 'short')}+)`,
    eu: `${titleName.eu} (${formatEur(FUNDING_PLAN.titleMinEur, 'eu', 'short')}+)`,
    en: `${titleName.en} (${formatEur(FUNDING_PLAN.titleMinEur, 'en', 'short')}+)`,
  },
};

/** The pledge size ("250 NM (€2,500)") travels beside this id as a detail, not inside the label. */
export const NAUTICAL_MILE_INQUIRY_TIER: InquiryTier = {
  id: 'nautical-miles',
  label: UI_COPY.sponsorship.patronTitle,
};

export const INQUIRY_TIERS: InquiryTier[] = [
  TITLE_INQUIRY_TIER,
  ...SUPPORTING_TIERS.map(
    (tier): InquiryTier => ({
      id: tier.id,
      label: {
        es: `${tier.name.es} (${tier.allocation.es})`,
        eu: `${tier.name.eu} (${tier.allocation.eu})`,
        en: `${tier.name.en} (${tier.allocation.en})`,
      },
    })
  ),
  NAUTICAL_MILE_INQUIRY_TIER,
];
