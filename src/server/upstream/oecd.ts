import { getJsonWithRetry, UpstreamError } from './http';

const OECD_BASE_URL = 'https://sdmx.oecd.org/public/rest/data';

/**
 * Fetch an OECD SDMX dataset. The OECD API rate-limits aggressively (429)
 * when requests arrive in bursts, so 429s are retried with backoff and the
 * server's Retry-After header is honoured.
 */
export async function fetchOecdDataset(dataset: string, startPeriod = '1990'): Promise<unknown> {
  if (!/^[A-Za-z0-9_.,@+\/-]+$/.test(dataset) || !/^\d{4}(-\d{2})?$/.test(startPeriod)) {
    throw new UpstreamError('Invalid parameter format', 400);
  }
  const url = `${OECD_BASE_URL}/${dataset}?startPeriod=${startPeriod}&dimensionAtObservation=AllDimensions`;
  return getJsonWithRetry(url, {
    label: 'OECD',
    timeout: 30000,
    baseDelayMs: 2000,
    headers: {
      Accept: 'application/json',
      'User-Agent': 'GlobalEconomicIndicators/1.0',
    },
  });
}
