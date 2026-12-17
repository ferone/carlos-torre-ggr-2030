import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Download, Heart, Minus, Plus } from 'lucide-react';
import {
  basque,
  budget,
  FUNDING_PLAN,
  milestones,
  packages,
  pdfPath,
  sources,
  type Tier,
} from '../data/campaignData';
import { copy, formatEur, localNumber, type Lang } from '../lib/i18n';

type Props = { lang: Lang; contact: (tier: Tier) => void; donate: () => void; raised: number | null };

export function Story({ lang }: { lang: Lang }) {
  const t = copy(lang);
  return (
    <section className="story paper">
      <div className="wrap section">
        <div className="story-intro">
          <div>
            <div className="eyebrow">
              <i />
              {t('Life on board', 'La vida a bordo', 'Bizitza ontzian')}
            </div>
            <h2>
              {t('The sky is', 'El cielo es', 'Zerua da')} <em>{t('the chart.', 'la carta.', 'mapa.')}</em>
            </h2>
            <p>
              {t(
                'At local noon, Carlos can measure the sun’s altitude with a sextant, consult his almanac and mark his latitude on paper. A windvane holds the course while he sleeps in short intervals, cooks or makes repairs.',
                'A mediodía, Carlos puede medir la altura del sol con un sextante, consultar el almanaque y trazar su latitud en la carta. Un piloto de viento mantiene el rumbo mientras duerme a intervalos, cocina o repara el barco.',
                'Eguerdian, Carlosek eguzkiaren garaiera neur dezake sextantearekin, almanaka kontsultatu eta latitudea paperean markatu. Haize-lemak norabidea mantentzen du, tarteka lo egiten, janaria prestatzen edo konponketak egiten dituen bitartean.',
              )}
            </p>
            <a className="text-link" href={sources.nor} target="_blank" rel="noreferrer">
              {t('Explore the 2030 rules', 'Consultar las reglas de 2030', 'Ikusi 2030eko arauak')}
              <ArrowUpRight size={16} />
            </a>
          </div>
          <img
            width="1344"
            height="756"
            src="/images/art/sextant-chartroom.webp"
            loading="lazy"
            alt={t(
              'Sextant, compass and paper charts',
              'Sextante, compás y cartas',
              'Sextantea, iparrorratza eta mapak',
            )}
          />
        </div>
        <div className="timeline">
          {milestones(lang).map(([year, label, detail]) => (
            <article key={year}>
              <small>{year}</small>
              <h3>{label}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function MediaImpact({ lang }: { lang: Lang }) {
  const t = copy(lang);
  return (
    <section className="media-band">
      <img className="media-photo" loading="lazy" src="/images/carlos/carlos-arctic-lookout.webp" alt="" />
      <div className="wrap section">
        <div className="eyebrow">
          <i />
          {t(
            'Race audience · 2022–23',
            'Audiencia de la regata · 2022–23',
            'Estropadaren audientzia · 2022–23',
          )}
        </div>
        <h2>
          {t('A global', 'Una audiencia', 'Mundu osoko')}{' '}
          <em>{t('audience', 'internacional', 'publikoa')}</em>
        </h2>
        <div className="media-stats">
          {[
            [
              localNumber(4, lang) + 'M',
              t('Unique website visits', 'Visitas únicas a la web', 'Webguneko bisita bakarrak'),
            ],
            [
              localNumber(1.2, lang) + 'M',
              t(
                'Unique tracker page visits',
                'Visitas únicas al seguimiento',
                'Jarraipen orriko bisita bakarrak',
              ),
            ],
            [
              localNumber(240000, lang),
              t('Race village visitors', 'Visitas a la villa de la regata', 'Estropada herriko bisitariak'),
            ],
          ].map(([n, label]) => (
            <div key={n}>
              <strong>{n}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <p className="disclosure">
          {t(
            'These figures cover the entire 2022 race. Results for one campaign or future edition will differ.',
            'Datos del conjunto de la edición 2022. Los resultados de cada campaña y edición pueden variar.',
            '2022ko estropada osoko datuak. Kanpaina eta edizio bakoitzeko emaitzak aldatu egiten dira.',
          )}{' '}
          <a href={sources.media} target="_blank" rel="noreferrer">
            GGR Media Analysis · p. 2 <ArrowUpRight size={14} />
          </a>
        </p>
      </div>
    </section>
  );
}

export default function SponsorshipSection({ lang, donate, contact, raised }: Props) {
  const t = copy(lang);
  const F = FUNDING_PLAN;
  const offers = packages(lang);
  const [selected, expand] = useState<Tier | null>(basque ? 'institution' : 'title');
  const top = offers.filter((o) => o.count);
  const ordered = basque ? [offers[5], ...offers.slice(0, 5)] : offers;
  const goal = formatEur(F.totalEur, lang);
  const short = formatEur(F.totalEur, lang, true);
  return (
    <>
      <section id="partners" className="partnership paper">
        <div className="wrap section">
          <div className="ask">
            <div>
              <div className="eyebrow">
                <i />
                {t('The funding goal', 'Objetivo de financiación', 'Finantzaketa helburua')}
              </div>
              <h2>
                {short} <em>{t('to race', 'para competir', 'lehiatzeko')}</em>
              </h2>
              <p className="standfirst">
                {t(
                  'Help fund three years of preparation and the race itself. Choose a partnership, supply equipment or make a personal contribution.',
                  'Ayuda a financiar tres años de preparación y la propia regata. Elige un patrocinio, aporta material o haz una contribución personal.',
                  'Lagundu hiru urteko prestaketa eta estropada bera finantzatzen. Babesle izan, materiala eman edo ekarpen pertsonala egin.',
                )}
              </p>
              <div className="actions">
                <button className="action navy" onClick={() => contact(basque ? 'institution' : 'title')}>
                  {t('Request a meeting', 'Solicitar reunión', 'Eskatu bilera')}
                  <ArrowUpRight size={17} />
                </button>
                <button className="action outline" onClick={donate}>
                  <Heart size={16} />
                  {t('Donate', 'Donar', 'Dohaintza')}
                </button>
              </div>
            </div>
            <div className="funding">
              <h3>{t('Proposed funding mix', 'Propuesta de financiación', 'Finantzaketa proposamena')}</h3>
              <div className="mix">
                {top.map((o) => (
                  <div key={o.id} style={{ width: (100 * o.count * o.amount) / F.totalEur + '%' }}>
                    {Math.round((100 * o.count * o.amount) / F.totalEur)}%
                  </div>
                ))}
              </div>
              {top.map((o) => (
                <div className="funding-row" key={o.id}>
                  <span>{o.title}</span>
                  <b>
                    {o.count} × {formatEur(o.amount, lang)}
                  </b>
                </div>
              ))}
              <div className="funding-row total">
                <span>{t('Total target', 'Objetivo total', 'Helburu osoa')}</span>
                <b>{goal}</b>
              </div>
              <p className="disclosure">
                {t(
                  'Illustrative funding plan. Smaller contributions reduce the balance. In-kind support is tracked separately.',
                  'Plan orientativo. Las aportaciones menores reducen el saldo pendiente. El apoyo en especie se registra por separado.',
                  'Adibideko plana. Ekarpen txikiek falta den kopurua murrizten dute. Gauzazko ekarpenak bereizita jasotzen dira.',
                )}
              </p>
              {raised !== null && (
                <div className="raised">
                  <strong>
                    {formatEur(raised, lang)} {t('confirmed', 'confirmados', 'baieztatuta')}
                  </strong>
                  <progress value={raised} max={F.totalEur} />
                </div>
              )}
            </div>
          </div>
          <details className="budget">
            <summary>
              {t('Where the money goes', 'Destino de los fondos', 'Zertarako erabiliko da dirua')}
              <Plus />
            </summary>
            <div>
              {budget(lang).map(([title, desc]) => (
                <div key={title}>
                  <b>{title}</b>
                  <p>{desc}</p>
                </div>
              ))}
            </div>
            <small>
              {t(
                'Allocations will follow the vessel survey and supplier quotes.',
                'Las partidas se concretarán con el peritaje y las ofertas de proveedores.',
                'Zenbatekoak ontzia aztertu eta hornitzaileen eskaintzak jaso ondoren zehaztuko dira.',
              )}
            </small>
          </details>
          <div className="offer-grid">
            <div>
              <div className="eyebrow">
                <i />
                {t('Partnerships', 'Patrocinios', 'Babesletzak')}
              </div>
              <h2>
                {t('Find your', 'Elige tu', 'Zure')} <em>{t('role', 'papel', 'lekua')}</em>
              </h2>
              <p>
                {t(
                  'Discuss a tailored package or request a review copy for your board.',
                  'Solicita una propuesta a medida o descarga el dosier para tu comité.',
                  'Eskatu neurriko proposamena edo deskargatu txostena zure batzordearentzat.',
                )}
              </p>
              <a className="text-link" href="#dossier">
                {t('Download materials', 'Descargar documentación', 'Deskargatu agiriak')}
                <ArrowDownRight />
              </a>
            </div>
            <div>
              {ordered.map((o) => (
                <article className="tier" key={o.id}>
                  <button
                    aria-expanded={selected === o.id}
                    onClick={() => expand(selected === o.id ? null : o.id)}
                  >
                    <span>{o.title}</span>
                    <strong>{o.price}</strong>
                    {selected === o.id ? <Minus /> : <Plus />}
                  </button>
                  {selected === o.id && (
                    <div>
                      <p>{o.detail}</p>
                      <button className="text-link" onClick={() => contact(o.id)}>
                        {t('Discuss this option', 'Consultar esta opción', 'Aukera honi buruz galdetu')}
                        <ArrowUpRight size={17} />
                      </button>
                    </div>
                  )}
                </article>
              ))}
              <p className="disclosure">
                {t(
                  'Packages are proposals. Branding is subject to organiser approval and the sponsor supplement. Sail partnerships do not guarantee individual logo placements.',
                  'Los paquetes son propuestas. Se requiere autorización y suplemento de patrocinio. Las colaboraciones de vela no garantizan un espacio para cada marca.',
                  'Paketeak proposamenak dira. Antolatzailearen baimena eta babesagatiko gehigarria behar dira. Bela lankidetzek ez dute marka bakoitzarentzako tokia bermatzen.',
                )}
              </p>
            </div>
          </div>
        </div>
      </section>
      {basque && (
        <section id="institution" className="public-programme">
          <div className="wrap section">
            <div className="eyebrow">
              <i /> Euskadi · 2030
            </div>
            <h2>
              {t('A public programme', 'Un programa público', 'Programa publikoa')}{' '}
              <em>{t('for Euskadi', 'para Euskadi', 'Euskadirentzat')}</em>
            </h2>
            <div className="programme-grid">
              {[
                [
                  t('Classrooms', 'Aulas', 'Ikasgelak'),
                  t(
                    'Bilingual celestial navigation workshops with Basque schools. Record schools reached, attendance and feedback.',
                    'Talleres bilingües de navegación astronómica en centros vascos. Medir centros, asistencia y valoración.',
                    'Nabigazio astronomikoko tailer elebidunak euskal ikastetxeetan. Ikastetxeak, parte-hartzea eta balorazioa neurtu.',
                  ),
                ],
                [
                  t('Maritime industry', 'Industria naval', 'Ontzigintza'),
                  t(
                    'Invite yards, training centres and suppliers to technical sessions. Document local contracts and spending.',
                    'Invitar a astilleros, centros formativos y proveedores a sesiones técnicas. Documentar contratos y gasto local.',
                    'Ontziolak, ikastetxeak eta hornitzaileak saio teknikoetara gonbidatu. Tokiko kontratuak eta gastuak dokumentatu.',
                  ),
                ],
                [
                  t('Accountability', 'Rendición de cuentas', 'Kontuak ematea'),
                  t(
                    'Set milestones, evidence requirements and review dates before commitment. Report delivery and expenditure against plan.',
                    'Acordar hitos, evidencias y revisiones antes del compromiso. Informar de ejecución y gastos frente al plan.',
                    'Konpromisoa hartu aurretik mugarriak, frogak eta berrikuspenak adostu. Egindakoa eta gastuak planarekin alderatu.',
                  ),
                ],
              ].map(([title, detail]) => (
                <article key={title}>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                </article>
              ))}
            </div>
            <button className="action navy" onClick={() => contact('institution')}>
              {t(
                'Request an institutional briefing',
                'Solicitar reunión institucional',
                'Eskatu erakunde bilera',
              )}
              <ArrowUpRight size={18} />
            </button>
            <p className="disclosure">
              {t(
                'Independent proposal. No public funding or government endorsement is implied.',
                'Propuesta independiente, sin financiación pública ni respaldo institucional confirmados.',
                'Proposamen independentea. Ez dago finantzaketa publikorik edo erakundeen babesik baieztatuta.',
              )}
            </p>
          </div>
        </section>
      )}
      <section id="dossier" className="dossier">
        <div className="wrap section">
          <div>
            <div className="eyebrow">
              <i />
              {t('Partner materials', 'Documentación', 'Agiriak')}
            </div>
            <h2>
              {t('Take the', 'Descarga la', 'Deskargatu')}{' '}
              <em>{t('proposal', 'propuesta', 'proposamena')}</em>
            </h2>
            <p>
              {t(
                'A complete briefing for your team, from the skipper’s record to investment, rights, timeline and reporting.',
                'Un dosier para tu equipo con la experiencia del patrón, inversión, derechos, calendario y seguimiento.',
                'Zure talderako txostena, patroiaren esperientzia, inbertsioa, eskubideak, egutegia eta jarraipena jasotzen dituena.',
              )}
            </p>
            <div className="actions">
              <a className="action primary" download href={pdfPath(lang)}>
                <Download size={18} />
                {t('Full dossier', 'Dosier completo', 'Txosten osoa')} · 16p
              </a>
              <a className="action ghost" download href={pdfPath(lang, true)}>
                {t('Summary', 'Resumen', 'Laburpena')} · 2p <Download size={16} />
              </a>
            </div>
            <a className="text-link" href="#yacht-studio">
              {t('Create a branded edition', 'Crear edición personalizada', 'Sortu zure edizioa')}{' '}
              <ArrowUpRight size={16} />
            </a>
          </div>
          <a
            href={pdfPath(lang)}
            target="_blank"
            rel="noreferrer"
            className="book"
            aria-label={t('Preview dossier', 'Ver dosier', 'Ikusi txostena')}
          >
            <img
              loading="lazy"
              src={pdfPath(lang).replace('.pdf', '.webp')}
              alt="Carlos Torre · Golden Globe Race 2030"
            />
          </a>
        </div>
      </section>
    </>
  );
}
