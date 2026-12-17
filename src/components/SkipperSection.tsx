import { ArrowLeft, ArrowRight, ArrowUpRight, Expand, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { sources } from '../data/campaignData';
import { copy, localNumber, type Lang } from '../lib/i18n';

export function SkipperSection({ lang }: { lang: Lang }) {
  const t = copy(lang);
  const photos = [
    ['helm', t('At the helm', 'Al timón', 'Lemazain')],
    ['fjord', t('Norwegian fjords', 'Fiordos noruegos', 'Norvegiako fiordoak')],
    ['arctic-lookout', t('On watch in the Arctic', 'Guardia en el Ártico', 'Zaintzan Artikoan')],
    ['tiller', t('Sailing under tiller', 'Gobernando a caña', 'Lema-kanabera eskuan')],
  ];
  const [index, show] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const [img, caption] = photos[index];
  const src = '/images/carlos/carlos-' + img + '.jpg';
  const controls = (
    <div className="photo-controls">
      <button
        aria-label={t('Previous photo', 'Foto anterior', 'Aurreko argazkia')}
        onClick={() => show((index + 3) % 4)}
      >
        <ArrowLeft />
      </button>
      <span>0{index + 1} / 04</span>
      <button
        aria-label={t('Next photo', 'Foto siguiente', 'Hurrengo argazkia')}
        onClick={() => show((index + 1) % 4)}
      >
        <ArrowRight />
      </button>
    </div>
  );
  return (
    <section id="skipper" className="paper">
      <div className="wrap section skipper">
        <figure>
          <button
            className="portrait"
            aria-label={t('Expand photograph', 'Ampliar foto', 'Handitu argazkia')}
            onClick={() => dialog.current?.showModal()}
          >
            <img
              key={img}
              loading="lazy"
              src={img === 'helm' ? '/images/carlos/carlos-helm.webp' : src}
              fetchPriority="low"
              alt={'Carlos Torre · ' + caption}
              style={{ objectPosition: ['55% 40%', '18% center', '39% center', '81% center'][index] }}
            />
            <Expand size={18} />
          </button>
          <figcaption>
            {caption}
            {controls}
          </figcaption>
        </figure>
        <div>
          <div className="eyebrow">
            <i />
            {t('The skipper', 'El patrón', 'Patroia')}
          </div>
          <h2>
            Carlos <em>Torre</em>
          </h2>
          <p className="standfirst">
            {t(
              'Eighteen days into his longest solo crossing, Carlos sighted land. He wished the passage had lasted longer.',
              'Tras dieciocho días de su travesía más larga en solitario, Carlos divisó tierra. Le habría gustado seguir navegando.',
              'Bakarkako zeharkaldirik luzeenaren hemezortzigarren egunean, lurra ikusi zuen Carlosek. Nabigatzen jarraitu nahi zuen.',
            )}
          </p>
          <p>
            {t(
              'He crossed the Atlantic alone in 2014 aboard Gaia, a 30-foot boat he called home for five years. He later skippered a Pacific passage to Brisbane and stood watch on the expedition yacht Qilak in the Barents Sea.',
              'En 2014 cruzó el Atlántico en solitario a bordo del Gaia, el velero de 30 pies que fue su hogar durante cinco años. Después, patroneó una travesía del Pacífico hasta Brisbane y navegó por el mar de Barents como primer oficial del Qilak.',
              '2014an Atlantikoa bakarrik zeharkatu zuen Gaia ontzian, bost urtez etxe izan zuen 30 oineko belaontzian. Gero, Pazifikoa zeharkatu zuen Brisbaneraino patroi gisa, eta Barents itsasoan ibili zen Qilak ontziko lehen ofizial gisa.',
            )}
          </p>
          <div className="bio-facts">
            <div>
              <strong>{localNumber(43500, lang)}</strong>
              {t('Ocean & passage miles', 'Millas de travesía', 'Zeharkaldietako miliak')}
            </div>
            <div>
              <strong>~{localNumber(10000, lang)}</strong>
              {t('Of those, solo', 'De ellas, en solitario', 'Horietatik, bakarka')}
            </div>
          </div>
          <a className="text-link" target="_blank" rel="noreferrer" href={sources.profile}>
            {t('Official skipper profile', 'Ficha oficial del patrón', 'Patroiaren fitxa ofiziala')}
            <ArrowUpRight size={17} />
          </a>
          <small className="provisional">
            {t(
              'Provisional entry · 2030',
              'Inscripción provisional · 2030',
              'Behin-behineko izen-ematea · 2030',
            )}
          </small>
        </div>
        <dialog
          ref={dialog}
          className="photo-view"
          aria-label={caption}
          onClick={(e) => {
            if (e.currentTarget === e.target) dialog.current?.close();
          }}
        >
          <button
            className="close"
            aria-label={t('Close', 'Cerrar', 'Itxi')}
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
          <img loading="lazy" src={src} alt={caption} />
          {controls}
        </dialog>
      </div>
    </section>
  );
}

export function Heritage({ lang }: { lang: Lang }) {
  const t = copy(lang);
  return (
    <section id="euskadi" className="heritage">
      <div className="wrap section">
        <div className="eyebrow">
          <i />
          {t('The Euskadi proposal', 'Propuesta para Euskadi', 'Euskadirako proposamena')}
        </div>
        <h2>
          {t('Three chapters of', 'Tres capítulos de', 'Gure itsas historiaren')}{' '}
          <em>{t('seamanship', 'historia marítima', 'hiru atal')}</em>
        </h2>
        <div className="heritage-grid">
          {[
            [
              '1522',
              'Juan Sebastián Elcano',
              '/images/art/lineage-elcano-victoria-small.webp',
              t(
                'Elcano and his crew brought Victoria home, completing the first circumnavigation.',
                'Elcano y su tripulación regresaron a bordo de la Victoria y completaron la primera vuelta al mundo.',
                'Elkanok eta haren tripulazioak munduari lehen itzulia eman zioten Victoria ontzian.',
              ),
            ],
            [
              '1993',
              'José Luis Ugarte',
              '/images/art/lineage-ugarte-euskadi93-small.webp',
              t(
                'Ugarte finished sixth in the Vendée Globe aboard Euskadi Europa 93 BBK.',
                'Ugarte terminó sexto en la Vendée Globe a bordo del Euskadi Europa 93 BBK.',
                'Ugartek seigarren amaitu zuen Vendée Globe estropada Euskadi Europa 93 BBK ontzian.',
              ),
            ],
            [
              '2030',
              'Carlos Torre',
              '/images/carlos/carlos-arctic-lookout.webp',
              t(
                'A proposal to connect Basque schools, sailors and boatyards through an ocean campaign.',
                'Una propuesta para unir a escuelas, navegantes y astilleros vascos en un proyecto oceánico.',
                'Euskal eskolak, nabigatzaileak eta ontziolak itsas proiektu batean biltzeko proposamena.',
              ),
            ],
          ].map(([year, name, image, body]) => (
            <article key={year}>
              <img src={image} alt="" loading="lazy" />
              <div>
                <small>{year}</small>
                <h3>{name}</h3>
                <p>{body}</p>
              </div>
            </article>
          ))}
        </div>
        <a className="text-link" href="#institution">
          {t(
            'Explore the public programme',
            'Ver el programa institucional',
            'Ikusi erakundeentzako programa',
          )}{' '}
          <ArrowUpRight />
        </a>
      </div>
    </section>
  );
}
