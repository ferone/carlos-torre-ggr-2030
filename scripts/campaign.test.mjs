import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import Stripe from 'stripe';
import { campaign } from '../api/campaign.js';

const origin = 'https://preview.example.invalid';
const env = {
  CAMPAIGN_EMAIL: 'campaign@example.invalid',
  CAMPAIGN_FROM: 'noreply@example.invalid',
  CAMPAIGN_RECIPIENT: 'Example sailing team',
  CAMPAIGN_PRIVACY_URL: origin + '/privacy',
  RESEND_API_KEY: 'fake-resend',
  STRIPE_SECRET_KEY: 'sk_test_example',
  STRIPE_WEBHOOK_SECRET: 'whsec_example',
};
const completed = {
  id: 'cs_test_session0000',
  payment_status: 'paid',
  livemode: false,
  amount_total: 2500,
  currency: 'eur',
  metadata: { campaign: 'carlos-torre-ggr-2030' },
};
const common = { requestId: randomUUID(), lang: 'en', consent: true };
const enquiry = {
  ...common,
  action: 'inquiry',
  name: 'Example',
  email: 'test@example.invalid',
  message: 'Example meeting request',
};
const checkout = { ...common, action: 'checkout', amount: 25 };
let ip = 0;
function post(body, headers = {}) {
  return new Request(origin + '/api/campaign', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': '192.0.2.' + ++ip, origin, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}
async function config(vars) {
  const res = await campaign(new Request(origin + '/api/campaign'), vars);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  return res.json();
}
const providerWith = (sessions) => ({ checkout: { sessions } });

test('Unconfigured previews accept neither enquiries nor payments', async () => {
  assert.deepEqual(await config({}), {
    mailReady: false,
    contact: null,
    recipient: null,
    payments: 'off',
    privacy: null,
    raised: null,
  });
  for (const payload of [enquiry, checkout]) assert.equal((await campaign(post(payload), {})).status, 503);
});
test('Live mode needs its own explicit switch and complete contact information', async () => {
  const ready = { ...env, STRIPE_SECRET_KEY: 'sk_live_example', CAMPAIGN_VERIFIED_EUR: '999' };
  assert.equal((await config(ready)).payments, 'off');
  ready.ENABLE_LIVE_DONATIONS = 'true';
  assert.equal((await config(ready)).payments, 'live');
  for (const field of Object.keys(env))
    assert.equal((await config({ ...ready, [field]: '' })).payments, 'off');
  const publicConfig = await config(ready);
  assert.equal(publicConfig.raised, 999);
  assert.equal((await config({ ...ready, CAMPAIGN_VERIFIED_EUR: '-3' })).raised, null);
  for (const secret of ['RESEND_API_KEY', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET'])
    assert.ok(!JSON.stringify(publicConfig).includes(ready[secret]));
  assert.equal((await config(env)).payments, 'test');
});
test('Form errors and missing consent never call a payment or email provider', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw Error('unexpected network');
  });
  const create = t.mock.fn(async () => {
    throw Error('unexpected checkout');
  });
  for (const data of [
    { ...enquiry, consent: false },
    { ...enquiry, website: 'hidden' },
    { ...enquiry, email: 'bad' },
    { ...enquiry, message: 'short' },
    null,
    'bad json',
    { ...checkout, consent: false },
    { ...checkout, requestId: '' },
    { ...checkout, lang: 'fr' },
    ...[null, -1, 0, 4, 10.05, '50', 10000].map((amount) => ({ ...checkout, amount })),
  ]) {
    assert.equal((await campaign(post(data), env, providerWith({ create }))).status, 400);
  }
  assert.equal((await campaign(post(enquiry, { origin: 'https://another.invalid' }), env)).status, 400);
  assert.equal(create.mock.callCount(), 0);
  assert.equal(fetch.mock.callCount(), 0);
});
test('A successful enquiry requires a successful provider response', async (t) => {
  const stub = t.mock.method(globalThis, 'fetch', async () => new Response('ok'));
  assert.deepEqual(await (await campaign(post(enquiry), env)).json(), { sent: true });
  const [url, init] = stub.mock.calls[0].arguments;
  assert.equal(url, 'https://api.resend.com/emails');
  const msg = JSON.parse(init.body);
  assert.deepEqual(msg.to, [env.CAMPAIGN_EMAIL]);
  assert.equal(msg.reply_to, enquiry.email);
  assert.equal(init.headers['Idempotency-Key'], 'ct-inquiry-' + common.requestId);
  stub.mock.mockImplementation(async () => new Response(null, { status: 500 }));
  assert.equal((await campaign(post(enquiry), env)).status, 503);
});
test('Checkout uses EUR cents, the current host, a campaign tag and a request key', async (t) => {
  const create = t.mock.fn(async () => ({ url: 'https://checkout.stripe.com/example' }));
  const result = await campaign(post({ ...checkout, lang: 'eu' }), env, providerWith({ create }));
  assert.equal((await result.json()).url, 'https://checkout.stripe.com/example');
  const [session, options] = create.mock.calls[0].arguments;
  assert.equal(session.line_items[0].price_data.unit_amount, 2500);
  assert.equal(session.line_items[0].price_data.currency, 'eur');
  assert.equal(session.locale, 'auto');
  assert.equal(session.success_url, origin + '/?lang=eu&payment={CHECKOUT_SESSION_ID}');
  assert.equal(session.cancel_url, origin + '/?lang=eu&payment=cancelled');
  assert.equal(session.metadata.campaign, completed.metadata.campaign);
  assert.equal(options.idempotencyKey, 'ct-payment-' + common.requestId);
});
test('Return status has to match this campaign, currency and payment mode', async () => {
  const status = async (object) =>
    campaign(
      post({ ...common, action: 'status', session: completed.id }),
      env,
      providerWith({ retrieve: async () => object }),
    );
  for (const patch of [{ metadata: {} }, { livemode: true }, { currency: 'usd' }])
    assert.equal((await status({ ...completed, ...patch })).status, 400);
  assert.deepEqual(await (await status(completed)).json(), { paid: true, amount: 25 });
  assert.equal((await (await status({ ...completed, payment_status: 'unpaid' })).json()).paid, false);
});
test('Signed confirmations respect Stripe delivery retries and ignore unrelated events', async (t) => {
  const stub = t.mock.method(globalThis, 'fetch', async () => new Response('ok'));
  const stripe = new Stripe(env.STRIPE_SECRET_KEY);
  const event = (object, type = 'checkout.session.completed') => {
    const payload = JSON.stringify({ type, data: { object } });
    const signature = stripe.webhooks.generateTestHeaderString({
      payload,
      secret: env.STRIPE_WEBHOOK_SECRET,
    });
    return campaign(post(payload, { 'stripe-signature': signature }), env, stripe);
  };
  assert.equal((await campaign(post('{}', { 'stripe-signature': 'invalid' }), env, stripe)).status, 400);
  for (const patch of [
    { metadata: {} },
    { livemode: true },
    { payment_status: 'unpaid' },
    { currency: 'usd' },
  ])
    await event({ ...completed, ...patch });
  await event(completed, 'checkout.session.expired');
  assert.equal(stub.mock.callCount(), 0);
  for (const kind of ['checkout.session.completed', 'checkout.session.async_payment_succeeded']) {
    assert.deepEqual(await (await event(completed, kind)).json(), { received: true });
  }
  assert.equal(stub.mock.callCount(), 2);
  assert.ok(stub.mock.calls.every((c) => c.arguments[1].headers['Idempotency-Key'] === 'ct-' + completed.id));
  stub.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  assert.equal((await event(completed)).status, 503);
});
