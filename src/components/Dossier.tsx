import type { ReactNode } from 'react';
import {
  basque,
  budget,
  FUNDING_PLAN as F,
  milestones,
  packages,
  pdfPath,
  site,
  sources,
} from '../data/campaignData';
import { copy, formatEur, localNumber, type Lang } from '../lib/i18n';
import { Chart } from './Chart';
import { designs } from '../lib/yacht/lines';
import QRCode from 'qrcode';
import '../styles/dossier.css';

const issue = '2026.12';
function QR({ url }: { url: string }) {
  const symbol = QRCode.create(url, { errorCorrectionLevel: 'M' }).modules;
  const path = Array.from(symbol.data, (v, i) =>
    v ? 'M' + (i % symbol.size) + ' ' + Math.floor(i / symbol.size) + 'h1v1h-1Z' : '',
  ).join('');
  return (
    <svg
      className="qr"
      viewBox={[-4, -4, symbol.size + 8, symbol.size + 8].join(' ')}
      shapeRendering="crispEdges"
      aria-label={url}
    >
      <rect x="-4" y="-4" width="100%" height="100%" fill="white" />
      <path d={path} fill="#071c2a" />
    </svg>
  );
}

type SheetProps = { id?: string; name: string; title: string; children: ReactNode; className?: string };
function Sheet({ id, name, title, children, className = '' }: SheetProps) {
  return (
    <section id={id} className={'sheet ' + className}>
      <header>
        <span>
          Carlos Torre <b>/</b> {basque ? 'Euskadi' : 'GGR'} 2030
        </span>
        <span>{name}</span>
      </header>
      <h2>{title}</h2>
      {children}
      <footer>
        <span>Golden Globe Race 2030 · {issue}</span>
        <b />
      </footer>
    </section>
  );
}
function Pairs({ items }: { items: string[][] }) {
  return (
    <div className="pair-list">
      {items.map(([a, b]) => (
        <div key={a}>
          <strong>{a}</strong>
          <p>{b}</p>
        </div>
      ))}
    </div>
  );
}

export default function Dossier({ lang, brief }: { lang: Lang; brief: boolean }) {
  const t = copy(lang);
  const partner = basque
    ? t('Institutional proposal', 'Propuesta institucional', 'Erakundeentzako proposamena')
    : t('Partnership dossier', 'Dosier de patrocinio', 'Babesletza txostena');
  const goal = formatEur(F.totalEur, lang);
  const distance = localNumber(30000, lang);
  const offers = packages(lang);
  const funding = offers.filter((o) => o.count);
  const fullUrl = site + '/?lang=' + lang + '#partners';
  const provisional = t('Provisional entry', 'Inscripción provisional', 'Behin-behineko izen-ematea');
  const note = t(
    'Proposed terms. All race branding requires organiser approval and payment of the sponsor supplement.',
    'Términos propuestos. Toda presencia de marca requiere autorización de la organización y el pago del suplemento de patrocinio.',
    'Proposatutako baldintzak. Estropadako markek antolatzailearen baimena eta babesagatiko gehigarria ordaintzea behar dute.',
  );
  const summary = t('Executive summary', 'Resumen ejecutivo', 'Laburpen exekutiboa');
  const next = t('Request a meeting', 'Solicitar una reunión', 'Eskatu bilera');
  const contact = (
    <div className="doc-contact">
      <div>
        <h3>{next}</h3>
        <a href={fullUrl}>
          {site.split('//')[1]} / {lang.toUpperCase()}
        </a>
        <a href={sources.instagram}>Instagram · @carlosgoldenglobe</a>
        <a href={sources.profile}>
          {t('Official skipper profile', 'Ficha oficial del patrón', 'Patroiaren fitxa ofiziala')} ↗
        </a>
      </div>
      <a href={fullUrl}>
        <QR url={fullUrl} />
      </a>
    </div>
  );
  const cover = (
    <section className="sheet cover">
      <header>
        <span>
          Carlos Torre <b>/</b> 2030
        </span>
        <span>
          {lang.toUpperCase()} · {issue}
        </span>
      </header>
      <img className="cover-image" src="/images/art/atlantic.webp" alt="" />
      <div className="doc-kicker">{partner}</div>
      <h1>
        {basque ? 'Euskadi' : 'Carlos Torre'}
        <br />
        <em>Golden Globe Race 2030</em>
      </h1>
      <div className="doc-index">
        {[
          ['03', 'skipper', t('Skipper', 'Patrón', 'Patroia')],
          ['07', 'yachts', t('Yachts', 'Barcos', 'Ontziak')],
          ['11', 'funding', t('Funding', 'Financiación', 'Funtsak')],
          ['15', 'programme', t('Programme', 'Programa', 'Programa')],
          ['16', 'contact', t('Contact', 'Contacto', 'Harremana')],
        ].map(([number, key, label]) => (
          <a href={'#doc-' + key} key={key}>
            <b>{number}</b>
            {label}
          </a>
        ))}
      </div>
      <div className="cover-foot">
        <b>
          {basque ? 'Carlos Torre · ' : ''}
          {provisional}
        </b>
        <span>{goal}</span>
      </div>
    </section>
  );
  const executive = (
    <Sheet
      name={summary}
      title={
        basque
          ? t(
              'An ocean campaign for Euskadi',
              'Una campaña oceánica para Euskadi',
              'Itsas kanpaina Euskadirentzat',
            )
          : 'Carlos Torre · GGR 2030'
      }
      className="executive"
    >
      <p className="lead">
        {t(
          'Carlos Torre is seeking ' +
            goal +
            ' for three years of preparation and a solo, non-stop circumnavigation using traditional navigation.',
          'Carlos Torre busca ' +
            goal +
            ' para tres años de preparación y una vuelta al mundo en solitario, sin escalas y con navegación tradicional.',
          'Carlos Torrek ' +
            goal +
            ' bildu nahi ditu hiru urteko prestaketarako eta munduari bakarka eta geldialdirik gabe itzulia emateko, nabigazio tradizionala erabiliz.',
        )}
      </p>
      <div className="doc-numbers">
        <div>
          <strong>{distance}</strong>
          {t('Estimated nautical miles', 'Millas náuticas estimadas', 'Itsas milia inguru')}
        </div>
        <div>
          <strong>250+</strong>
          {t('Days at sea, estimated', 'Días estimados en el mar', 'Egun itsasoan, gutxi gorabehera')}
        </div>
        <div>
          <strong>08.09.30</strong>
          {t('Proposed start date', 'Salida prevista', 'Aurreikusitako irteera')}
        </div>
      </div>
      <Pairs
        items={[
          [
            t('Skipper', 'Patrón', 'Patroia'),
            t(
              '43,500 ocean and passage miles, including around 10,000 solo. An Atlantic crossing alone, a Pacific passage as skipper and Arctic expedition work.',
              '43.500 millas de travesía, unas 10.000 en solitario. Cruce del Atlántico en solitario, Pacífico como patrón y expediciones árticas.',
              '43.500 milia zeharkaldietan, 10.000 inguru bakarka. Atlantikoa bakarka, Pazifikoa patroi gisa eta espedizioak Artikoan.',
            ),
          ],
          [
            t('Readiness', 'Situación', 'Egoera'),
            provisional +
              '. ' +
              t(
                'Two candidate designs. Survey and purchase targeted by late 2027. Course and host port pending confirmation.',
                'Dos modelos candidatos. Objetivo de peritaje y compra antes de finalizar 2027. Recorrido y puerto por confirmar.',
                'Bi ontzi hautagai. 2027 amaierarako ikuskatu eta erostea da asmoa. Ibilbidea eta portua baieztatzeke.',
              ),
          ],
          [
            t('Partnership', 'Propuesta', 'Proposamena'),
            basque
              ? t(
                  'A public programme linking Basque schools, local boatyards and maritime heritage, with agreed outcomes and expenditure reports.',
                  'Programa público que conecta centros educativos, astilleros y patrimonio marítimo vasco, con objetivos acordados e informes de gasto.',
                  'Euskal ikastetxeak, ontziolak eta itsas ondarea lotzen dituen programa publikoa, adostutako helburuekin eta gastu txostenekin.',
                )
              : 'One lead partner, one principal partner and a set of sail partnerships. Other routes include technical supply, supporting partnerships and individual gifts.',
          ],
          [
            t('Decision requested', 'Solicitud', 'Eskaera'),
            t(
              'Nominate a contact for a scoping meeting. Review the budget, rights, evidence and milestones before any commitment.',
              'Designar un interlocutor para una reunión inicial. Revisar presupuesto, derechos, evidencias e hitos antes de cualquier compromiso.',
              'Hasierako bilerarako solaskide bat izendatu. Edozein konpromisoren aurretik aurrekontua, eskubideak, frogak eta mugarriak aztertu.',
            ),
          ],
        ]}
      />
      {brief ? (
        contact
      ) : (
        <img className="summary-photo" src="/images/carlos/carlos-tiller.jpg" alt="Carlos Torre" />
      )}
    </Sheet>
  );
  const commercial = (
    <Sheet
      id="doc-funding"
      name={partner}
      title={t('The funding proposal', 'Propuesta de financiación', 'Finantzaketa proposamena')}
    >
      <p className="lead">
        {goal} ·{' '}
        {t(
          'Campaign funding target',
          'Objetivo de financiación de la campaña',
          'Kanpainaren finantzaketa helburua',
        )}
      </p>
      <div className="doc-table">
        {(basque ? [offers[5], ...offers.slice(0, 5)] : offers).map((o) => (
          <div key={o.id}>
            <div>
              <strong>{o.title}</strong>
              <b>
                {o.count ? o.count + ' × ' : ''}
                {o.price}
              </b>
            </div>
            <p>{o.detail}</p>
          </div>
        ))}
      </div>
      {brief && (
        <p>
          {budget(lang)
            .map((row) => row[0])
            .join(' · ')}
        </p>
      )}
      <p className="doc-note">{note}</p>
      {brief && (
        <p className="doc-note">
          {t('Full dossier', 'Dosier completo', 'Txosten osoa')} ·{' '}
          <a href={site + pdfPath(lang)}>{site + pdfPath(lang)}</a>
        </p>
      )}
    </Sheet>
  );
  if (brief)
    return (
      <main className="publication brief">
        {executive}
        {commercial}
      </main>
    );
  const record = t('Sailing record', 'Experiencia náutica', 'Nabigazio esperientzia');
  const profile = (
    <Sheet id="doc-skipper" name={record} title="Carlos Torre" className="skipper-page">
      <img className="doc-photo" src="/images/carlos/carlos-helm.jpg" alt="Carlos Torre" />
      <p className="lead">
        {t(
          'After 18 days alone at sea, Carlos was glad to see land. He also wished the crossing had lasted longer.',
          'Tras 18 días en solitario, Carlos se alegró al ver tierra. También sintió que la travesía había terminado demasiado pronto.',
          '18 egun itsasoan bakarrik eman ondoren, Carlos poztu egin zen lurra ikustean. Aldi berean, zeharkaldia azkarregi amaitu zela sentitu zuen.',
        )}
      </p>
      <p>
        {t(
          'For five years, home was Gaia, a Dufour Arpège 30 built in 1969. Carlos took her across the Atlantic on his own in 2014. In the Lesser Antilles he learned to live with the boat, to fix what broke and to manage long hours on watch.',
          'Durante cinco años su casa fue el Gaia, un Dufour Arpège 30 de 1969. Con él cruzó el Atlántico en solitario en 2014. En las Antillas Menores aprendió a convivir con el barco, reparar averías y gestionar largas horas de guardia.',
          'Bost urtez Gaia ontzia izan zuen etxe, 1969ko Dufour Arpège 30 bat. Harekin Atlantikoa bakarka zeharkatu zuen 2014an. Antilla Txikietan ontzian bizitzen, matxurak konpontzen eta zaintza luzeak kudeatzen ikasi zuen.',
        )}
      </p>
      <p>
        {t(
          'He lost Gaia to Hurricane Irma in 2017. Now he wants to take the seamanship he learned aboard her around the world, navigating by the sun and stars.',
          'En 2017 perdió el Gaia a causa del huracán Irma. Ahora quiere dar la vuelta al mundo con lo que aprendió a bordo, orientándose por el sol y las estrellas.',
          '2017an Irma urakanak Gaia suntsitu zuen. Orain, ontzian ikasitakoarekin munduari itzulia eman nahi dio, eguzkia eta izarrak gidari hartuta.',
        )}
      </p>
      <p className="doc-note">
        <a href={sources.profile}>
          {t('Read the skipper profile', 'Ver la ficha del patrón', 'Irakurri patroiaren fitxa')} · Golden
          Globe Race ↗
        </a>
      </p>
    </Sheet>
  );

  const experience = (
    <Sheet
      name={record}
      title={t('From the tropics to the Arctic', 'Del trópico al Ártico', 'Tropikoetatik Artikora')}
    >
      <div className="doc-diptych people">
        <img src="/images/carlos/carlos-fjord.jpg" alt="" />
        <img src="/images/carlos/carlos-arctic-lookout.jpg" alt="" />
      </div>
      <div className="doc-numbers">
        <div>
          <strong>{localNumber(43500, lang)}</strong>
          {t('Passage miles', 'Millas de travesía', 'Zeharkaldietako miliak')}
        </div>
        <div>
          <strong>~{localNumber(10000, lang)}</strong>
          {t('Solo miles within this total', 'De ellas, en solitario', 'Horietatik, bakarka')}
        </div>
        <div>
          <strong>+{distance}</strong>
          {t('Other sailing miles', 'Otras millas navegadas', 'Bestelako miliak')}
        </div>
      </div>
      <Pairs
        items={[
          [
            t('Atlantic', 'Atlántico', 'Atlantikoa'),
            t(
              'A single-handed Atlantic crossing, transatlantic deliveries and sailing in the Lesser Antilles.',
              'Cruce atlántico en solitario, traslados transatlánticos de barcos y navegación en las Antillas Menores.',
              'Atlantikoa bakarka zeharkatu, ontziak Atlantikoan zehar eraman eta Antilla Txikietan nabigatu du.',
            ),
          ],
          [
            t('Pacific', 'Pacífico', 'Pazifikoa'),
            t(
              'Skippered a catamaran from Grenada to Brisbane via Panama and the Pacific islands.',
              'Patrón de un catamarán desde Granada hasta Brisbane, pasando por Panamá y las islas del Pacífico.',
              'Granadatik Brisbanera katamaran bateko patroi, Panamatik eta Pazifikoko uharteetatik igarota.',
            ),
          ],
          [
            t('High latitudes', 'Altas latitudes', 'Latitude garaiak'),
            t(
              'First mate aboard the expedition yacht Qilak. Sailed in Norway and Svalbard, with several Barents Sea crossings.',
              'Primer oficial del velero de expedición Qilak. Navegación en Noruega y Svalbard, con varias travesías del mar de Barents.',
              'Qilak espedizio ontziko lehen ofiziala. Norvegian eta Svalbarden ibili da, eta Barents itsasoa hainbat aldiz zeharkatu du.',
            ),
          ],
          [
            t('Coastal work', 'Trabajo costero', 'Kostaldean'),
            t(
              'The additional miles include charter, coastal and adventure sailing in waters such as the Caribbean and the Mergui Archipelago in Myanmar.',
              'Las millas adicionales incluyen chárter, navegación costera y de aventura en aguas como el Caribe y el archipiélago de Mergui, en Myanmar.',
              'Gainerako miliak charter, kostaldeko eta abenturako nabigazioan egin ditu, besteak beste Kariben eta Myanmarreko Mergui uhartedian.',
            ),
          ],
        ]}
      />
      <p className="doc-note">
        {t(
          'Distances in nautical miles, as reported in the',
          'Distancias en millas náuticas según la',
          'Itsas miliatan adierazitako distantziak. Iturria',
        )}{' '}
        <a href={sources.profile}>
          {t('GGR sailing record', 'ficha oficial de la GGR', 'GGRren fitxa ofiziala')} ↗
        </a>
      </p>
    </Sheet>
  );

  const race = (
    <Sheet
      name="Golden Globe Race"
      title={t('One sailor on watch', 'Un solo tripulante', 'Tripulatzaile bakarra')}
    >
      <p className="lead">
        {t(
          'The challenge is to sail around the world alone, without stopping, using the traditional methods of the 1968 race.',
          'El reto es dar la vuelta al mundo en solitario y sin escalas, con los métodos tradicionales de la regata de 1968.',
          'Erronka munduari bakarka eta geldialdirik gabe itzulia ematea da, 1968ko estropadako metodo tradizionalekin.',
        )}
      </p>
      <img className="doc-photo instruments" src="/images/art/sextant-chartroom.webp" alt="" />
      <Pairs
        items={[
          [
            t('Position', 'Posición', 'Kokapena'),
            t(
              'Carlos measures the altitude of the sun with a sextant. He combines that observation with the time and an almanac, then plots his position on a paper chart.',
              'Carlos mide la altura del sol con un sextante. Combina la observación con la hora y el almanaque para situarse en una carta de papel.',
              'Carlosek sextantearekin neurtzen du eguzkiaren garaiera. Datu hori, ordua eta almanaka erabiliz, kokapena paperezko itsas kartan markatzen du.',
            ),
          ],
          [
            t('Routine', 'Rutina', 'Egunerokoa'),
            t(
              'Mechanical windvane steering frees his hands to cook, inspect the rig and rest in short intervals. Spares and provisions must travel with him.',
              'El piloto de viento le permite cocinar, revisar la jarcia y descansar a intervalos. Los víveres y repuestos viajan a bordo.',
              'Haize-lemari esker janaria prestatu, aparailua aztertu eta tarteka atseden hartu ahal izango du. Hornigaiak eta ordezko piezak ontzian eramango ditu.',
            ),
          ],
          [
            t('Safety', 'Seguridad', 'Segurtasuna'),
            t(
              'Emergency equipment and race tracking follow the organiser’s rules. Before departure the skipper must qualify and the yacht must pass inspections.',
              'El equipo de emergencia y el seguimiento se rigen por el reglamento. Antes de zarpar, el patrón debe clasificarse y el barco superar las inspecciones.',
              'Araudiak larrialdiko ekipamendua eta jarraipena zehazten ditu. Irten aurretik patroiak sailkapena lortu eta ontziak ikuskapenak gainditu behar ditu.',
            ),
          ],
        ]}
      />
      <p className="doc-note">
        <a href={sources.nor}>GGR 2030 · Preliminary Notice of Race ↗</a>
      </p>
    </Sheet>
  );

  const course = (
    <Sheet
      name="Golden Globe Race"
      title={t('A passage around three capes', 'La ruta de los tres cabos', 'Hiru lurmuturren ibilbidea')}
    >
      <p className="lead">
        {t(
          'An estimated ' +
            distance +
            ' nautical miles in 250 days or more. The exact course, host port and gates remain open.',
          'Unas ' +
            distance +
            ' millas náuticas en 250 días o más. El recorrido exacto, el puerto y los pasos obligatorios siguen por definir.',
          distance +
            ' itsas milia inguru, 250 egunetan edo gehiagotan. Ibilbidea, portua eta nahitaezko pasabideak zehazteke daude.',
        )}
      </p>
      <div className="doc-chart">
        <Chart />
      </div>
      <small className="map-key">
        {t(
          'Illustrative route only · Unsuitable for navigation',
          'Recorrido ilustrativo · Sin validez para navegar',
          'Adibideko ibilbidea · Ez erabili nabigatzeko',
        )}
      </small>
      <Pairs
        items={[
          [
            t('Atlantic', 'Atlántico', 'Atlantikoa'),
            t(
              'Head south through the trade winds and cross the equator. Round the Cape of Good Hope to enter the Indian Ocean.',
              'Bajar con los alisios, cruzar el ecuador y doblar el cabo de Buena Esperanza hacia el océano Índico.',
              'Alisioekin hegoalderantz egin, ekuatorea zeharkatu eta Esperantza Onaren lurmuturra biratu, Indiako ozeanora sartzeko.',
            ),
          ],
          [
            t('Southern seas', 'Mares del sur', 'Hegoaldeko itsasoak'),
            t(
              'Sail east past Australia and Cape Leeuwin. Cross the South Pacific in the prevailing westerlies.',
              'Navegar hacia el este, pasar el cabo Leeuwin en Australia y cruzar el Pacífico Sur con los vientos del oeste.',
              'Ekialderantz nabigatu, Australiako Leeuwin lurmuturra igaro eta Hego Pazifikoa zeharkatu mendebaldeko haizeekin.',
            ),
          ],
          [
            t('Return', 'Regreso', 'Itzulera'),
            t(
              'Round Cape Horn and climb the Atlantic, crossing the equator a second time on the way home.',
              'Doblar el cabo de Hornos y remontar el Atlántico, cruzando de nuevo el ecuador de regreso a casa.',
              'Horn lurmuturra igaro eta Atlantikotik iparralderantz egin, etxerako bidean ekuatorea berriz zeharkatuz.',
            ),
          ],
        ]}
      />
      <p className="doc-note">
        <a href={site + '/?lang=' + lang + '#route'}>
          {t('Explore the interactive route', 'Explorar la ruta interactiva', 'Ikusi ibilbide interaktiboa')}{' '}
          ↗
        </a>
      </p>
    </Sheet>
  );
  const technical = t('Yacht selection', 'Selección del barco', 'Ontziaren hautaketa');
  const cutter = designs['cape-george-36'],
    ketch = designs['endurance-35'];
  const candidates = (
    <Sheet
      id="doc-yachts"
      name={technical}
      title={t('Two candidate yachts', 'Dos barcos candidatos', 'Bi ontzi hautagai')}
    >
      <p className="lead">
        {t(
          'Both designs appear on the preliminary GGR list. Carlos still needs to select, survey and acquire an individual boat.',
          'Los dos diseños figuran en la lista preliminar de la GGR. Carlos aún debe elegir, peritar y comprar un barco concreto.',
          'Bi diseinuak GGRren behin-behineko zerrendan daude. Carlosek oraindik ontzi jakin bat aukeratu, ikuskatu eta erosi behar du.',
        )}
      </p>
      <div className="doc-diptych plans">
        <a href={sources.cutter}>
          <img src="/images/yachts/george-profile.jpg" alt="" />
          Cape George 36 ↗
        </a>
        <a href={sources.ketch}>
          <img src="/images/yachts/endurance-profile.jpg" alt="" />
          Endurance 35 ↗
        </a>
      </div>
      <table className="doc-spec">
        <thead>
          <tr>
            <th>{t('Reference data', 'Datos de referencia', 'Erreferentzia')}</th>
            <th>Cape George 36</th>
            <th>Endurance 35</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th>{t('Rig', 'Aparejo', 'Aparailua')}</th>
            <td>Cutter</td>
            <td>Ketch</td>
          </tr>
          {(
            [
              ['length', t('Hull length', 'Eslora', 'Luzera')],
              ['lwl', t('Waterline', 'Flotación', 'Flotazio luzera')],
              ['maxBeam', t('Beam', 'Manga', 'Zabalera')],
              ['draft', t('Draft', 'Calado', 'Zingoa')],
              ['mass', t('Displacement', 'Desplazamiento', 'Desplazamendua')],
            ] as const
          ).map(([field, label]) => (
            <tr key={field}>
              <th>{label}</th>
              {[cutter, ketch].map((d) => (
                <td key={d.length}>
                  {localNumber(+d[field].toFixed(2), lang)} {field === 'mass' ? 'kg' : 'm'}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {t(
          'The cutter carries two headsails on a single-mast rig. The ketch divides sail area between the mainmast and a smaller mizzen aft. The choice will depend on condition, handling alone, repair access and total refit cost.',
          'El cúter lleva dos velas de proa y un solo palo. El queche reparte el velamen entre el mayor y un palo de mesana a popa. La decisión dependerá del estado, la maniobra en solitario, el acceso para reparar y el coste de la reforma.',
          'Kuterrak bi branka-bela eta masta bakarra ditu. Ketxak, berriz, masta nagusia eta popako mesana ditu. Egoera, bakarkako maniobrak, konponketak egiteko erraztasuna eta berritze kostua hartuko dira kontuan.',
        )}
      </p>
      <p className="doc-note">
        {t(
          'Approximate 3D studies based on the builder’s cutter plans and a 1979 Belliure ketch documented by De Valk. Measurements vary by build.',
          'Modelos 3D orientativos basados en planos del astillero y en un queche Belliure de 1979 documentado por De Valk. Las medidas varían por unidad.',
          'Ontziolaren planoetan eta De Valkek dokumentatutako 1979ko Belliure ketxean oinarritutako 3D ereduak. Neurriak ontziaren arabera alda daitezke.',
        )}{' '}
        <a href={sources.nor}>GGR · J.1.2 ↗</a>
      </p>
    </Sheet>
  );

  const refit = (
    <Sheet
      name={technical}
      title={t(
        'From survey to sea trials',
        'Del peritaje a las pruebas de mar',
        'Ikuskapenetik itsas probetara',
      )}
    >
      <p className="lead">
        {t(
          'The first decision is whether a boat can be made ready in time. A survey, yard estimate and trial programme will inform the purchase.',
          'La primera decisión es si el barco puede estar listo a tiempo. El peritaje, el presupuesto de astillero y las pruebas orientarán la compra.',
          'Lehenik, ontzia garaiz prest egon daitekeen argitu behar da. Ikuskapena, ontziolaren aurrekontua eta proba plana erabiliko dira erosketa erabakitzeko.',
        )}
      </p>
      <div className="doc-diptych">
        <img src="/images/yachts/george-deck.jpg" alt="" />
        <img src="/images/yachts/endurance-interior.jpg" alt="" />
      </div>
      <Pairs
        items={[
          [
            t('01  Inspect', '01  Inspección', '01  Ikuskapena'),
            t(
              'Commission an independent survey of the hull, deck and keel, steering, chainplates and spars. Check ownership records and eligibility with the race office.',
              'Encargar una inspección independiente de casco, cubierta, quilla, gobierno, cadenotes y palos. Verificar titularidad y admisión con la organización.',
              'Kroskoa, bizkarra, gila, lema, oben buruak eta mastak aditu independente batekin aztertu. Jabetza eta onarpena antolatzailearekin egiaztatu.',
            ),
          ],
          [
            t('02  Refit', '02  Reforma', '02  Berritzea'),
            t(
              'Prioritise watertight integrity, rigging, storm sails, windvane and emergency steering. Agree a work list, price and acceptance test with the yard.',
              'Priorizar estanqueidad, jarcia, velas de temporal, piloto de viento y gobierno de emergencia. Pactar trabajos, precio y pruebas con el astillero.',
              'Estankotasuna, aparailua, ekaitzetarako belak, haize-lema eta larrialdiko lema lehenetsi. Lanak, prezioa eta probak ontziolarekin adostu.',
            ),
          ],
          [
            t('03  Test', '03  Pruebas', '03  Probak'),
            t(
              'Sail progressively longer passages with the expected load. Practise sail changes, repairs and emergency drills. Log defects and retest after repairs.',
              'Alargar progresivamente las travesías con la carga prevista. Ensayar cambios de vela, reparaciones y emergencias. Documentar fallos, corregir y repetir pruebas.',
              'Aurreikusitako zamarekin gero eta zeharkaldi luzeagoak egin. Bela aldaketak, konponketak eta larrialdiak landu. Akatsak jaso, konpondu eta berriz probatu.',
            ),
          ],
          [
            t('04  Sign off', '04  Validación', '04  Balioztatzea'),
            t(
              'Document completion, qualification and inspection results before releasing the next tranche of campaign funds.',
              'Documentar trabajos, clasificación e inspecciones antes de autorizar el siguiente tramo de financiación.',
              'Lanak, sailkapena eta ikuskapenak dokumentatu, hurrengo finantzaketa zatia baimendu aurretik.',
            ),
          ],
        ]}
      />
      <p className="doc-note">
        <a href={site + '/?lang=' + lang + '#yacht-studio'}>
          {t(
            'Compare both models in the 3D studio',
            'Comparar modelos en el estudio 3D',
            'Alderatu bi ontziak 3D estudioan',
          )}{' '}
          ↗
        </a>
      </p>
    </Sheet>
  );

  const communications = t(
    'Audience & communication',
    'Audiencia y comunicación',
    'Publikoa eta komunikazioa',
  );
  const media = (
    <Sheet
      name={communications}
      title={t('Who follows the race?', '¿Quién sigue la regata?', 'Nork jarraitzen du estropada?')}
    >
      <p className="lead">
        {t(
          'The organiser published the following figures for the entire 2022–23 edition. Each measures a different kind of participation.',
          'La organización publicó estos datos para el conjunto de la edición 2022–23. Cada cifra mide una forma distinta de participación.',
          'Antolatzaileak 2022–23ko edizio osorako argitaratutako datuak dira. Zenbaki bakoitzak parte hartzeko modu bat neurtzen du.',
        )}
      </p>
      <div className="reach-rows">
        {[
          [
            localNumber(4000000, lang),
            t('Unique website visits', 'Visitas únicas a la web', 'Webguneko bisita bakarrak'),
          ],
          [
            localNumber(1200000, lang),
            t(
              'Unique tracker page visits',
              'Visitas únicas a la página de seguimiento',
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
      <p>
        {t(
          'People can appear in more than one count. The figures describe the race as a whole. A partner’s results will depend on the material published, distribution and audience response.',
          'Una persona puede figurar en varios indicadores. Las cifras describen la regata en su conjunto. El resultado para cada socio dependerá del contenido, la distribución y la respuesta del público.',
          'Pertsona bera hainbat adierazletan ager daiteke. Datuek estropada osoa deskribatzen dute. Bazkide bakoitzaren emaitzak edukien, zabalkundearen eta publikoaren erantzunaren araberakoak izango dira.',
        )}
      </p>
      <div className="doc-block">
        <h3>
          {t(
            'How we would measure our reach',
            'Cómo mediríamos nuestro alcance',
            'Nola neurtuko genuke irismena',
          )}
        </h3>
        <p>
          {t(
            'Set a baseline before launch. Tag links for each partner, retain channel reports and count attendance separately. Report actual results by period alongside the agreed targets.',
            'Fijar un punto de partida antes del lanzamiento. Etiquetar enlaces por socio, conservar informes y medir asistencia por separado. Comparar resultados reales y objetivos por periodo.',
            'Hasierako egoera jaso. Bazkide bakoitzaren estekak etiketatu, kanaletako txostenak gorde eta bertaratzea bereiz neurtu. Emaitzak eta helburuak aldizka alderatu.',
          )}
        </p>
      </div>
      <p className="doc-note">
        <a href={sources.media}>GGR 2022 Media Analysis · p. 2 ↗</a> ·{' '}
        {t(
          'No guaranteed reach or forecast for 2030.',
          'Sin previsión ni garantía de alcance para 2030.',
          'Ez dago 2030erako irismen aurreikuspenik edo bermerik.',
        )}
      </p>
    </Sheet>
  );

  const press = (
    <Sheet
      name={communications}
      title={t('Stories from shore and sea', 'Historias de tierra y mar', 'Lehorreko eta itsasoko istorioak')}
    >
      <img className="doc-photo press" src="/images/yachts/george-dawn.jpg" alt="" />
      <p className="lead">
        {t(
          'A proposed editorial calendar gives partners material to share from the first survey through the return home.',
          'Proponemos un calendario de contenidos que los socios puedan compartir desde el primer peritaje hasta la vuelta a casa.',
          'Bazkideek lehen ikuskapenetik etxerako itzulerara arte partekatzeko edukien egutegia proposatzen dugu.',
        )}
      </p>
      <Pairs
        items={[
          [
            t('Boatyard', 'Astillero', 'Ontziola'),
            t(
              'Film the purchase decision, introduce the people rebuilding the boat and follow one technical challenge from discovery to repair.',
              'Filmar la elección del barco, presentar a quienes lo reconstruyen y seguir una avería desde su detección hasta la reparación.',
              'Ontziaren hautaketa filmatu, berritze taldeko kideak aurkeztu eta matxura baten konponketa hasieratik amaierara erakutsi.',
            ),
          ],
          [
            t('Preparation', 'Preparación', 'Prestaketa'),
            t(
              'Invite guests to a navigation session and record a conversation with Carlos after the qualifier. Provide stills, captions and short clips.',
              'Invitar a una sesión de navegación y grabar una conversación con Carlos tras la clasificación. Preparar fotos, textos y vídeos cortos.',
              'Nabigazio saio bat antolatu eta sailkapenaren ondoren Carlosekin elkarrizketa grabatu. Argazkiak, testuak eta bideo laburrak prestatu.',
            ),
          ],
          [
            t('Offshore', 'En alta mar', 'Itsaso zabalean'),
            t(
              'The shore team can publish prepared stories and authorised race updates. Timing depends on race rules and weather.',
              'El equipo de tierra podrá publicar historias preparadas y partes autorizados. El calendario dependerá del reglamento y del tiempo.',
              'Lehorreko taldeak prestatutako istorioak eta baimendutako albisteak argitaratu ahal izango ditu. Araudiaren eta eguraldiaren araberakoa izango da egutegia.',
            ),
          ],
          [
            t('Return', 'Regreso', 'Itzulera'),
            t(
              'Screen a short film, open the logbook to guests and deliver the results report. Agree languages, usage rights and approvals in advance.',
              'Proyectar un corto, mostrar el diario y presentar los resultados. Pactar idiomas, derechos y autorizaciones de antemano.',
              'Film laburra erakutsi, nabigazio egunkaria partekatu eta emaitzak aurkeztu. Hizkuntzak, eskubideak eta baimenak aurrez adostu.',
            ),
          ],
        ]}
      />
      <p className="doc-note">
        <a href={sources.instagram}>Instagram ↗</a> · <a href={sources.youtube}>YouTube ↗</a> ·
        @carlosgoldenglobe
      </p>
    </Sheet>
  );
  const identity = (
    <Sheet
      name={partner}
      title={t('Branding on the yacht', 'La marca en el barco', 'Marka ontzian')}
      className="print-study"
    >
      <p className="lead">
        {t(
          'Illustrative placement. The race office must approve artwork before application.',
          'Ejemplo visual. La organización debe aprobar los diseños antes de aplicarlos.',
          'Kokapen adibidea. Antolatzaileak diseinuak onartu behar ditu aplikatu aurretik.',
        )}
      </p>
      <img src="/images/yachts/george-sea.jpg" alt="" />
      <div className="study-caption">
        {t('3D study', 'Estudio 3D', '3D eredua')} · Carlos Torre / Cape George 36
      </div>
      <div className="study-details">
        <Pairs
          items={[
            [
              t('Mainsail', 'Vela mayor', 'Bela nagusia'),
              t(
                'One panel up to 2.5 × 1.2 m on both sides. Event areas remain clear. A sail partnership does not guarantee a logo on a working headsail.',
                'Un panel de hasta 2,5 × 1,2 m por ambas caras. Se reservan zonas de la regata. El patrocinio no garantiza logotipo en la vela de proa de trabajo.',
                'Gehienez 2,5 × 1,2 m-ko eremu bat bi aldeetan. Estropadarako guneak erreserbatu. Babesletzak ez du ohiko branka-belan logotiporik bermatzen.',
              ),
            ],
            [
              t('Hull', 'Casco', 'Kroskoa'),
              t(
                'Names or logos up to 7.5 cm high under the gunwale. Forward 25% reserved for the race. Hull wraps prohibited.',
                'Nombres o logos de hasta 7,5 cm de alto bajo la regala. El 25 % de proa se reserva a la regata. Se prohíbe el vinilado integral.',
                'Izenak edo logotipoak, gehienez 7,5 cm garai, karelaren azpian. Aurreko % 25a estropadarako. Debekatuta dago kroskoa biniloz biltzea.',
              ),
            ],
          ]}
        />
        <p className="doc-note">
          {t(
            'The sponsor supplement is due by the first public association with a major sponsor. Confirm the current amount and conditions before announcing.',
            'El suplemento vence al hacerse pública la vinculación con un patrocinador principal. Verificar el importe y las condiciones antes del anuncio.',
            'Babesle nagusiarekiko lotura argitara ematerakoan ordaindu behar da gehigarria. Egiaztatu zenbatekoa eta baldintzak iragarri aurretik.',
          )}{' '}
          <a href={sources.nor}>GGR · E.5 / I.4 ↗</a>
        </p>
        <p className="fee-note">
          {t(
            'One fee covers all sponsors. Rates by year paid, under the preliminary rules',
            'Un pago cubre todos los patrocinios. Tarifas por año de pago según el reglamento preliminar',
            'Ordainketa bakarra babesle guztientzat. Behin-behineko araudiko tarifak ordainketa urtearen arabera',
          )}
        </p>
        <div className="fee-strip">
          {Object.entries(F.supplementEur).map(([year, amount]) => (
            <div key={year}>
              <b>{year}</b>
              {formatEur(amount, lang)}
            </div>
          ))}
        </div>
      </div>
    </Sheet>
  );

  const money = t('Funding & delivery', 'Financiación y ejecución', 'Finantzaketa eta gauzatzea');
  const finance = (
    <Sheet
      name={money}
      title={t('How we would use ' + goal, 'Destino de los ' + goal, goal + ' erabiltzeko plana')}
      className="print-funding"
    >
      <p className="lead">
        {t(
          'A possible mix of cash partners for the full campaign. Smaller contributions reduce the balance. We would record support in kind separately.',
          'Ejemplo de financiación del proyecto completo. Las aportaciones menores reducen el saldo pendiente. Las contribuciones en especie se registrarán por separado.',
          'Kanpaina osorako finantzaketa adibidea. Ekarpen txikiek falta den kopurua murrizten dute. Gauzazko ekarpenak bereiz jasoko dira.',
        )}
      </p>
      <table className="doc-spec">
        <tbody>
          {funding.map((o) => (
            <tr key={o.id}>
              <th>{o.title}</th>
              <td>
                {o.count} × {formatEur(o.amount, lang)}
              </td>
              <td>{formatEur(o.amount * o.count, lang)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <th colSpan={2}>{t('Total target', 'Objetivo total', 'Helburu osoa')}</th>
            <td>{goal}</td>
          </tr>
        </tfoot>
      </table>
      <h3>{t('Planned expenditure', 'Gasto previsto', 'Aurreikusitako gastua')}</h3>
      <Pairs items={budget(lang)} />
      <p className="doc-note">
        {t(
          'Line amounts await the survey and supplier quotes. Before signature, agree a costed budget, sources of match funding and a payment schedule tied to evidence of delivery.',
          'Las partidas se concretarán con el peritaje y las ofertas. Antes de firmar, acordar presupuesto detallado, cofinanciación y pagos vinculados a entregas verificables.',
          'Zenbatekoak ikuskapenarekin eta hornitzaileen eskaintzekin zehaztuko dira. Sinatu aurretik aurrekontua, kofinantzaketa eta entregen araberako ordainketak adostu.',
        )}
      </p>
    </Sheet>
  );

  const delivery = (
    <Sheet
      name={money}
      title={t('Milestones and oversight', 'Hitos y seguimiento', 'Mugarriak eta jarraipena')}
    >
      <p className="lead">
        {t(
          'We propose four review points. Each gives partners an opportunity to compare progress, expenditure and risks with the agreed plan.',
          'Proponemos cuatro revisiones para contrastar avances, gastos y riesgos con el plan acordado.',
          'Lau berrikuspen proposatzen ditugu aurrerapenak, gastuak eta arriskuak adostutako planarekin alderatzeko.',
        )}
      </p>
      <div className="doc-timeline">
        {milestones(lang).map(([year, label, detail]) => (
          <div key={year}>
            <b>{year}</b>
            <div>
              <strong>{label}</strong>
              <p>{detail}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="doc-block">
        <h3>{t('If the plan changes', 'Si cambia el plan', 'Plana aldatzen bada')}</h3>
        <p>
          {t(
            'A survey may rule out a boat, weather can delay trials and an incident may end the race. Decide in writing who can approve additional costs, when to pause payments and how to replace missed events or return unused funds. Safety takes priority.',
            'El peritaje puede descartar un barco, el tiempo retrasar pruebas y una incidencia obligar a abandonar. Acordar por escrito quién aprueba sobrecostes, cuándo suspender pagos y cómo sustituir actividades o devolver saldos. La seguridad es prioritaria.',
            'Ikuskapenak ontzi bat bazter dezake, eguraldiak probak atzeratu eta istripu batek estropada uztera behartu. Idatziz adostu nork onartuko dituen gainkostuak, noiz eten ordainketak eta nola ordeztu jarduerak edo itzuli soberakinak. Segurtasuna lehenetsi.',
          )}
        </p>
      </div>
      <p className="doc-note">
        {t(
          'Proposed dates, subject to funding, race acceptance and final rules.',
          'Fechas sujetas a financiación, admisión y reglamento definitivo.',
          'Finantzaketaren, onarpenaren eta behin betiko araudiaren araberako datak.',
        )}{' '}
        <a href={sources.nor}>GGR 2030 ↗</a>
      </p>
    </Sheet>
  );

  const programme = basque ? (
    <Sheet
      id="doc-programme"
      name={partner}
      title={t(
        'A public programme for Euskadi',
        'Un programa público para Euskadi',
        'Programa publikoa Euskadirentzat',
      )}
      className="doc-heritage"
    >
      <p className="lead">
        {t(
          'From Elcano completing the first circumnavigation in 1522 to José Luis Ugarte’s sixth place in the 1992–93 Vendée Globe, Basque sailors offer a starting point for a new generation of students.',
          'Desde la primera vuelta al mundo, que completó Elcano en 1522, hasta el sexto puesto de José Luis Ugarte en la Vendée Globe 1992–93, la historia marítima vasca puede inspirar a una nueva generación.',
          'Elkanok 1522an munduari lehen itzulia burutu zuenetik José Luis Ugartek 1992–93ko Vendée Globen seigarren postua lortu arte, euskal itsas historiak belaunaldi berriak inspira ditzake.',
        )}
      </p>
      <div className="doc-diptych plans">
        <a href={sources.elcano}>
          <img src="/images/art/lineage-elcano-victoria.webp" alt="" />
          1522 · Victoria ↗
        </a>
        <a href={sources.vendee}>
          <img src="/images/art/lineage-ugarte-euskadi93.webp" alt="" />
          1993 · Euskadi Europa 93 BBK ↗
        </a>
      </div>
      <Pairs
        items={[
          [
            t('Schools', 'Centros educativos', 'Ikastetxeak'),
            t(
              'Pilot a Basque and Spanish navigation workshop. Give teachers a chart exercise and accessible materials. Count participating schools and pupils, then gather teacher feedback.',
              'Pilotar un taller de navegación en euskera y castellano. Ofrecer al profesorado ejercicios en carta y recursos accesibles. Medir centros, alumnado y valoración docente.',
              'Nabigazio tailer pilotua egin euskaraz eta gaztelaniaz. Itsas kartako ariketak eta material irisgarriak eman. Ikastetxeak, ikasleak eta irakasleen balorazioa jaso.',
            ),
          ],
          [
            t('Industry', 'Industria naval', 'Ontzigintza'),
            t(
              'Invite vocational students, yards and suppliers to a refit session. Track attendance, local suppliers and documented local expenditure.',
              'Invitar a alumnado de FP, astilleros y proveedores a una sesión de reforma. Registrar asistencia, proveedores y gasto local acreditado.',
              'LHko ikasleak, ontziolak eta hornitzaileak berritze saio batera gonbidatu. Bertaratzea, tokiko hornitzaileak eta egiaztatutako gastua jaso.',
            ),
          ],
          [
            t('Reporting', 'Seguimiento', 'Jarraipena'),
            t(
              'Agree eligible expenditure, selection process, access and review dates. Deliver a bilingual report showing attendance, invoices, outcomes and deviations.',
              'Pactar gastos elegibles, procedimiento de selección, acceso y revisiones. Presentar un informe bilingüe de asistencia, facturas, resultados y desviaciones.',
              'Gastu hautagarriak, hautaketa, sarbidea eta berrikuspenak adostu. Bertaratzea, fakturak, emaitzak eta desbideratzeak txosten elebidunean jaso.',
            ),
          ],
        ]}
      />
      <p className="doc-note">
        {t(
          'Independent proposal for discussion. There is no confirmed public funding or institutional endorsement. Images are illustrations.',
          'Propuesta independiente para su estudio. No hay financiación pública ni respaldo institucional confirmados. Imágenes ilustrativas.',
          'Aztertzeko proposamen independentea. Ez dago finantzaketa publikorik edo erakundeen babesik baieztatuta. Irudiak adibideak dira.',
        )}
      </p>
    </Sheet>
  ) : (
    <Sheet id="doc-programme" name={partner} title="A partner’s year on shore">
      <p className="lead">
        An example for a principal partner supporting the refit. The same approach can be adapted to a
        supplier, school or community organisation.
      </p>
      <img className="doc-photo press" src="/images/yachts/endurance-storm.jpg" alt="" />
      <Pairs
        items={[
          [
            'Before work begins',
            'Bring the yard and your project lead together. Choose a problem to follow, such as how to steer after damage at sea. Agree a filming window, permissions and costs.',
          ],
          [
            'At the yard',
            'Invite colleagues or students to see a steering system assembled. Record the session and share a short technical film with captions and an illustrated guide.',
          ],
          [
            'After sea trials',
            'Host a debrief with Carlos. Compare the design brief with the test log, show what failed and explain what the team changed.',
          ],
          [
            'At review',
            'Supply the finished assets, rights register, attendance, participant feedback, video watch time and spend against budget. Decide together whether to repeat or change the programme.',
          ],
        ]}
      />
      <p className="doc-note">
        This example is open for discussion. Agree the dates, number of guests, distribution channels,
        permitted uses and reporting schedule in the partnership agreement.
      </p>
    </Sheet>
  );

  const close = (
    <Sheet
      id="doc-contact"
      name={partner}
      title={t('The first conversation', 'Primera reunión', 'Lehen bilera')}
      className="last-sheet"
    >
      <p className="lead">
        {t(
          'Tell us what your organisation wants to achieve, your decision date and the type of contribution you have in mind.',
          'Indícanos los objetivos de tu organización, la fecha de decisión y el tipo de ayuda que estás valorando.',
          'Esaiguzu zer lortu nahi duen zure erakundeak, noiz hartuko duzuen erabakia eta zer ekarpen mota duzuen buruan.',
        )}
      </p>
      <Pairs
        items={[
          [
            t('01  Meet', '01  Reunión', '01  Bilera'),
            t(
              'Bring the project lead and the budget holder. Choose the audience, activity and measures of success.',
              'Reunir a responsables de proyecto y presupuesto. Elegir público, actividad e indicadores de éxito.',
              'Proiektuaren eta aurrekontuaren arduradunak bildu. Hartzaileak, jarduera eta arrakasta adierazleak aukeratu.',
            ),
          ],
          [
            t('02  Review', '02  Revisión', '02  Azterketa'),
            t(
              'Verify the contracting entity, funding sources, quotations, insurance, entry status and permitted use of names and images.',
              'Verificar entidad contratante, financiación, presupuestos, seguros, inscripción y derechos de nombre e imagen.',
              'Egiaztatu erakunde kontratatzailea, finantzaketa, aurrekontuak, aseguruak, izen-ematea eta izen eta irudien erabilera.',
            ),
          ],
          [
            t('03  Agree', '03  Acuerdo', '03  Akordioa'),
            t(
              'Set scope, milestones, payments and reporting in writing. Secure all approvals before announcing a partnership.',
              'Formalizar alcance, hitos, pagos e informes. Obtener las autorizaciones antes de anunciar el patrocinio.',
              'Idatziz ezarri irismena, mugarriak, ordainketak eta txostenak. Lortu baimenak lankidetza iragarri aurretik.',
            ),
          ],
        ]}
      />
      {contact}
      <div className="doc-sources">
        <h3>{t('Source documents', 'Documentos de referencia', 'Erreferentziak')}</h3>
        <a href={sources.nor}>01 · Golden Globe Race 2030 · Preliminary Notice of Race ↗</a>
        <a href={sources.media}>02 · Golden Globe Race 2022 · Media Analysis · p. 2 ↗</a>
        <a href={sources.cutter}>03 · Cape George Marine Works · Cape George Cutter 36 ↗</a>
        <a href={sources.ketch}>04 · De Valk · Endurance 35 Ketch · Belliure 1979 ↗</a>
      </div>
      <p className="doc-note">
        {t(
          'Independent campaign. Illustrations and digital models show possible configurations. Dates, budgets and rights remain subject to agreement.',
          'Campaña independiente. Ilustraciones y modelos digitales muestran configuraciones posibles. Fechas, presupuestos y derechos sujetos a acuerdo.',
          'Kanpaina independentea. Irudiek eta eredu digitalek konfigurazio posibleak erakusten dituzte. Datak, aurrekontuak eta eskubideak adosteko daude.',
        )}
      </p>
    </Sheet>
  );
  return (
    <main className="publication">
      {cover}
      {executive}
      {profile}
      {experience}
      {race}
      {course}
      {candidates}
      {refit}
      {media}
      {press}
      {commercial}
      {identity}
      {finance}
      {delivery}
      {programme}
      {close}
    </main>
  );
}
