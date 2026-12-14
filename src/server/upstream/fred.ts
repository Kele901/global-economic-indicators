import { BROWSER_UA, getJsonWithRetry, UpstreamError } from './http';

const FRED_API_BASE_URL = 'https://api.stlouisfed.org/fred/series/observations';

let warnedMissingKey = false;

/** FRED_API_KEY, or the older NEXT_PUBLIC_FRED_API_KEY name; null (with one warning) when neither is set. */
export function getFredApiKey(): string | null {
  const key = process.env.FRED_API_KEY || process.env.NEXT_PUBLIC_FRED_API_KEY || null;
  if (!key && !warnedMissingKey) {
    warnedMissingKey = true;
    console.warn('FRED_API_KEY is not set; FRED requests are skipped.');
  }
  return key;
}

export interface FredParams {
  seriesId: string;
  observationStart?: string;
  observationEnd?: string;
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Fetch FRED observations. FRED sits behind Akamai, which can return 403 or
 * 429 under bursts, so those are retried; a 400 (unknown or discontinued
 * series) is returned immediately.
 */
export async function fetchFredObservations({
  seriesId,
  observationStart = '1960-01-01',
  observationEnd = '2026-12-31',
}: FredParams): Promise<unknown> {
  if (!/^[A-Za-z0-9_.]+$/.test(seriesId) || !DATE_RE.test(observationStart) || !DATE_RE.test(observationEnd)) {
    throw new UpstreamError('Invalid parameter format', 400);
  }
  const apiKey = getFredApiKey();
  if (!apiKey) throw new UpstreamError('FRED API key is not configured', 503);
  const url = `${FRED_API_BASE_URL}?series_id=${seriesId}&api_key=${apiKey}&file_type=json&observation_start=${observationStart}&observation_end=${observationEnd}`;
  return getJsonWithRetry(url, {
    label: 'FRED',
    timeout: 15000,
    baseDelayMs: 600,
    headers: {
      'User-Agent': BROWSER_UA,
      Accept: 'application/json',
      'Accept-Language': 'en-GB,en;q=0.9',
    },
  });
}
