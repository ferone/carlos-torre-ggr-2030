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
