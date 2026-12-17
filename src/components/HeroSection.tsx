import { ArrowDown, ArrowUpRight, Download, Heart, Menu, Play, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { basque, FUNDING_PLAN, pdfPath } from '../data/campaignData';
import { copy, formatEur, localNumber, type Lang } from '../lib/i18n';

export function Wordmark() {
  return (
    <a className="wordmark" href="#top">
      <img src="/favicon.svg" width="47" height="46" alt="" />
      <span>
        Carlos Torre<small>{basque ? 'Euskadi  /  ' : ''}GGR 2030</small>
      </span>
    </a>
  );
}

type Props = {
  lang: Lang;
  language: (lang: Lang) => void;
  donate: () => void;
  watch: () => void;
  deferArt: boolean;
};
export function HeroSection({ lang, language, donate, watch, deferArt }: Props) {
  const [menu, setMenu] = useState(false);
  const head = useRef<HTMLElement>(null);
  const t = copy(lang);
  const items = [
    ['skipper', t('The skipper', 'El patrón', 'Patroia')],
    ...(basque ? [['euskadi', 'Euskadi']] : []),
    ['boat-build', t('The yacht', 'El barco', 'Ontzia')],
    ['route', t('The race', 'La regata', 'Estropada')],
    ['partners', t('Partnerships', 'Patrocinio', 'Babesletza')],
  ];
  useEffect(() => {
    function scroll() {
      const y = window.scrollY;
      head.current?.classList.toggle('solid', y > 45);
      head.current?.style.setProperty(
        '--reading',
        String(y / Math.max(1, document.documentElement.scrollHeight - window.innerHeight)),
      );
    }
    function key(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenu(false);
    }
    scroll();
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('keydown', key);
    return () => {
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('keydown', key);
    };
  }, []);
  const sponsor = t('Become a partner', 'Ser patrocinador', 'Izan babesle');
  const give = t('Donate', 'Donar', 'Dohaintza');
  return (
    <>
      <a className="skip" href="#skipper">
        {t('Skip to content', 'Ir al contenido', 'Edukira joan')}
      </a>
      <header ref={head} className={'masthead ' + (menu ? 'open' : '')}>
        <div className="wrap nav-row">
          <Wordmark />
          <nav id="primary" onClick={() => setMenu(false)}>
            {items.map(([id, label]) => (
              <a key={id} href={'#' + id}>
                {label}
              </a>
            ))}
            <a className="mobile-only" href={pdfPath(lang)} download>
              {t('Partnership dossier', 'Dosier de patrocinio', 'Babesletza txostena')} <Download size={18} />
            </a>
            <button className="mobile-only" onClick={donate}>
              {give} <Heart size={18} />
            </button>
          </nav>
          <div className="nav-actions">
            {basque && (
              <div className="languages" aria-label={t('Language', 'Idioma', 'Hizkuntza')}>
                {(['es', 'eu', 'en'] as const).map((l) => (
                  <button key={l} lang={l} aria-pressed={lang === l} onClick={() => language(l)}>
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>
            )}
            <button className="nav-gift" aria-label={give} onClick={donate}>
              <Heart size={16} />
              <span>{give}</span>
            </button>
            <a className="dossier-link" href={pdfPath(lang)} download>
              <Download size={17} />
              {t('Sponsor dossier', 'Dosier PDF', 'Txostena')}
            </a>
            <button
              className="menu-toggle"
              aria-label={t('Menu', 'Menú', 'Menua')}
              aria-expanded={menu}
              aria-controls="primary"
              onClick={() => setMenu(!menu)}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <section className="hero" id="top">
        {!deferArt && (
          <picture className="hero-art">
            <source media="(max-width: 740px)" srcSet="/images/art/atlantic-small.webp" />
            <img fetchPriority="high" src="/images/art/atlantic.webp" alt="" width="1672" height="941" />
          </picture>
        )}
        <div className="wrap hero-inner">
          <div className="hero-copy">
            <div className="eyebrow">
              <i /> Golden Globe Race 2030
            </div>
            <h1>
              {basque ? 'Euskadi,' : 'One sailor.'}
              <br />
              <em>
                {basque ? t('under sail', 'a toda vela', 'belaz bela') : 'One world'}
                <b>.</b>
              </em>
            </h1>
            <p>
              {basque
                ? t(
                    'A proposal to take Basque maritime heritage around the world with Carlos Torre. Solo, non-stop, navigating by the stars.',
                    'Carlos Torre propone llevar la tradición marítima vasca alrededor del mundo. En solitario, sin escalas y guiado por las estrellas.',
                    'Carlos Torrek euskal itsas tradizioa munduan zehar eramatea proposatzen du. Bakarrik, geldialdirik gabe eta izarrak gidari.',
                  )
                : 'Carlos Torre is preparing to sail around the world solo, non‑stop, with a sextant and paper charts.'}
            </p>
            <div className="actions">
              <a className="action primary" href="#partners">
                {sponsor}
                <ArrowUpRight size={19} />
              </a>
              <button className="action ghost" onClick={donate}>
                <Heart size={17} />
                {give}
              </button>
            </div>
          </div>
          <div className="hero-foot">
            <div className="figures">
              <div>
                <strong>
                  {localNumber(30000, lang)} <small>NM</small>
                </strong>
                <span>{t('Est. distance', 'Distancia estimada', 'Gutxi gorabehera')}</span>
              </div>
              <div>
                <strong>250+</strong>
                <span>{t('Days at sea', 'Días en el mar', 'Egun itsasoan')}</span>
              </div>
              <div>
                <strong>{formatEur(FUNDING_PLAN.totalEur, lang, true)}</strong>
                <span>{t('Funding goal', 'Objetivo económico', 'Helburua')}</span>
              </div>
            </div>
            <button className="play-hero" onClick={watch}>
              <i>
                <Play size={17} fill="currentColor" />
              </i>
              <span>
                {t('Watch the build', 'Ver el montaje', 'Ikusi muntaketa')}
                <small>00:35 &nbsp; / &nbsp; 3D</small>
              </span>
            </button>
            <a className="scroll-cue" href="#skipper" aria-label={t('Explore', 'Explorar', 'Arakatu')}>
              <ArrowDown size={20} />
            </a>
          </div>
        </div>
      </section>
    </>
  );
}
