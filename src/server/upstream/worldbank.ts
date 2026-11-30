import https from 'https';
import dns from 'dns';
import { BROWSER_UA, getJsonWithRetry, UpstreamError } from './http';

// Node 18+ resolves AAAA before A. On networks without working IPv6 a request
// to api.worldbank.org then hangs for the full TCP timeout instead of falling
// back to IPv4.
dns.setDefaultResultOrder('ipv4first');

const IPV4_AGENT = new https.Agent({ family: 4, keepAlive: true });

// World Bank Indicators API. Docs: https://datahelpdesk.worldbank.org/knowledgebase/articles/898581
const WORLD_BANK_BASE_URL = 'https://api.worldbank.org/v2/country';

export interface WorldBankParams {
  countries: string;
  indicator: string;
  date?: string;
  perPage?: string;
  source?: string | null;
}

/**
 * Fetch one World Bank indicator. Parameters are whitelisted so callers can't
 * turn this into an open proxy for arbitrary WB (or non-WB) URLs.
 */
export async function fetchWorldBankIndicator({
  countries,
  indicator,
  date = '1960:2026',
  perPage = '20000',
  source,
}: WorldBankParams): Promise<unknown> {
  const safeCountries = /^([a-zA-Z]{2,3}|all)(;[a-zA-Z]{2,3})*$/.test(countries);
  const safeIndicator = /^[A-Za-z0-9._]+$/.test(indicator);
  const safeDate = /^\d{4}(:\d{4})?$/.test(date);
  const safePerPage = /^\d{1,5}$/.test(perPage);
  if (!safeCountries || !safeIndicator || !safeDate || !safePerPage) {
    throw new UpstreamError('Invalid parameter format', 400);
  }

  const sourceParam = source && /^\d+$/.test(source) ? `&source=${source}` : '';
  const url = `${WORLD_BANK_BASE_URL}/${countries}/indicator/${indicator}?format=json&per_page=${perPage}&date=${date}${sourceParam}`;

  return getJsonWithRetry(url, {
    label: 'WorldBank',
    timeout: 20000,
    httpsAgent: IPV4_AGENT,
    headers: {
      'User-Agent': BROWSER_UA,
      Accept: 'application/json',
      'Accept-Language': 'en-GB,en;q=0.9',
    },
  });
}
