import Stripe from 'stripe';
import { createHash } from 'node:crypto';

const tag = 'carlos-torre-ggr-2030';
const email = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const json = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const disabled = () => json({ error: 'unavailable' }, 503);
const bad = () => json({ error: 'invalid' }, 400);
const limits = new Map();

// Best-effort burst control for each warm function instance. No personal
// details or message bodies are logged.
function tooMany(request) {
  const key = createHash('sha256')
    .update(request.headers.get('x-real-ip') || 'local')
    .digest('hex');
  const now = Date.now();
  for (const [k, v] of limits) if (v.until <= now) limits.delete(k);
  if (limits.size > 4000) return true;
  const entry = limits.get(key) || { count: 0, until: now + 60_000 };
  limits.set(key, entry);
  return ++entry.count > 10;
}

function readConfig(env) {
  const recipient = env.CAMPAIGN_RECIPIENT?.trim();
  const address = env.CAMPAIGN_EMAIL?.trim();
  const contact = address && email.test(address) ? address : null;
  const mailReady = Boolean(
    contact &&
    env.RESEND_API_KEY &&
    env.CAMPAIGN_FROM &&
    recipient &&
    env.CAMPAIGN_PRIVACY_URL?.startsWith('https://'),
  );
  const ready = mailReady && env.STRIPE_WEBHOOK_SECRET && env.STRIPE_SECRET_KEY;
  const live = ready && env.STRIPE_SECRET_KEY.startsWith('sk_live_') && env.ENABLE_LIVE_DONATIONS === 'true';
  const test = ready && env.STRIPE_SECRET_KEY.startsWith('sk_test_');
  const raised = env.CAMPAIGN_VERIFIED_EUR;
  return {
    recipient: recipient || null,
    contact,
    mailReady,
    payments: live ? 'live' : test ? 'test' : 'off',
    privacy: mailReady ? env.CAMPAIGN_PRIVACY_URL : null,
    raised: raised && /^\d{1,9}$/.test(raised) ? Number(raised) : null,
  };
}

async function notify(env, config, subject, text, id, reply) {
  const result = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    signal: AbortSignal.timeout(9000),
    headers: {
      Authorization: 'Bearer ' + env.RESEND_API_KEY,
      'Content-Type': 'application/json',
      'Idempotency-Key': id,
    },
    body: JSON.stringify({ from: env.CAMPAIGN_FROM, to: [config.contact], subject, text, reply_to: reply }),
  });
  if (!result.ok) throw Error('delivery');
}

export async function campaign(request, env = process.env, provider) {
  const config = readConfig(env);
  if (request.method === 'GET') return json(config);
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  const signed = request.headers.get('stripe-signature');
  const maxBytes = signed ? 256000 : 12000;
  if (Number(request.headers.get('content-length')) > maxBytes) return bad();
  if (!request.headers.get('content-type')?.startsWith('application/json')) return bad();
  const raw = await request.text();
  if (raw.length > maxBytes) return bad();
  const stripe = () => provider ?? new Stripe(env.STRIPE_SECRET_KEY, { maxNetworkRetries: 1 });
  if (signed) {
    if (config.payments === 'off') return disabled();
    let event;
    try {
      event = stripe().webhooks.constructEvent(raw, signed, env.STRIPE_WEBHOOK_SECRET);
    } catch {
      return bad();
    }
    const session = event.data.object;
    if (
      ['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(event.type) &&
      session.payment_status === 'paid' &&
      session.metadata?.campaign === tag &&
      session.currency === 'eur' &&
      session.livemode === (config.payments === 'live')
    ) {
      try {
        await notify(
          env,
          config,
          'GGR 2030 · ' + config.payments + ' · EUR ' + session.amount_total / 100,
          'Stripe confirmed a contribution. Verify and reconcile in the Stripe dashboard.\n' + session.id,
          'ct-' + session.id,
        );
      } catch {
        return disabled();
      }
    }
    return json({ received: true });
  }
  if (tooMany(request)) return json({ error: 'limit' }, 429);
  let input;
  try {
    input = JSON.parse(raw);
  } catch {
    return bad();
  }
  if (!input || typeof input !== 'object' || input.website) return bad();
  const { action, lang } = input;
  if (!['en', 'es', 'eu'].includes(lang)) return bad();
  const origin = new URL(request.url).origin;
  if (request.headers.has('origin') && request.headers.get('origin') !== origin) return bad();
  const id = input.requestId;
  if (!/^[a-f0-9-]{36}$/.test(id)) return bad();
  try {
    if (action === 'inquiry') {
      if (!config.mailReady) return disabled();
      if (
        input.consent !== true ||
        typeof input.email !== 'string' ||
        !email.test(input.email) ||
        input.email.length > 254 ||
        typeof input.name !== 'string' ||
        input.name.trim().length < 2 ||
        input.name.length > 110 ||
        typeof input.message !== 'string' ||
        input.message.trim().length < 10 ||
        input.message.length > 3800
      )
        return bad();
      await notify(
        env,
        config,
        'Carlos Torre · Partnership enquiry · ' + lang.toUpperCase(),
        input.name + ' <' + input.email + '>\n\n' + input.message,
        'ct-inquiry-' + id,
        input.email,
      );
      return json({ sent: true });
    }
    if (config.payments === 'off') return disabled();
    if (action === 'checkout') {
      if (
        !Number.isSafeInteger(input.amount) ||
        input.amount < 5 ||
        input.amount > 9999 ||
        input.consent !== true
      )
        return bad();
      const session = await stripe().checkout.sessions.create(
        {
          mode: 'payment',
          locale: lang === 'eu' ? 'auto' : lang,
          metadata: { campaign: tag },
          payment_intent_data: { metadata: { campaign: tag } },
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: 'eur',
                unit_amount: input.amount * 100,
                product_data: {
                  name: 'Carlos Torre · Golden Globe Race 2030',
                  description: config.recipient,
                },
              },
            },
          ],
          success_url: origin + '/?lang=' + lang + '&payment={CHECKOUT_SESSION_ID}',
          cancel_url: origin + '/?lang=' + lang + '&payment=cancelled',
        },
        { idempotencyKey: 'ct-payment-' + id },
      );
      return json({ url: session.url });
    }
    if (action === 'status') {
      if (typeof input.session !== 'string' || !/^cs_(live|test)_[a-zA-Z0-9]{10,180}$/.test(input.session))
        return bad();
      const s = await stripe().checkout.sessions.retrieve(input.session);
      if (s.metadata?.campaign !== tag || s.currency !== 'eur' || s.livemode !== (config.payments === 'live'))
        return bad();
      return json({ paid: s.payment_status === 'paid', amount: s.amount_total / 100 });
    }
    return bad();
  } catch {
    return disabled();
  }
}
export default { fetch: (request) => campaign(request) };
