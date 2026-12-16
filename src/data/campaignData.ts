export interface MorphStage {
  id: number;
  code: string;
  tag: string;
  title: string;
  subtitle: string;
  description: string;
  specs: string[];
  image: string;
  nauticalMilestone: string;
  sponsorNote?: string;
}

export interface YachtSpec {
  id: 'cape-george-36' | 'endurance-35';
  name: string;
  designer: string;
  yearDesigned: string;
  rig: string;
  heritage: string;
  loa: string;
  lwl: string;
  beam: string;
  draft: string;
  displacement: string;
  ballast: string;
  sailArea: string;
  keelType: string;
  summary: string;
  strengths: string[];
}

export interface RouteLeg {
  id: number;
  name: string;
  region: string;
  distanceNm: number;
  cumulativeNm: number;
  estDays: string;
  coordinates: string;
  lat: number;
  lon: number;
  videoTimestampSec: number;
  windSystem: string;
  seaState: string;
  gateType?: 'start' | 'film-gate' | 'waypoint' | 'cape' | 'finish';
  brief: string;
}

export interface SponsorshipBenefit {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  detail: string;
  highlight: string;
}

export interface SupportingTier {
  id: string;
  name: string;
  badge: string;
  /** Amount as shown on the card, derived from FUNDING_PLAN where the tier has a cash figure. */
  allocation: string;
  /** How many positions exist, where that applies (e.g. "5 positions"). */
  availability?: string;
  /** The exact option this tier selects in the inquiry modal. */
  inquiryLabel: string;
  /** Extra line for the print brief, where the tier's promise needs a qualification. */
  printNote?: string;
  summary: string;
  deliverables: string[];
  accent: 'brass' | 'flare' | 'mist';
}

export const CAMPAIGN_META = {
  skipperName: 'Carlos Torre',
  nationality: 'Spain',
  ageAtStart: 49,
  raceName: 'Golden Globe Race 2030',
  status: '2030: Provisional',
  startPort: "Les Sables-d'Olonne, France",
  startDateIso: '2030-09-08T12:00:00Z',
  startDateLabel: 'September 8, 2030',
  refitDeadline: 'End of 2027 (Target Refit in Spain)',
  totalMiles: 30000,
  estimatedDays: '250+',
  ggrProfileUrl: 'https://goldengloberace.com/skippers/carlos-torre/',
  instagramUrl: 'https://www.instagram.com/carlosgoldenglobe/',
  youtubeUrl: 'https://www.youtube.com/@carlosgoldenglobe',
};

export const MORPH_STAGES: MorphStage[] = [
  {
    id: 1,
    code: '01 / 06',
    tag: 'STAGE 01 · HULL & BALLAST',
    title: 'Hand-Laid Bluewater Backbone',
    subtitle: 'Full-keel structural integrity forged for the Southern Ocean',
    description:
      'Every Golden Globe yacht begins as a pre-1988, heavy-displacement full-keel monohull (32–36 ft). Reinforced laminate schedules, internal lead ballast, and watertight collision bulkheads form the survival capsule before a single deck plank is laid.',
    specs: ['Full Long Keel', 'Hand-Laid Fiberglass', '45%+ Ballast Ratio', 'Pre-1988 Design Rule'],
    image: '/images/sequence/stage-1.webp',
    nauticalMilestone: '00,000 NM · Refit Cradle',
  },
  {
    id: 2,
    code: '02 / 06',
    tag: 'STAGE 02 · DECK & COACHROOF',
    title: 'Storm-Sealed Offshore Deck',
    subtitle: 'Teak sanctuary, bronze ports & self-draining deep cockpit',
    description:
      'A low-profile cabin coachroof sheds boarding Southern Ocean crests while heavy bronze deadlights, reinforced storm hatches, and high cockpit coamings keep water out during 50-knot knockdowns.',
    specs: ['Teak Side Decks', 'Bronze Storm Ports', 'Self-Draining Cockpit', '360° Bow Pulpit'],
    image: '/images/sequence/stage-2.webp',
    nauticalMilestone: '00,000 NM · Deck Joinery',
  },
  {
    id: 3,
    code: '03 / 06',
    tag: 'STAGE 03 · RIG & WINDVANE',
    title: 'Ocean Cutter Rig & Mechanical Crew',
    subtitle: 'Overbuilt spars and zero-electricity windvane self-steering',
    description:
      'Electronic autopilots are banned. A heavy-gauge keel-stepped mast with double spreaders, oversized stainless standing rigging, wooden bowsprit, and stern-mounted hydrovane windvane become Carlos’s tireless 24/7 helmsman.',
    specs: ['Keel-Stepped Spar', 'Double Spreaders', 'Mechanical Windvane', 'Oversized Shrouds'],
    image: '/images/sequence/stage-3.webp',
    nauticalMilestone: '00,000 NM · Rigging & Gear',
  },
  {
    id: 4,
    code: '04 / 06',
    tag: 'STAGE 04 · SPONSOR LIVERY & SAILS',
    title: 'Identity on Hull & Mainsail',
    subtitle: 'A moving ocean billboard across 250+ solo days at sea',
    description:
      'Painted hull topsides and crisp heavy-weather Dacron cutter sails transform the vessel into the Title Partner’s flagship. Every film-gate arrival, satellite update, and storm photograph carries your brand name around the globe.',
    specs: ['Hull Naming Rights', 'Mainsail Title Crest', 'Heavy Dacron Cutter', 'Co-Skipper Media'],
    image: '/images/sequence/stage-4.webp',
    nauticalMilestone: '00,000 NM · Commissioning',
    sponsorNote: 'Live Sponsor Livery Preview Active',
  },
  {
    id: 5,
    code: '05 / 06',
    tag: 'STAGE 05 · ATLANTIC DEPARTURE',
    title: "Setting Sail From Les Sables-d'Olonne",
    subtitle: 'Leaving civilization behind on September 8, 2030',
    description:
      'Crossing the starting line in Biscay, Carlos transitions from two years of meticulous Spanish refit to pure analog seamanship—charting trade winds south past the Canaries toward the Roaring Forties with no GPS plotter.',
    specs: ["Les Sables-d'Olonne", 'Sextant & Chronometer', 'SSB Weather Fax', 'Zero Outside Help'],
    image: '/images/sequence/stage-5.webp',
    nauticalMilestone: '03,400 NM · Atlantic Trades',
  },
  {
    id: 6,
    code: '06 / 06',
    tag: 'STAGE 06 · CAPE HORN & BEYOND',
    title: 'Roaring Forties to Cape Horn',
    subtitle: 'Pure human endurance in the planet’s fiercest latitudes',
    description:
      'Twenty-six thousand miles down-track, reefed down beneath storm skies and escorted only by wandering albatross, the yacht drives through mountainous Southern Ocean swells past the three great capes before turning north for home.',
    specs: ['55°58′S Cape Horn', '60-Knot Squalls', '2,688 km From Land', 'Non-Stop Finish'],
    image: '/images/sequence/stage-6.webp',
    nauticalMilestone: '22,900 NM · Cape Horn',
  },
];

export const YACHT_SPECS: Record<YachtSpec['id'], YachtSpec> = {
  'cape-george-36': {
    id: 'cape-george-36',
    name: 'Cape George 36 Cutter',
    designer: 'Cecil Proctor / William Atkin Lines',
    yearDesigned: '1976 (Pre-1988 GGR Legal)',
    rig: 'Heavy-Displacement Cutter',
    heritage: '2022–23 Golden Globe Race Winning Design (Minnehaha)',
    loa: '36 ft 0 in (10.97 m)',
    lwl: '31 ft 2 in (9.50 m)',
    beam: '11 ft 4 in (3.45 m)',
    draft: '5 ft 6 in (1.68 m)',
    displacement: '23,000 lbs (10,433 kg)',
    ballast: '9,000 lbs Lead (39.1%)',
    sailArea: '785 sq ft (72.9 m²)',
    keelType: 'Full Long Keel · Cutaway Forefoot',
    summary:
      'Inspired by legendary North Sea pilot cutters, the Cape George 36 tracks like it is on rails in monstrous following seas. Kirsten Neuschäfer proved its unmatched Southern Ocean speed and survivability by winning the 2022–23 GGR aboard a CG36.',
    strengths: [
      'Proven 2022–23 GGR champion hull geometry',
      'Deep, dry ocean cockpit built for storm survival',
      'Balanced cutter sail plan easy for a solo skipper to reef',
    ],
  },
  'endurance-35': {
    id: 'endurance-35',
    name: 'Endurance 35 Ketch / Cutter',
    designer: 'Peter Ibold',
    yearDesigned: '1971 (Pre-1988 GGR Legal)',
    rig: 'Ocean Cruising Ketch / Cutter',
    heritage: 'Renowned bluewater expedition hull engineered for high-latitude passagemaking',
    loa: '35 ft 0 in (10.67 m)',
    lwl: '27 ft 4 in (8.33 m)',
    beam: '11 ft 0 in (3.35 m)',
    draft: '5 ft 2 in (1.57 m)',
    displacement: '19,800 lbs (8,981 kg)',
    ballast: '7,600 lbs Encapsulated (38.4%)',
    sailArea: '740 sq ft (68.7 m²)',
    keelType: 'Full Heavy-Displacement Bluewater Keel',
    summary:
      'Designed by Peter Ibold specifically for extended ocean passages, the Endurance 35 features a classic canoe/transom heritage, generous provisioning volume for 250+ days of solo stores, and a split ketch sail plan that balances effortlessly under storm canvas.',
    strengths: [
      'Split ketch rig delivers rock-solid directional balance under windvane',
      'Generous stowage capacity for 250+ days of non-stop provisions & water',
      'Available across European yards for Carlos’s planned 2027 refit in Spain',
    ],
  },
};

export const HULL_SWATCHES = [
  { id: 'abyssal-navy', name: 'Abyssal Navy', hex: '#0B1D36', cove: '#D4A253' },
  { id: 'crimson-heritage', name: 'GGR Heritage Crimson', hex: '#68161E', cove: '#F0C97E' },
  { id: 'racing-green', name: 'British Racing Green', hex: '#0D3327', cove: '#D4A253' },
  { id: 'carbon-obsidian', name: 'Storm Obsidian', hex: '#141920', cove: '#E85D2A' },
  { id: 'atlantic-slate', name: 'Atlantic Slate', hex: '#1D334A', cove: '#F4F1EA' },
] as const;

export const ROUTE_LEGS: RouteLeg[] = [
  {
    id: 1,
    name: "Les Sables-d'Olonne → Canary Islands",
    region: 'Bay of Biscay & North Atlantic',
    distanceNm: 1400,
    cumulativeNm: 1400,
    estDays: 'Days 1 – 14',
    coordinates: '46°29′N 01°47′W → 28°08′N 15°25′W',
    lat: 46.5,
    lon: -1.8,
    videoTimestampSec: 1.5,
    windSystem: 'Autumn Biscay Gales → Portuguese Trades',
    seaState: 'Steep Continental Shelf Swell',
    gateType: 'start',
    brief:
      "Departing the famed Vendée channel on September 8, 2030, skippers shake down rigging through Biscay before hooking the northerly Portuguese trades toward Lanzarote.",
  },
  {
    id: 2,
    name: 'Doldrums & South Atlantic Gyre',
    region: 'Equatorial Atlantic → Roaring Forties Entry',
    distanceNm: 6200,
    cumulativeNm: 7600,
    estDays: 'Days 15 – 68',
    coordinates: '05°00′N 27°00′W → 34°21′S 18°28′E',
    lat: -18.0,
    lon: -28.0,
    videoTimestampSec: 6.2,
    windSystem: 'ITCZ Calms → SE Trades → Westerlies',
    seaState: 'Long South Atlantic Rollers',
    gateType: 'waypoint',
    brief:
      'Sailing a wide western arc near Brazil to escape the St. Helena High, Carlos crosses the Equator into the Southern Hemisphere and turns east into the 40s.',
  },
  {
    id: 3,
    name: 'Cape Town & Cape of Good Hope Gate',
    region: 'South Africa Film Drop Gate',
    distanceNm: 2600,
    cumulativeNm: 10200,
    estDays: 'Days 68 – 86',
    coordinates: '33°55′S 18°25′E',
    lat: -34.0,
    lon: 18.4,
    videoTimestampSec: 9.5,
    windSystem: 'Cape Doctor SE Gales & Agulhas Current',
    seaState: 'Notorious Steep Rogue-Wave Shelf',
    gateType: 'film-gate',
    brief:
      'Confirmed 2030 GGR Film Drop Gate: skippers pause 90 minutes without touching the boat or receiving supplies, handing over 16mm/digital film cans and sponsor story logs.',
  },
  {
    id: 4,
    name: 'Indian Ocean Roaring Forties',
    region: 'Kerguelen & Southern Ocean Corridor',
    distanceNm: 5900,
    cumulativeNm: 16100,
    estDays: 'Days 87 – 125',
    coordinates: '44°00′S 40°E → 43°30′S 146°E',
    lat: -45.0,
    lon: 85.0,
    videoTimestampSec: 13.4,
    windSystem: 'Unbroken Circumpolar Low-Pressure Trains',
    seaState: '8–12 m Breaking Ocean Waves',
    gateType: 'waypoint',
    brief:
      'Over 5,000 miles of relentless following gales along the northern edge of the Ice Exclusion Zone. Windvane tuning and storm-sail discipline define survival here.',
  },
  {
    id: 5,
    name: 'Hobart / Storm Bay Film Gate',
    region: 'Tasmania Checkpoint',
    distanceNm: 1200,
    cumulativeNm: 17300,
    estDays: 'Days 125 – 134',
    coordinates: '42°53′S 147°19′E',
    lat: -42.9,
    lon: 147.3,
    videoTimestampSec: 16.5,
    windSystem: 'Bass Strait Squalls & Tasman Fronts',
    seaState: 'Confused Cross-Seas',
    gateType: 'film-gate',
    brief:
      'Second major southern hemisphere rendezvous gate. Media launches approach within hailing distance to collect Carlos’s Southern Ocean diaries and deliver family letters.',
  },
  {
    id: 6,
    name: 'Point Nemo & Cape Horn',
    region: 'Furious Fifties · South Pacific to Tierra del Fuego',
    distanceNm: 5600,
    cumulativeNm: 22900,
    estDays: 'Days 135 – 186',
    coordinates: '48°52′S 123°23′W → 55°58′S 67°17′W',
    lat: -55.9,
    lon: -67.3,
    videoTimestampSec: 21.0,
    windSystem: '50–65 kt Storm-Force Westerlies',
    seaState: '15 m Mountainous Cape Horn Breakers',
    gateType: 'cape',
    brief:
      'Passing Point Nemo—2,688 km from the nearest human—before rounding Cape Horn, the Mount Everest of solo sailing, where Pacific swells compress violently across the shelf.',
  },
  {
    id: 7,
    name: 'Atlantic Ascent & Les Sables Finish',
    region: 'Falklands → Azores → Biscay Return',
    distanceNm: 7100,
    cumulativeNm: 30000,
    estDays: 'Days 187 – 250+',
    coordinates: '51°41′S 57°51′W → 46°29′N 01°47′W',
    lat: 16.0,
    lon: -33.0,
    videoTimestampSec: 26.2,
    windSystem: 'Pampero Winds → Trade Winds → Biscay Home',
    seaState: 'Tropical Heat to Spring Atlantic Swells',
    gateType: 'finish',
    brief:
      'Seven thousand miles north through every ocean climate once more. Fatigue and barnacle drag challenge boat and skipper before the emotional return up the Les Sables channel.',
  },
];

export const TECH_RULES = [
  {
    category: 'Navigation',
    allowed: 'Brass marine sextant, paper ocean charts, Nautical Almanac, mechanical chronometer',
    banned: 'GPS chartplotters, digital waypoints, electronic chart displays',
  },
  {
    category: 'Steering',
    allowed: 'Mechanical windvane self-steering & hand-trimmed sheets',
    banned: 'Electric autopilots, hydraulic actuators, digital heading sensors',
  },
  {
    category: 'Communications',
    allowed: 'HF/SSB voice radio, weather fax, sealed emergency satellite tracker (GGR HQ only)',
    banned: 'Starlink/internet broadband, routing software, GRIB weather downloads',
  },
  {
    category: 'Vessel Design',
    allowed: 'Pre-1988 full-keel production fiberglass hulls, 32–36 ft LOA',
    banned: 'Carbon foils, canting keels, lightweight modern racing hulls',
  },
];

export const SKIPPER_TIMELINE = [
  {
    period: '2012 – 2017',
    title: 'Five Years Aboard Gaia (1969 Dufour Arpège 30)',
    detail:
      'Lived aboard full-time, sailing single-handed throughout the Lesser Antilles and completing a solo Atlantic crossing in 2014 before Hurricane Irma destroyed Gaia in the BVI in 2017.',
  },
  {
    period: '2017',
    title: '2,000 NM Hobie Cat 15 with Bamboo Mast',
    detail:
      'Sailed double-handed from Saint Maarten to Nassau aboard a beach catamaran fitted with a bamboo mast and traditional crab-claw sail—pure ingenuity on the open ocean.',
  },
  {
    period: '2018 – 2024',
    title: 'Pacific Deliveries, Myanmar & Arctic Svalbard',
    detail:
      'Skippered a catamaran from Grenada to Brisbane via Panama and the Pacific islands, ran charters in Myanmar’s Mergui Archipelago, and served as first mate aboard expedition yacht Qilak across Norway, Svalbard & multiple Barents Sea crossings.',
  },
  {
    period: '2026 – 2027',
    title: 'Yacht Acquisition & Spanish Refit',
    detail:
      'Source an approved Endurance 35 or Cape George 36, complete heavy-weather structural & windvane refit in Spain before the end of 2027, and launch Title Partner Co-Skipper media.',
  },
  {
    period: '2028 – 2030',
    title: 'Qualifying Miles & September 8, 2030 Start',
    detail:
      'Solo ocean sea trials, corporate leadership engagements, VIP hospitality build-up, and crossing the Les Sables-d’Olonne start line on the 30,000-mile circumnavigation.',
  },
];

export const ODYSSEY_BENEFITS: SponsorshipBenefit[] = [
  {
    id: 'campaign-naming',
    title: 'Campaign Naming Rights',
    subtitle: '"[Brand] – Carlos Torre – Golden Globe Race"',
    icon: 'Award',
    highlight: 'Global Leaderboard & Official Press Identity',
    detail:
      'Your brand becomes the primary title across all official Golden Globe Race communications, live tracking maps, press releases, and global podium broadcasts.',
  },
  {
    id: 'boat-naming',
    title: 'Boat Naming & Sail Rights',
    subtitle: 'Hull Topsides + Full Mainsail Crest',
    icon: 'Sailboat',
    highlight: '250+ Days Moving Ocean Billboard',
    detail:
      'Whether Carlos selects the Cape George 36 or Endurance 35, your brand name commands the hull and main canvas—captured in every film-gate drone shoot and Southern Ocean wave frame.',
  },
  {
    id: 'co-skipper-series',
    title: '"Co-Skipper" Content Series',
    subtitle: 'Multi-Year High-Production Documentary Engine',
    icon: 'Film',
    highlight: 'Refit Diaries · Fireside Chats · Monthly Sat Updates',
    detail:
      'Raw, authentic storytelling built for your channels: Spanish boatyard refit episodes, pre-departure Fireside Chats with Carlos, and monthly satellite-linked ocean dispatches.',
  },
  {
    id: 'vip-hospitality',
    title: 'Ultimate VIP Hospitality',
    subtitle: "Les Sables-d'Olonne Start & Finish Line Access",
    icon: 'Compass',
    highlight: 'Exclusive Skipper’s Dinner & Private Hospitality',
    detail:
      'Host executives and key clients inside private Les Sables-d’Olonne dockside spaces, attend the intimate pre-departure Skipper’s Dinner, and celebrate in your dedicated finish-line lounge.',
  },
  {
    id: 'thought-leadership',
    title: 'Corporate & Thought Leadership',
    subtitle: 'Executive Keynotes & Team Resilience Workshops',
    icon: 'Mic',
    highlight: 'Pre-Race & Post-Race Annual Speaking Slate',
    detail:
      'Carlos translates solo navigation, extreme risk preparation, and 250-day mental endurance into unforgettable corporate leadership talks before departure and after landfall.',
  },
  {
    id: 'product-validation',
    title: 'Product Integration & Testing',
    subtitle: 'Extreme Real-World R&D Validation',
    icon: 'ShieldCheck',
    highlight: 'Tested in 60-Knot Southern Ocean Conditions',
    detail:
      'Outdoor apparel, technical hardware, marine tools, or nutrition products are integrated directly into Carlos’s mandatory kit and stress-tested at Point Nemo and Cape Horn.',
  },
  {
    id: 'legacy-philanthropy',
    title: 'Legacy & Ocean Philanthropy',
    subtitle: 'Purpose-Driven School & Charity Activation',
    icon: 'HeartHandshake',
    highlight: 'Youth Maritime Education & CSR Alignment',
    detail:
      'Co-design educational outreach connecting schools and charitable partners directly to Carlos’s analog voyage, elevating your corporate social responsibility narrative worldwide.',
  },
];

/**
 * The funding plan. Every sponsorship amount and count shown anywhere in the app is derived from
 * this object: change a figure here and every card, label, the print brief and the inquiry form follow.
 * (Nautical-mile pledge figures are separate: see NAUTICAL_MILE_MILESTONES.)
 */
export const FUNDING_PLAN = {
  totalEur: 2_500_000,
  years: 3,
  titleMinEur: 1_500_000,
  titlePositions: 1,
  principalEur: 500_000,
  principalPositions: 1,
  sailPartnerEur: 100_000,
  sailPartnerPositions: 5,
  supportingMinEur: 10_000,
  supportingMaxEur: 50_000,
} as const;

/**
 * Formats a euro amount. "full" gives "€1,500,000"; "short" gives "€1.5M", "€500k", "€10k".
 */
export function formatEur(amount: number, style: 'full' | 'short' = 'full'): string {
  if (style === 'full') return `€${amount.toLocaleString('en-US')}`;
  if (amount >= 1_000_000) {
    const m = amount / 1_000_000;
    return `€${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    const k = amount / 1_000;
    return `€${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `€${amount}`;
}

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/** Spells out small counts ("three"); larger numbers stay as digits. */
export function numberWord(n: number): string {
  return NUMBER_WORDS[n] ?? String(n);
}

/** Share of the campaign total, in whole percent. */
export function shareOfTotal(amountEur: number): number {
  return Math.round((amountEur / FUNDING_PLAN.totalEur) * 100);
}

const FP = FUNDING_PLAN;

/** The title tier's label in the inquiry form. Every "become title partner" button passes this value. */
export const TITLE_TIER_LABEL = `Odyssey Partner — Exclusive Title Sponsorship (${formatEur(FP.titleMinEur, 'short')}+)`;

/** The title partner's amount where there is room: "€1,500,000+". */
export const TITLE_AMOUNT_LABEL = `${formatEur(FP.titleMinEur)}+`;

/** The sail-partner promise is made subject to the race organiser's advertising rules (not yet checked against the Notice of Race). */
export const SAIL_RULES_CAVEAT = "subject to the race organiser's advertising rules";

/** Prefix of the nautical-mile pledge option; the pledge bar appends the chosen distance and amount. */
export const NAUTICAL_MILE_TIER_LABEL = 'Nautical Mile Expedition Patron';

/** The three cash commitments that make up the campaign total, in display order. */
export const FUNDING_COMPOSITION = [
  {
    id: 'title',
    label: 'Odyssey Partner (title)',
    detail: `${FP.titlePositions} × ${TITLE_AMOUNT_LABEL}`,
    amountEur: FP.titleMinEur * FP.titlePositions,
    color: '#D4A253',
  },
  {
    id: 'principal',
    label: 'Principal Partner',
    detail: `${FP.principalPositions} × ${formatEur(FP.principalEur)}`,
    amountEur: FP.principalEur * FP.principalPositions,
    color: '#F0C97E',
  },
  {
    id: 'sail',
    label: 'Sail Partners',
    detail: `${FP.sailPartnerPositions} × ${formatEur(FP.sailPartnerEur)}`,
    amountEur: FP.sailPartnerEur * FP.sailPartnerPositions,
    color: '#E85D2A',
  },
] as const;

// The three commitments must add up to the campaign total. Change them together.
if (FUNDING_COMPOSITION.reduce((sum, part) => sum + part.amountEur, 0) !== FP.totalEur) {
  console.warn('FUNDING_PLAN: title, principal and sail-partner amounts do not add up to totalEur.');
}

/** What the campaign budget pays for. Categories only: no split by amount has been set. */
export const BUDGET_COVERS = [
  'Buying the boat and upgrading it: refit, rig, sails and safety equipment',
  `${numberWord(FP.years)[0].toUpperCase()}${numberWord(FP.years).slice(1)} seasons of sea trials: testing and re-testing before the start`,
  `Carlos working on the campaign full time: ${numberWord(FP.years)} years of preparation, then the race`,
  'Race entry, logistics and telling the story',
  'A contingency reserve, because an old boat and a 30,000-mile course always bring unplanned costs',
];

export const SUPPORTING_TIERS: SupportingTier[] = [
  {
    id: 'principal-partner',
    name: 'Principal Partner',
    badge: 'STRATEGIC PORTFOLIO',
    allocation: formatEur(FP.principalEur),
    availability: `${FP.principalPositions} available`,
    inquiryLabel: `Principal Partner (${formatEur(FP.principalEur, 'short')})`,
    summary:
      `The campaign’s second voice after the title partner: your brand on the hull aft quarters and the crew kit, with its own content, hospitality and speaking programme across the whole campaign, from the refit to the finish.`,
    deliverables: [
      'Secondary hull branding on the aft quarters & crew foul-weather kit placement',
      'Co-branded campaign stories, film-gate mentions & a content plan for your own channels',
      'Hospitality for your guests at the start and finish in Les Sables-d’Olonne, with skipper meet-and-greet',
      'Speaking events with Carlos for your teams and clients before and after the race',
      'Full commercial image rights to refit, sea-trial & ocean photography and film',
    ],
    accent: 'brass',
  },
  {
    id: 'sail-partner',
    name: 'Sail Partner',
    badge: 'YOUR LOGO ON A SAIL',
    allocation: `${formatEur(FP.sailPartnerEur)} per sail`,
    availability: `${FP.sailPartnerPositions} positions`,
    inquiryLabel: `Sail Partner (${formatEur(FP.sailPartnerEur, 'short')} per sail)`,
    summary:
      `Your logo is carried on one of the boat’s sails, ${SAIL_RULES_CAVEAT}: seen in the start and finish coverage, in film and drone footage and in the campaign’s own content.`,
    printNote: `Logo on one of the boat’s sails, ${SAIL_RULES_CAVEAT}`,
    deliverables: [
      `Your logo on one sail (headsail, staysail or downwind sail; position agreed with the campaign), in addition to the title partner’s mainsail and never replacing it, ${SAIL_RULES_CAVEAT}`,
      'Logo and partner story on the campaign website, newsletters & social channels',
      'Invitations to the start and finish in Les Sables-d’Olonne',
      'Rights to use campaign photography and film featuring your sail',
    ],
    accent: 'flare',
  },
  {
    id: 'official-supplier',
    name: 'Official Supplier',
    badge: 'CATEGORY EXCLUSIVITY',
    allocation: 'Equipment, Sails, Safety or Provisions + Activation',
    inquiryLabel: 'Official Supplier (Equipment / Category Exclusivity)',
    summary:
      'Exclusive category ownership for brands supplying essential expedition hardware—Dacron sails, windvane systems, safety rafts, foul-weather gear, or freeze-dried nutrition.',
    deliverables: [
      '"Official Supplier to Carlos Torre GGR 2030" category exclusivity',
      'Product-in-action documentary footage from the Southern Ocean',
      'Technical case-study validation from 30,000 solo miles',
      'Logo placement across website, race media kit & boat deck hatch',
    ],
    accent: 'mist',
  },
  {
    id: 'supporting-partner',
    name: 'Supporting Partner',
    badge: 'DIGITAL & SUPPORTER ACCESS',
    allocation: `${formatEur(FP.supportingMinEur)} – ${formatEur(FP.supportingMaxEur)}`,
    inquiryLabel: `Supporting Partner (${formatEur(FP.supportingMinEur, 'short')}–${formatEur(FP.supportingMaxEur, 'short')})`,
    summary:
      'The entry point for a commercial partnership: direct association with Carlos’s campaign across digital media, newsletters, and supporter merchandise.',
    deliverables: [
      'Brand crest on official campaign website & partner roster',
      'Recognition across supporter apparel & refit progress updates',
      'Quarterly campaign briefing & social tag amplification',
      'Invitation to pre-departure virtual Fireside Chat',
    ],
    accent: 'mist',
  },
];

/** The inquiry form's tier options, in ladder order. Built from the data so labels never drift. */
export const TIER_INQUIRY_OPTIONS: string[] = [
  TITLE_TIER_LABEL,
  ...SUPPORTING_TIERS.map((t) => t.inquiryLabel),
  NAUTICAL_MILE_TIER_LABEL,
];

export const NAUTICAL_MILE_MILESTONES = [
  { nm: 25, eur: 250, unlocks: 'Paper Ocean Charts & Nautical Almanac Set' },
  { nm: 100, eur: 1000, unlocks: 'Heavy-Duty Storm Hatch & Bronze Deadlight Refit' },
  { nm: 250, eur: 2500, unlocks: 'Custom Mechanical Windvane Self-Steering Spare Kit' },
  { nm: 500, eur: 5000, unlocks: 'Triple-Stitched Heavy-Weather Ocean Mainsail Panel' },
  { nm: 1000, eur: 10000, unlocks: 'Full Offshore Safety, Liferaft & EPIRB Commissioning' },
];
