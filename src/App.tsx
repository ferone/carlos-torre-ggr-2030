import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import Dossier from './components/Dossier';
import { ArrowUp, Instagram, Youtube } from 'lucide-react';
import { basque, pdfPath, sources } from './data/campaignData';
import { HeroSection, Wordmark } from './components/HeroSection';
import { SkipperSection, Heritage } from './components/SkipperSection';
import { ScrollMorphStage, FilmDialog, modelName } from './components/ScrollMorphStage';
import { SponsorInquiryModal, type Intent } from './components/SponsorInquiryModal';
import SponsorshipSection, { MediaImpact, Story } from './components/SponsorshipSection';
import { copy, type Lang } from './lib/i18n';
import { initialConfig, readCampaignConfig } from './lib/campaignApi';
import type { YachtModelId } from './lib/yacht/types';
import { requestedMode } from './lib/yacht/resolution';

import Studio from './components/Yacht3DAssembly';
import Race from './components/RaceCourseSection';
const params = new URLSearchParams(location.search);
const payment = params.get('payment');
const language = params.get('lang');
const initialLang: Lang = basque ? (language === 'eu' || language === 'en' ? language : 'es') : 'en';

export default function App() {
  const [lang, setLang] = useState<Lang>(initialLang);
  const [model, select] = useState<YachtModelId>(
    params.get('boat') === 'endurance' ? 'endurance-35' : 'cape-george-36',
  );
  const [brand, setBrand] = useState('');
  const [printing, setPrinting] = useState(false);
  const [watch, film] = useState(false);
  const [intent, contact] = useState<Intent | null>(payment ? 'payment' : null);
  const [config, configure] = useState(initialConfig);
  const [near, load] = useState(false);
  // A direct studio visit can leave the rest of the page covered indefinitely.
  // Defer its images, map and video until the first exit without remounting WebGL.
  const [studioOnly, setStudioOnly] = useState(!!requestedMode(params.get('studio')));
  const studio = useRef<HTMLElement>(null);
  const t = copy(lang);
  const print = params.has('print');
  const donate = () => contact('donate');

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title =
      'Carlos Torre · Golden Globe Race 2030 | ' +
      (basque ? t('Euskadi proposal', 'Propuesta Euskadi', 'Euskadi proposamena') : 'Partnerships');
  }, [lang]);
  useEffect(() => {
    if (print) return;
    const url = new URL(location.href);
    if (payment) {
      url.searchParams.delete('payment');
      history.replaceState(null, '', url);
    }
    readCampaignConfig()
      .then(configure)
      .catch(() => {});
    let pending: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(pending);
        // Crossing the viewer on an anchor jump should not compile Three.js.
        if (entry.isIntersecting)
          pending = window.setTimeout(
            () => {
              load(true);
              observer.disconnect();
            },
            location.hash === '#yacht-studio' ? 0 : 180,
          );
      },
      { rootMargin: '520px' },
    );
    observer.observe(studio.current!);
    const anchor = location.hash;
    let active = true;
    if (anchor)
      void document.fonts.ready.then(() =>
        requestAnimationFrame(() => {
          if (active && anchor === location.hash)
            document.getElementById(anchor.slice(1))?.scrollIntoView({ behavior: 'instant' });
        }),
      );
    return () => {
      active = false;
      window.clearTimeout(pending);
      observer.disconnect();
    };
  }, [print]);

  useEffect(() => {
    // Build the print tree synchronously only when a browser requests it.
    if (print) return;
    const before = () => flushSync(() => setPrinting(true));
    const after = () => setPrinting(false);
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, [print]);
  function changeLang(l: Lang) {
    setLang(l);
    const url = new URL(location.href);
    url.searchParams.set('lang', l);
    history.replaceState(null, '', url);
  }
  function showPage() {
    if (!studioOnly) return;
    setStudioOnly(false);
    requestAnimationFrame(() => studio.current?.scrollIntoView({ behavior: 'instant' }));
  }
  if (print) return <Dossier lang={lang} brief={params.get('print') === 'brief'} />;
  return (
    <>
      <div className={basque ? 'campaign basque' : 'campaign'}>
        <HeroSection
          lang={lang}
          language={changeLang}
          donate={donate}
          watch={() => film(true)}
          deferArt={studioOnly}
        />
        <main>
          {!studioOnly && (
            <>
              <SkipperSection lang={lang} />
              {basque && <Heritage lang={lang} />}
              <ScrollMorphStage lang={lang} model={model} select={select} />
            </>
          )}
          <section id="yacht-studio" ref={studio}>
            <Studio
              onExit={showPage}
              near={near}
              suspended={watch || !!intent || printing}
              model={model}
              select={select}
              lang={lang}
              brand={brand}
              setBrand={setBrand}
              contact={() => contact(basque ? 'institution' : 'title')}
              watchFilm={() => film(true)}
            />
          </section>
          {!studioOnly && (
            <>
              <Race lang={lang} />
              <Story lang={lang} />
              <MediaImpact lang={lang} />
              <SponsorshipSection lang={lang} contact={contact} donate={donate} raised={config.raised} />
            </>
          )}
        </main>
        <footer>
          <div className="wrap">
            <Wordmark />
            <a href={sources.instagram} target="_blank" rel="noreferrer">
              <Instagram size={18} />
              @carlosgoldenglobe
            </a>
            <a href={sources.youtube} target="_blank" rel="noreferrer">
              <Youtube size={20} /> YouTube
            </a>
            <a href={pdfPath(lang)} download>
              {t('Dossier', 'Dosier', 'Txostena')} PDF ↓
            </a>
            <a href="#top" aria-label={t('Top', 'Inicio', 'Hasiera')}>
              <ArrowUp />
            </a>
            <p>
              {t(
                'Independent campaign for a provisional entry. Yacht images include concept artwork and 3D studies.',
                'Campaña independiente para una inscripción provisional. Las imágenes incluyen ilustraciones conceptuales y modelos 3D.',
                'Behin-behineko hautagaitzarako kanpaina independentea. Irudien artean ilustrazioak eta 3D ereduak daude.',
              )}
            </p>
          </div>
        </footer>
        {intent && (
          <SponsorInquiryModal
            lang={lang}
            config={config}
            brand={brand}
            boat={modelName(model)}
            intent={intent}
            payment={payment}
            close={() => contact(null)}
          />
        )}
        {watch && <FilmDialog lang={lang} model={model} close={() => film(false)} />}
      </div>
      {printing && <Dossier lang={lang} brief />}
    </>
  );
}
