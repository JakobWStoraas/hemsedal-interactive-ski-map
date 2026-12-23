import { ResortStatusResponseSchema, type ResortStatusResponse } from '../../shared/types.js';

export async function fetchHemsedalStatus(forceRefresh = false): Promise<ResortStatusResponse> {
  const url = forceRefresh ? '/api/hemsedal/status?refresh=1' : '/api/hemsedal/status';
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Failed to fetch Hemsedal status (HTTP ${res.status})`);
  }
  const json: unknown = await res.json();
  return ResortStatusResponseSchema.parse(json);
}
