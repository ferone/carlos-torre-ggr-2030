import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowUpRight, Check, Copy, Download, Heart, X } from 'lucide-react';
import { copy, formatEur, type Lang } from '../lib/i18n';
import { FUNDING_PLAN as F, packages, pdfPath, sources, type Tier } from '../data/campaignData';
import { requestCampaign, type SupportConfig } from '../lib/campaignApi';

export type Intent = Tier | 'donate' | 'payment';
type Props = {
  lang: Lang;
  intent: Intent;
  config: SupportConfig;
  brand: string;
  boat: string;
  close: () => void;
  payment: string | null;
};

export function SponsorInquiryModal({ lang, intent, config, brand, boat, close, payment }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const t = copy(lang);
  const offers = packages(lang);
  const gift = intent === 'donate';
  const [tier, choose] = useState<Tier>(intent === 'donate' || intent === 'payment' ? 'support' : intent);
  const offer = offers.find((o) => o.id === tier)!;
  const [amount, change] = useState(String(F.contributionOptions[1]));
  const [miles, byMiles] = useState(false);
  const [distance, adjust] = useState(5);
  const value = miles ? distance * F.nauticalMileEur : Number(amount);
  const [busy, working] = useState(false);
  const [error, warn] = useState(false);
  const [draft, prepare] = useState('');
  const [copied, mark] = useState(false);
  const [sent, done] = useState(false);
  const [paid, setPaid] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const requestId = useRef(crypto.randomUUID());
  const canSend = gift ? config.payments !== 'off' : config.mailReady;
  const edit = () => {
    requestId.current = crypto.randomUUID();
    mark(false);
    warn(false);
    prepare('');
  };
  useEffect(() => {
    dialog.current?.showModal();
    if (intent !== 'payment' || !payment || payment === 'cancelled') return;
    let active = true;
    working(true);
    requestCampaign({ action: 'status', session: payment, lang, requestId: requestId.current })
      .then((data) => {
        if (active) {
          if (data.paid) setPaid(data.amount);
          else setPending(true);
        }
      })
      .catch(() => {
        if (active) warn(true);
      })
      .finally(() => {
        if (active) working(false);
      });
    return () => {
      active = false;
    };
  }, [intent, payment, lang]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    warn(false);
    const data = new FormData(e.currentTarget);
    const get = (k: string) => String(data.get(k) ?? '').trim();
    const money = formatEur(value, lang) + (miles ? ' (' + distance + ' NM)' : '');
    const message = gift
      ? t(
          'Hello Carlos, I would like to contribute ' + money + ' to the GGR 2030 campaign. How can I help?',
          'Hola Carlos, me gustaría aportar ' + money + ' a la campaña GGR 2030. ¿Cómo puedo hacerlo?',
          'Kaixo Carlos, ' + money + ' eman nahi dizkiot GGR 2030 kanpainari. Nola egin dezaket?',
        )
      : [
          t(
            'Hello Carlos, I would like to arrange a meeting about the 2030 project.',
            'Hola Carlos, quisiera concertar una reunión sobre el proyecto de 2030.',
            'Kaixo Carlos, 2030eko proiektuari buruzko bilera bat eskatu nahi dut.',
          ),
          [get('name'), get('org'), get('email')].filter(Boolean).join(' · '),
          offer.title + ' · ' + offer.price,
          get('investment'),
          get('meeting'),
          get('notes'),
          boat + (brand ? ' · ' + brand : ''),
        ]
          .filter(Boolean)
          .join('\n');
    if (!canSend) {
      prepare(message);
      return;
    }
    working(true);
    try {
      const payload = {
        lang,
        requestId: requestId.current,
        website: get('website'),
        consent: data.has('consent'),
      };
      if (gift) {
        const result = await requestCampaign({ ...payload, action: 'checkout', amount: value });
        if (new URL(result.url).origin !== 'https://checkout.stripe.com') throw Error('Checkout unavailable');
        location.assign(result.url);
      } else {
        const result = await requestCampaign({
          ...payload,
          action: 'inquiry',
          name: get('name'),
          email: get('email'),
          message,
        });
        if (!result.sent) throw Error('Delivery unavailable');
        done(true);
      }
    } catch {
      warn(true);
      prepare(message);
    } finally {
      working(false);
    }
  }
  async function copyDraft() {
    try {
      await navigator.clipboard.writeText(draft);
      mark(true);
    } catch {
      dialog.current?.querySelector<HTMLTextAreaElement>('.draft')?.select();
    }
  }
  return (
    <dialog
      ref={dialog}
      className="support-modal"
      onClose={close}
      aria-labelledby="modal-heading"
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
      <div className="eyebrow">
        <i />
        Carlos Torre · GGR 2030
      </div>
      <h2 id="modal-heading">
        {intent === 'payment'
          ? t('Your contribution', 'Tu aportación', 'Zure ekarpena')
          : gift
            ? t('Support Carlos', 'Apoya a Carlos', 'Babestu Carlos')
            : t('Meet the team', 'Habla con el equipo', 'Hitz egin taldearekin')}
      </h2>
      {config.payments === 'test' && (gift || intent === 'payment') && (
        <p className="notice">
          {t(
            'Test checkout only. No money will move.',
            'Pago de prueba. No se realizará ningún cargo.',
            'Probako ordainketa. Ez da dirurik kobratuko.',
          )}
        </p>
      )}
      {intent === 'payment' ? (
        <p role="status">
          {payment === 'cancelled'
            ? t('Checkout cancelled.', 'Pago cancelado.', 'Ordainketa bertan behera geratu da.')
            : busy
              ? t('Verifying payment…', 'Verificando pago…', 'Ordainketa egiaztatzen…')
              : paid !== null
                ? t(
                    'Thank you. Payment confirmed.',
                    'Gracias. Pago confirmado.',
                    'Eskerrik asko. Ordainketa baieztatuta.',
                  ) +
                  ' ' +
                  formatEur(paid, lang)
                : pending
                  ? t('Payment is being processed.', 'Pago en proceso.', 'Ordainketa prozesatzen.')
                  : t(
                      'Payment could not be verified. Please check with the team before trying again.',
                      'No se pudo verificar el pago. Consulta al equipo antes de repetirlo.',
                      'Ezin izan da ordainketa egiaztatu. Galdetu taldeari berriro saiatu aurretik.',
                    )}
        </p>
      ) : sent ? (
        <p role="status">
          {t(
            'Thank you. Your request was submitted to the campaign team.',
            'Gracias. Tu solicitud se ha enviado al equipo.',
            'Eskerrik asko. Eskaera taldeari bidali zaio.',
          )}
        </p>
      ) : (
        <>
          <form hidden={!!draft} onSubmit={submit} onChange={edit}>
            <input hidden tabIndex={-1} aria-hidden="true" name="website" autoComplete="off" />
            {gift ? (
              <>
                <p>
                  {t(
                    'Choose a one-time contribution in euros.',
                    'Elige una aportación puntual en euros.',
                    'Aukeratu behin bakarrik egiteko ekarpena, eurotan.',
                  )}
                </p>
                <div className="gift-type">
                  <button
                    type="button"
                    aria-pressed={!miles}
                    onClick={() => {
                      edit();
                      byMiles(false);
                    }}
                  >
                    {t('Choose amount', 'Elegir importe', 'Aukeratu kopurua')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={miles}
                    onClick={() => {
                      edit();
                      byMiles(true);
                    }}
                  >
                    {t('Back a mile', 'Apoyar millas', 'Babestu miliak')}
                  </button>
                </div>
                {miles ? (
                  <div className="miles-field">
                    <label>
                      <span>
                        {distance} NM <strong>{formatEur(value, lang)}</strong>
                      </span>
                      <input
                        aria-label={t('Nautical miles', 'Millas náuticas', 'Itsas miliak')}
                        type="range"
                        min="1"
                        max="250"
                        step="1"
                        value={distance}
                        onChange={(e) => adjust(+e.target.value)}
                      />
                    </label>
                    <p>
                      {t(
                        'Each symbolic mile represents ' +
                          formatEur(F.nauticalMileEur, lang) +
                          ' for the campaign.',
                        'Cada milla simbólica equivale a ' +
                          formatEur(F.nauticalMileEur, lang) +
                          ' para la campaña.',
                        'Milia sinboliko bakoitzeko ' + formatEur(F.nauticalMileEur, lang) + ' kanpainarako.',
                      )}
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="donations">
                      {F.contributionOptions.map((n) => (
                        <button
                          type="button"
                          aria-pressed={Number(amount) === n}
                          key={n}
                          onClick={() => {
                            edit();
                            change(String(n));
                          }}
                        >
                          {formatEur(n, lang)}
                        </button>
                      ))}
                    </div>
                    <label>
                      {t('Your amount (€)', 'Importe (€)', 'Zenbatekoa (€)')}
                      <input
                        type="number"
                        inputMode="numeric"
                        min="5"
                        max="9999"
                        step="1"
                        value={amount}
                        onChange={(e) => change(e.target.value)}
                        required
                      />
                    </label>
                  </>
                )}
                {!canSend && (
                  <p className="notice">
                    {t(
                      'Online payments are not open yet. Prepare a message for Carlos to ask how to contribute. No payment is taken.',
                      'Los pagos en línea aún no están disponibles. Prepara un mensaje para preguntar a Carlos cómo contribuir. No se hará ningún cargo.',
                      'Lineako ordainketak ez daude oraindik irekita. Prestatu mezu bat Carlosentzat, ekarpena nola egin galdetzeko. Ez da ezer kobratuko.',
                    )}
                  </p>
                )}
              </>
            ) : (
              <>
                {!canSend && (
                  <p className="notice">
                    {t(
                      'Prepare an introduction to send directly to Carlos. Your details stay in this browser until you share it.',
                      'Prepara un mensaje para Carlos. Tus datos se quedan en tu navegador hasta que decidas compartirlos.',
                      'Prestatu mezu bat Carlosentzat. Zure datuak nabigatzailean geratuko dira partekatzen dituzun arte.',
                    )}
                  </p>
                )}
                <label>
                  {t('Partnership', 'Patrocinio', 'Babesletza')}
                  <select value={tier} onChange={(e) => choose(e.target.value as Tier)}>
                    {offers.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.title}
                      </option>
                    ))}
                  </select>
                  <span className="selected-tier" aria-live="polite">
                    {offer.price}
                  </span>
                </label>
                <div className="field-pair">
                  <label>
                    {t('Full name', 'Nombre', 'Izen-abizenak')}
                    <input name="name" minLength={2} maxLength={100} required autoComplete="name" />
                  </label>
                  <label>
                    {t('Organisation', 'Organización', 'Erakundea')}
                    <input name="org" maxLength={110} required autoComplete="organization" />
                  </label>
                </div>
                <label>
                  {t('Email', 'Correo', 'Posta elektronikoa')}
                  {!canSend && t(' (optional)', ' (opcional)', ' (aukerakoa)')}
                  <input type="email" name="email" maxLength={250} required={canSend} autoComplete="email" />
                </label>
                <div className="field-pair">
                  <label>
                    {t('Indicative budget', 'Presupuesto orientativo', 'Aurrekontua')}
                    <input name="investment" maxLength={70} placeholder={offer.price} />
                  </label>
                  <label>
                    {t('Meeting availability', 'Disponibilidad', 'Noiz bildu')}
                    <input
                      name="meeting"
                      maxLength={150}
                      placeholder={t('Day, time & zone', 'Día, hora y zona', 'Eguna, ordua eta eremua')}
                    />
                  </label>
                </div>
                <label>
                  {t('What interests you?', '¿Qué te interesa?', 'Zer interesatzen zaizu?')}
                  <textarea name="notes" rows={3} maxLength={1300} />
                </label>
              </>
            )}
            {canSend && (
              <label className="consent">
                <input type="checkbox" required name="consent" />
                <span>
                  {config.recipient} ·{' '}
                  {gift
                    ? t(
                        'Stripe will process the payment.',
                        'Stripe procesará el pago.',
                        'Stripe-k ordainketa prozesatuko du.',
                      )
                    : t(
                        'I agree to be contacted about this enquiry.',
                        'Acepto recibir una respuesta a mi consulta.',
                        'Kontsultaren erantzuna jasotzea onartzen dut.',
                      )}{' '}
                  <a href={config.privacy!} target="_blank" rel="noreferrer">
                    {t('Privacy', 'Privacidad', 'Pribatutasuna')}
                  </a>
                </span>
              </label>
            )}
            <button type="submit" className="action navy" disabled={busy}>
              {busy
                ? '…'
                : !canSend
                  ? t('Prepare message', 'Preparar mensaje', 'Prestatu mezua')
                  : gift
                    ? t('Continue to Stripe', 'Continuar a Stripe', 'Jarraitu Stripe-ra')
                    : t('Send enquiry', 'Enviar consulta', 'Bidali kontsulta')}
              {gift ? <Heart size={16} /> : <ArrowUpRight size={16} />}
            </button>
          </form>
          {draft && (
            <div className="draft-box">
              {error && (
                <p role="alert">
                  {t(
                    'We could not confirm submission.',
                    'No hemos podido confirmar el envío.',
                    'Ezin izan dugu bidalketa baieztatu.',
                  )}
                </p>
              )}
              <p>
                {t(
                  'Copy this message and send it to Carlos via Instagram. Nothing has been sent automatically.',
                  'Copia el mensaje y envíaselo a Carlos por Instagram. No se ha enviado automáticamente.',
                  'Kopiatu mezua eta bidali Carlosi Instagram bidez. Ez da automatikoki bidali.',
                )}
              </p>
              <textarea
                readOnly
                rows={6}
                className="draft"
                aria-label={t('Message', 'Mensaje', 'Mezua')}
                value={draft}
              />
              <div className="actions">
                <button className="action navy" onClick={copyDraft}>
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? t('Copied', 'Copiado', 'Kopiatuta') : t('Copy', 'Copiar', 'Kopiatu')}
                </button>
                <a className="action outline" href={sources.instagram} target="_blank" rel="noreferrer">
                  Instagram <ArrowUpRight size={16} />
                </a>
              </div>
              {config.contact && (
                <a
                  href={'mailto:' + config.contact + '?subject=GGR%202030&body=' + encodeURIComponent(draft)}
                >
                  {config.contact}
                </a>
              )}
              <a
                className="save-message"
                href={'data:text/plain;charset=utf-8,' + encodeURIComponent(draft)}
                download={'Carlos-Torre-2030-' + lang + '.txt'}
              >
                <Download size={15} />
                {t('Save the message', 'Guardar el mensaje', 'Gorde mezua')}
              </a>
              <button className="text-link" onClick={edit}>
                {t('Edit message', 'Editar mensaje', 'Editatu mezua')}
              </button>
            </div>
          )}
        </>
      )}
      <div className="support-footer">
        <a href={sources.instagram} target="_blank" rel="noreferrer">
          @carlosgoldenglobe ↗
        </a>
        <a href={pdfPath(lang)} download>
          <Download size={15} /> PDF
        </a>
      </div>
    </dialog>
  );
}
