import { fetchBisDataset } from '../../app/api/_lib/bisClient';
import { fetchFredObservations } from './fred';
import { UpstreamError } from './http';
import { fetchOecdDataset } from './oecd';
import { fetchWorldBankIndicator } from './worldbank';

export interface DispatchResult {
  status: number;
  data: unknown;
}

type Handler = (params: URLSearchParams) => Promise<unknown>;

// Mirrors the query contract of the matching /api/* routes so the client
// services can run unchanged outside Next.js (see scripts/build-snapshot.ts).
const HANDLERS: Record<string, Handler> = {
  '/api/worldbank': p => {
    const countries = p.get('countries');
    const indicator = p.get('indicator');
    if (!countries || !indicator) throw new UpstreamError('Missing required parameters: countries, indicator', 400);
    return fetchWorldBankIndicator({
      countries,
      indicator,
      date: p.get('date') || undefined,
      perPage: p.get('per_page') || undefined,
      source: p.get('source'),
    });
  },
  '/api/fred': p => {
    const seriesId = p.get('series_id');
    if (!seriesId) throw new UpstreamError('Missing series_id parameter', 400);
    return fetchFredObservations({
      seriesId,
      observationStart: p.get('observation_start') || undefined,
      observationEnd: p.get('observation_end') || undefined,
    });
  },
  '/api/bis': p =>
    fetchBisDataset(p.get('dataset') || 'WS_CBPOL', p.get('country') || 'US', p.get('startPeriod') || '1990'),
  '/api/oecd': p => {
    const dataset = p.get('dataset');
    if (!dataset) throw new UpstreamError('Missing required parameter: dataset', 400);
    return fetchOecdDataset(dataset, p.get('startPeriod') || '1990');
  },
};

export function canDispatch(pathname: string): boolean {
  return pathname in HANDLERS;
}

export async function dispatchApiRequest(pathAndQuery: string): Promise<DispatchResult> {
  const url = new URL(pathAndQuery, 'http://local');
  const handler = HANDLERS[url.pathname];
  if (!handler) return { status: 404, data: { error: `No handler for ${url.pathname}` } };
  try {
    return { status: 200, data: await handler(url.searchParams) };
  } catch (err) {
    const status = err instanceof UpstreamError ? err.status : (err as { response?: { status?: number } })?.response?.status ?? 500;
    return { status, data: { error: (err as Error).message } };
  }
}
