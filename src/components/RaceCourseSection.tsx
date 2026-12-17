import { useRef, useState } from 'react';
import { ArrowUpRight, Map, Play } from 'lucide-react';
import { Chart } from './Chart';
import { copy, type Lang } from '../lib/i18n';
import { sources } from '../data/campaignData';

export function course(lang: Lang) {
  const t = copy(lang);
  return [
    [
      t('Bay of Biscay', 'Golfo de Bizkaia', 'Bizkaiko golkoa'),
      t(
        'An illustrative departure from France into the North Atlantic. Shipping lanes and tidal currents demand a close watch.',
        'Salida ilustrativa desde Francia al Atlántico Norte. El tráfico y las corrientes de marea exigen vigilancia.',
        'Frantziatik Ipar Atlantikorako balizko irteera. Itsas trafikoak eta mareek arreta handia eskatzen dute.',
      ),
    ],
    [
      t('Atlantic crossing', 'Cruce del Atlántico', 'Atlantikoa zeharkatu'),
      t(
        'The trade winds lead into the doldrums, where calm can give way to a squall in minutes.',
        'Los alisios dan paso a las calmas ecuatoriales, donde un chubasco puede llegar en minutos.',
        'Alisioen ondoren barealdi ekuatorialak datoz. Minutu gutxian zaparrada batek egoera alda dezake.',
      ),
    ],
    [
      t('Cape of Good Hope', 'Cabo de Buena Esperanza', 'Esperantza Oneko lurmuturra'),
      t(
        'Off southern Africa, the route turns east. The Agulhas Current can build steep seas against the wind.',
        'Al sur de África se vira al este. El viento contra la corriente de Agulhas puede levantar olas abruptas.',
        'Afrikako hegoaldean ekialdera biratzen da. Haizeak Agulhas korrontearen aurka olatu malkartsuak sor ditzake.',
      ),
    ],
    [
      t('Indian Ocean', 'Océano Índico', 'Indiako Ozeanoa'),
      t(
        'The Southern Ocean westerlies carry the yacht toward Cape Leeuwin. Short winter-like days leave little time for repairs.',
        'Los vientos del oeste llevan el barco hacia el cabo Leeuwin. En jornadas difíciles queda poco margen para reparaciones.',
        'Hego Ozeanoko mendebaldeko haizeek Leeuwin lurmuturrera daramate ontzia. Konponketak egiteko denbora gutxi dago.',
      ),
    ],
    [
      t('Tasmania', 'Tasmania', 'Tasmania'),
      t(
        'South of Australia, the skipper prepares for a long Pacific leg, checking rig tension, stores and sleep routines.',
        'Al sur de Australia, el patrón revisa la jarcia, las provisiones y las rutinas de sueño antes del Pacífico.',
        'Australiako hegoaldean, patroiak aparailua, hornigaiak eta lo erritmoa berrikusten ditu Pazifikora jo aurretik.',
      ),
    ],
    [
      t('Cape Horn', 'Cabo de Hornos', 'Horn lurmuturra'),
      t(
        'After thousands of miles of Pacific swell, rounding the Horn opens the way back into the Atlantic.',
        'Tras miles de millas de mar de fondo en el Pacífico, doblar Hornos abre el camino de regreso al Atlántico.',
        'Pazifikoko hondoko itsasoan milaka milia egin ondoren, Horn lurmuturra igarotzeak Atlantikorako bidea irekitzen du.',
      ),
    ],
    [
      t('The return north', 'Regreso al norte', 'Iparralderako itzulera'),
      t(
        'A second equator crossing, the Azores high and the final approaches to Europe stand between Carlos and the finish.',
        'Quedan un segundo cruce del ecuador, el anticiclón de las Azores y la aproximación final a Europa.',
        'Ekuatorea bigarrenez zeharkatu, Azoreetako antizikloia gainditu eta Europara hurbildu beharko du.',
      ),
    ],
  ];
}
const times = [1.5, 6.2, 9.5, 13.4, 16.5, 21, 26.2];

export default function RaceCourseSection({ lang }: { lang: Lang }) {
  const t = copy(lang);
  const legs = course(lang);
  const video = useRef<HTMLVideoElement>(null);
  const [leg, activate] = useState(0);
  const [movie, showMovie] = useState(false);
  function choose(i: number) {
    activate(i);
    if (video.current) {
      video.current.currentTime = times[i];
      video.current.pause();
    }
  }
  return (
    <section id="route" className="route">
      <div className="wrap section">
        <div className="split-heading">
          <div>
            <div className="eyebrow">
              <i />
              {t('The race', 'La regata', 'Estropada')}
            </div>
            <h2>
              {t('Three capes.', 'Tres cabos.', 'Hiru lurmutur.')}{' '}
              <em>{t('No stops.', 'Sin escalas.', 'Geldialdirik ez.')}</em>
            </h2>
          </div>
          <button className="action ghost" onClick={() => showMovie(!movie)}>
            {movie ? <Map size={17} /> : <Play size={16} />}
            {movie
              ? t('Interactive chart', 'Carta interactiva', 'Mapa interaktiboa')
              : t('Watch the route', 'Ver la ruta', 'Ikusi ibilbidea')}
          </button>
        </div>
        <div className="race-layout">
          <div className="mapbox">
            {movie ? (
              <video
                controls
                playsInline
                muted
                autoPlay
                ref={video}
                src="/video/ggr-route.mp4"
                poster="/video/ggr-route-poster.webp"
                onTimeUpdate={(e) =>
                  activate(
                    times.reduce((acc, start, i) => (e.currentTarget.currentTime >= start ? i : acc), 0),
                  )
                }
              />
            ) : (
              <Chart index={leg} choose={choose} />
            )}
          </div>
          <div className="leg-info">
            <div className="leg-options">
              {legs.map(([label], i) => (
                <button
                  key={i}
                  aria-label={'0' + (i + 1) + ' · ' + label}
                  aria-pressed={i === leg}
                  onClick={() => choose(i)}
                >
                  0{i + 1}
                </button>
              ))}
            </div>
            <div key={leg} className="leg-text">
              <h3>{legs[leg][0]}</h3>
              <p>{legs[leg][1]}</p>
            </div>
          </div>
        </div>
        <p className="disclosure">
          {t(
            'Illustrative route based on earlier editions. The organiser expects to announce the 2030 course and host port by September 2028.',
            'Ruta orientativa basada en ediciones anteriores. La organización prevé anunciar el recorrido y el puerto de 2030 a más tardar en septiembre de 2028.',
            'Aurreko edizioetan oinarritutako ibilbide orientagarria. Antolatzaileak 2030eko ibilbidea eta portua 2028ko irailerako iragartzea aurreikusten du.',
          )}{' '}
          <a href={sources.nor} target="_blank" rel="noreferrer">
            {t('Preliminary rules', 'Preanuncio de regata', 'Behin-behineko araudia')}{' '}
            <ArrowUpRight size={14} />
          </a>
        </p>
      </div>
    </section>
  );
}
