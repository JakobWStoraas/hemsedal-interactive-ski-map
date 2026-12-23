import { ResortStatusResponseSchema, type ResortStatusResponse } from '../../shared/types.js';

export async function fetchHemsedalStatus(forceRefresh = false): Promise<ResortStatusResponse> {
  const isStatic = import.meta.env.VITE_STATIC_MODE === '1';
  const baseUrl = import.meta.env.BASE_URL || '/';

  const url = isStatic
    ? `${baseUrl}api/hemsedal/status.json${forceRefresh ? `?t=${Date.now()}` : ''}`
    : forceRefresh
      ? '/api/hemsedal/status?refresh=1'
      : '/api/hemsedal/status';

  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
    cache: forceRefresh ? 'no-cache' : 'default',
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Hemsedal status (HTTP ${res.status})`);
  }
  const json: unknown = await res.json();
  return ResortStatusResponseSchema.parse(json);
}
