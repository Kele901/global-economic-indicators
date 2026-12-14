import {
  COUNTRY_DISPLAY_NAMES,
  COUNTRY_ISO2,
  COUNTRY_ISO3,
  COUNTRY_KEYS,
  COUNTRY_SLUGS,
  type CountryKey,
} from './countryMappings';
import { ALL_METRICS } from './metricCategories';

const normalise = (s: string) => s.trim().toLowerCase().replace(/[\s_-]+/g, '');

const COUNTRY_LOOKUP: Map<string, CountryKey> = (() => {
  const m = new Map<string, CountryKey>();
  for (const k of COUNTRY_KEYS) {
    m.set(normalise(k), k);
    m.set(normalise(COUNTRY_DISPLAY_NAMES[k]), k);
    if (COUNTRY_ISO2[k]) m.set(normalise(COUNTRY_ISO2[k]), k);
    if (COUNTRY_ISO3[k]) m.set(normalise(COUNTRY_ISO3[k]), k);
  }
  for (const [slug, k] of Object.entries(COUNTRY_SLUGS)) m.set(normalise(slug), k);
  m.set('unitedstates', 'USA');
  m.set('us', 'USA');
  m.set('greatbritain', 'UK');
  m.set('korea', 'SouthKorea');
  m.set('turkiye', 'Turkey');
  return m;
})();

/** Matches a country written as a key, name, slug or ISO code, in any case. */
export function resolveCountryKey(raw: string): CountryKey | null {
  if (!raw) return null;
  return COUNTRY_LOOKUP.get(normalise(raw)) ?? null;
}

const METRIC_ALIASES: Record<string, string> = {
  inflation: 'inflationRates',
  cpi: 'inflationRates',
  unemployment: 'unemploymentRates',
  jobless: 'unemploymentRates',
  interest: 'interestRates',
  interestrate: 'interestRates',
  policyrate: 'interestRates',
  gdp: 'gdpGrowth',
  growth: 'gdpGrowth',
  debt: 'governmentDebt',
  publicdebt: 'governmentDebt',
  employment: 'employmentRates',
  co2: 'co2Emissions',
};

const METRIC_LOOKUP: Map<string, string> = new Map(ALL_METRICS.map(m => [normalise(m.key), m.key]));

/** Matches a metric key in any case, or a common alias such as "inflation". */
export function resolveMetricKey(raw: string): string | null {
  if (!raw) return null;
  const n = normalise(raw);
  return METRIC_LOOKUP.get(n) ?? METRIC_ALIASES[n] ?? null;
}

/** Splits a comma-separated country list into known keys (deduplicated) and the entries that didn't match. */
export function resolveCountryList(raw: string): { keys: CountryKey[]; unknown: string[] } {
  const keys: CountryKey[] = [];
  const unknown: string[] = [];
  for (const part of raw.split(',')) {
    const p = part.trim();
    if (!p) continue;
    const k = resolveCountryKey(p);
    if (k) {
      if (!keys.includes(k)) keys.push(k);
    } else {
      unknown.push(p);
    }
  }
  return { keys, unknown };
}
