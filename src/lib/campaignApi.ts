export type SupportConfig = {
  recipient: string | null;
  contact: string | null;
  mailReady: boolean;
  payments: 'off' | 'test' | 'live';
  privacy: string | null;
  raised: number | null;
};
export const initialConfig: SupportConfig = {
  recipient: null,
  contact: null,
  mailReady: false,
  payments: 'off',
  privacy: null,
  raised: null,
};

// A stale configuration endpoint must not break the rest of the site or
// enable a payment flow without the recipient and privacy information.
export async function readCampaignConfig(): Promise<SupportConfig> {
  const config = await requestCampaign();
  if (
    !config ||
    (config.raised !== null && (!Number.isSafeInteger(config.raised) || config.raised < 0)) ||
    (config.recipient !== null && typeof config.recipient !== 'string') ||
    (config.contact !== null && typeof config.contact !== 'string') ||
    (config.privacy !== null && typeof config.privacy !== 'string') ||
    typeof config.mailReady !== 'boolean' ||
    !['off', 'test', 'live'].includes(config.payments) ||
    (config.mailReady && !(config.recipient && config.contact && config.privacy?.startsWith('https://'))) ||
    (!config.mailReady && config.payments !== 'off')
  )
    return initialConfig;
  return config;
}

export async function requestCampaign(data?: Record<string, unknown>) {
  const response = await fetch('/api/campaign', {
    signal: AbortSignal.timeout(16000),
    ...(data
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }
      : {}),
  });
  if (!response.ok || !response.headers.get('content-type')?.includes('application/json'))
    throw Error('Campaign service unavailable');
  return response.json();
}
