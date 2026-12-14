import { BarChart3, Globe2, Radio, TrendingUp, Users } from 'lucide-react';
import { MEDIA_GROWTH_ERAS } from '../data/campaignData';
import { t, UI_COPY, type Lang, type LocalizedText } from '../lib/i18n';

interface MediaImpactSectionProps {
  lang: Lang;
}

const IMPACT_PILLARS: Array<{
  icon: typeof BarChart3;
  metric: string | LocalizedText;
  label: LocalizedText;
  detail: LocalizedText;
}> = [
  {
    icon: BarChart3,
    metric: '€213M',
    label: {
      es: 'Valor Publicitario 2022–23 (+30%)',
      eu: '2022–23ko Hedabide Balioa (+%30)',
      en: '2022–23 Verified PR Value (+30%)',
    },
    detail: {
      es: 'Según el informe oficial de Meltwater, el retorno mediático subió casi un 30% respecto a los $185M de 2018 en más de 100 países.',
      eu: 'Meltwater txosten ofizialaren arabera, eragin mediatikoa ia %30 hazi zen 2018ko $185M-tik 100+ herrialdetan.',
      en: 'Audited by Meltwater across broadcast, print, and editorial sources in 100+ countries—up nearly 30% over 2018.',
    },
  },
  {
    icon: Users,
    metric: '240,000',
    label: {
      es: 'Visitantes en Les Sables (×2)',
      eu: 'Bisitariak Les Sablesen (×2)',
      en: 'Les Sables Village Visitors (2×)',
    },
    detail: {
      es: 'La Villa de Salida duplicó asistencia en 2022–23 frente a 2018, consolidando un escenario excepcional para diplomacia turística y empresarial.',
      eu: 'Irteera-hiriak 2018ko bisitari kopurua bikoiztu zuen 2022–23an, turismo eta diplomaziarako agertoki paregabea sortuz.',
      en: 'Start Village footfall doubled vs 2018, offering Basque Country tourism & institutional delegations massive live public reach.',
    },
  },
  {
    icon: Globe2,
    metric: '19M + 1.2M',
    label: {
      es: 'Vistas Web y Tracker YB en Vivo',
      eu: 'Web Ikuspegiak eta YB Trackerra',
      en: 'Website Views & Live YB Tracker',
    },
    detail: {
      es: '19 millones de páginas vistas (4,4M visitas únicas), 1,2M usuarios en el mapa YB (65.000 apps), 5,2M impresiones en X y 3,2M+ en YouTube.',
      eu: '19 milioi orrialde-ikuspegi (4,4M bisita bakar), 1,2M erabiltzaile YB mapan (65.000 app) eta 3,2M+ ikustaldi YouTuben.',
      en: '19M page views (4.4M unique visits), 1.2M Yellowbrick tracker visits (65K app users), 5.2M X impressions & 3.2M+ YouTube views.',
    },
  },
  {
    icon: Radio,
    metric: { es: 'Auge 2026', eu: '2026 Gorakada', en: '2026 Surge' },
    label: {
      es: 'Canal “GGR Window” en Directo',
      eu: '“GGR Window” Zuzenean 2026an',
      en: 'Live 2026 “GGR Window” Boom',
    },
    detail: {
      es: 'La edición iniciada en septiembre de 2026 estrena retransmisión unidireccional 24/7 desde a bordo sin alterar las reglas analógicas de 1968.',
      eu: '2026ko irailean hasitako edizioak 24/7 ontzi-barneko leihoa estreinatu du, 1968ko arau analogikoak hautsi gabe.',
      en: 'Launched Sept 2026 with continuous one-way onboard live streams—fuelling surging digital fan growth ahead of the 2030 cycle.',
    },
  },
];

const CONTENT_PHASES: Array<{
  phase: string;
  title: LocalizedText;
  copy: LocalizedText;
}> = [
  {
    phase: 'FASE 01 · 2026–2027',
    title: {
      es: 'Presupuesto Auditado y Web Personal',
      eu: 'Aurrekontu Zehatza eta Web Pertsonala',
      en: 'Detailed Budget & Adventure Hub',
    },
    copy: {
      es: 'Cierre transparente de costes, lanzamiento de la plataforma narrativa personal de Carlos, comunidad en redes y selección del casco ideal.',
      eu: 'Kostuen itxiera gardena, Carlosen abentura-webaren eta sare sozialen abiatzea eta krosko egokienaren aukeraketa.',
      en: 'Itemized budget audit, launch of Carlos’s personal adventure chronicle & social channels, and hull acquisition selection.',
    },
  },
  {
    phase: 'FASE 02 · 2027–2029',
    title: {
      es: 'Refit Local y Cultura Vasca',
      eu: 'Bertako Refita eta Kultur Zikloa',
      en: 'Turnkey Refit & Cultural Tour',
    },
    copy: {
      es: 'Adecuación estricta a 1968 en astilleros cantábricos, pruebas en el Golfo de Vizcaya y encuentros en Itsasmuseum, Getaria e ikastolas.',
      eu: '1968ko araura egokitzea Kantauriko ontzioletan, itsas probak eta topaketak Itsasmuseumen, Getarian eta ikastoletan.',
      en: '1968-compliant structural refit in Basque/Cantabrian yards, Bay of Biscay trials, and museum/school roadshows.',
    },
  },
  {
    phase: 'FASE 03 · 09/2030–2031',
    title: {
      es: '250+ Días: Minnehaha Euskadi',
      eu: '250+ Egun: Minnehaha Euskadi',
      en: '250+ Days Non-Stop World Stage',
    },
    copy: {
      es: 'Hospitalidad institucional en Les Sables-d’Olonne, seguimiento diario del tracker, puertas de Ciudad del Cabo y Hobart y paso por Hornos.',
      eu: 'Harrera instituzionala Les Sables-d’Olonnen, trackerraren jarraipena, Lurmutur Hiria, Hobart eta Hornosko paso historikoa.',
      en: 'Les Sables VIP start, live global tracker leadership, Cape Town & Hobart 16mm film drops, and Cape Horn coverage.',
    },
  },
  {
    phase: 'FASE 04 · 2031+',
    title: {
      es: 'Archivo Permanente en Euskadi',
      eu: 'Ondare Iraunkorra Euskadin',
      en: 'Permanent Civic & Museum Legacy',
    },
    copy: {
      es: 'Arribada triunfal a puertos vascos, largometraje documental y continuidad viva junto al Euskadi Europa 93 BBK de José Luis de Ugarte.',
      eu: 'Harrera historikoa euskal portuetan, dokumentala eta José Luis de Ugarteren Euskadi Europa 93 BBKrekin lotura iraunkorra.',
      en: 'Basque homecoming flotilla, documentary feature film, and lasting exhibition beside Ugarte’s Euskadi Europa 93 BBK.',
    },
  },
];

export function MediaImpactSection({ lang }: MediaImpactSectionProps) {
  return (
    <section id="media-impact" className="relative py-20 sm:py-28 bg-[#060F1C] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 font-mono-tech text-xs tracking-[0.2em] uppercase text-[#D4A253] mb-3">
              <TrendingUp className="w-4 h-4" />
              {t(UI_COPY.media.eyebrow, lang)}
            </div>
            <h2 className="font-display text-4xl sm:text-5xl font-semibold text-[#F4F1EA] leading-[1.06]">
              {t(UI_COPY.media.headline1, lang)}
              <br />
              <span className="italic text-[#F0C97E]">{t(UI_COPY.media.headline2, lang)}</span>
            </h2>
          </div>

          <p className="text-sm text-[#9CB0C9] max-w-md leading-relaxed">
            {t(UI_COPY.media.intro, lang)}
          </p>
        </div>

        {/* 4 Impact Proof Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {IMPACT_PILLARS.map((card, idx) => {
            const Icon = card.icon;
            const metricDisplay = typeof card.metric === 'string' ? card.metric : t(card.metric, lang);
            return (
              <div
                key={idx}
                className="rounded-3xl bg-[#081424] border border-white/10 p-6 space-y-3 hover:border-[#D4A253]/40 transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-[#D4A253]/12 border border-[#D4A253]/30 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-[#D4A253]" />
                </div>
                <div className="font-display text-4xl font-semibold text-[#F0C97E] leading-none">
                  {metricDisplay}
                </div>
                <div className="text-sm font-semibold text-[#F4F1EA]">{t(card.label, lang)}</div>
                <p className="text-xs text-[#9CB0C9] leading-relaxed">{t(card.detail, lang)}</p>
              </div>
            );
          })}
        </div>

        {/* Surging Trajectory Breakdown & Growth Chart */}
        <div className="rounded-3xl bg-[#081424] border border-[#D4A253]/30 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
              {t(UI_COPY.media.trajectoryTitle, lang)}
            </h3>
            <span className="font-mono-tech text-[11px] px-3 py-1 rounded-full bg-[#157A4B]/20 border border-[#157A4B]/50 text-[#4ADE80]">
              +30% PR · 2× ATTENDANCE · 2026 LIVE
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {MEDIA_GROWTH_ERAS.map((item) => (
              <div
                key={item.era}
                className="rounded-2xl bg-[#040B14]/85 border border-white/10 p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-xs font-bold text-[#F0C97E]">{item.era}</span>
                    <span className="font-mono-tech text-[10px] px-2.5 py-0.5 rounded-full bg-[#D4A253]/12 border border-[#D4A253]/35 text-[#D4A253]">
                      {t(item.badge, lang)}
                    </span>
                  </div>
                  <div className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
                    {t(item.prValue, lang)}
                  </div>
                  <div className="font-mono-tech text-[11px] text-[#E85D2A]">{t(item.villageVisitors, lang)}</div>
                  <p className="text-xs text-[#9CB0C9] leading-relaxed">{t(item.digitalHighlight, lang)}</p>
                </div>

                <div className="h-2 w-full rounded-full bg-[#0E1E33] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#D4A253] via-[#E85D2A] to-[#4ADE80]"
                    style={{ width: `${item.barPct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Multi-Year Campaign Timeline */}
        <div className="rounded-3xl bg-[#040B14] border border-[#D4A253]/25 p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#F4F1EA]">
              {t(UI_COPY.media.phasesTitle, lang)}
            </h3>
            <span className="font-mono-tech text-xs text-[#D4A253]">{t(UI_COPY.media.phasesBadge, lang)}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {CONTENT_PHASES.map((p) => (
              <div key={p.phase} className="rounded-2xl bg-[#081424]/90 border border-white/10 p-4 space-y-2.5">
                <div className="font-mono-tech text-[10px] tracking-[0.16em] text-[#E85D2A]">{p.phase}</div>
                <div className="font-display text-xl font-semibold text-[#F4F1EA]">{t(p.title, lang)}</div>
                <p className="text-xs text-[#9CB0C9] leading-relaxed">{t(p.copy, lang)}</p>
                <div className="h-1 w-full rounded-full bg-[#0E1E33] overflow-hidden">
                  <div className="h-full w-full bg-gradient-to-r from-[#D4A253] to-[#E85D2A]" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
