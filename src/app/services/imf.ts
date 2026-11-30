import axios from "axios";
import { clientCache } from "./clientCache";

// IMF DataMapper API (World Economic Outlook series). It replaced the
// retired dataservices.imf.org SDMX service and returns every country in a
// single response.
const IMF_DATAMAPPER_URL = 'https://www.imf.org/external/datamapper/api/v1';

// General government gross debt (% of GDP), WEO series GGXWDG_NGDP.
export const IMF_GOVERNMENT_DEBT_SERIES = 'GGXWDG_NGDP';

// Our country names -> IMF (ISO-3) codes.
const COUNTRY_CODE_MAP: { [key: string]: string } = {
  USA: 'USA', Canada: 'CAN', UK: 'GBR', France: 'FRA', Germany: 'DEU', Italy: 'ITA',
  Japan: 'JPN', Australia: 'AUS', Mexico: 'MEX', SouthKorea: 'KOR', Spain: 'ESP',
  Sweden: 'SWE', Switzerland: 'CHE', Turkey: 'TUR', Nigeria: 'NGA', China: 'CHN',
  Russia: 'RUS', Brazil: 'BRA', Chile: 'CHL', Argentina: 'ARG', India: 'IND',
  Norway: 'NOR', Netherlands: 'NLD', Portugal: 'PRT', Belgium: 'BEL', Indonesia: 'IDN',
  SouthAfrica: 'ZAF', Poland: 'POL', SaudiArabia: 'SAU', Egypt: 'EGY', Israel: 'ISR',
  Singapore: 'SGP', Ukraine: 'UKR', Kenya: 'KEN', Ethiopia: 'ETH', Ghana: 'GHA',
  Morocco: 'MAR', Iran: 'IRN', UAE: 'ARE', Qatar: 'QAT', Pakistan: 'PAK',
  Bangladesh: 'BGD', Vietnam: 'VNM', Thailand: 'THA', Colombia: 'COL', Greece: 'GRC',
  Philippines: 'PHL',
};

export interface IMFDataPoint {
  country: string;
  year: number;
  value: number;
}

type CountrySeries = { [country: string]: IMFDataPoint[] };

/**
 * WEO values for years after the last completed one are IMF projections;
 * they are excluded so historical charts never mix in forecasts.
 */
async function fetchWeoSeries(series: string): Promise<CountrySeries> {
  const cacheKey = `imf_weo_${series}`;
  const cached = clientCache.get<CountrySeries>(cacheKey);
  if (cached) return cached;

  const response = await axios.get(`${IMF_DATAMAPPER_URL}/${series}`, {
    timeout: 30000,
    headers: { Accept: 'application/json' },
  });
  const byCode: Record<string, Record<string, number | null>> = response.data?.values?.[series] ?? {};
  const lastCompletedYear = new Date().getFullYear() - 1;

  const results: CountrySeries = {};
  for (const [country, code] of Object.entries(COUNTRY_CODE_MAP)) {
    const points = Object.entries(byCode[code] ?? {})
      .map(([year, value]) => ({ country, year: parseInt(year), value: Number(value) }))
      .filter(p => p.year <= lastCompletedYear && Number.isFinite(p.value))
      .sort((a, b) => a.year - b.year);
    if (points.length > 0) results[country] = points;
  }

  clientCache.set(cacheKey, results, 1000 * 60 * 60 * 24);
  return results;
}

/** General government gross debt (% of GDP) for every roster country. */
export async function fetchIMFGovernmentDebt(): Promise<CountrySeries> {
  return fetchWeoSeries(IMF_GOVERNMENT_DEBT_SERIES);
}

export async function fetchJapanGovernmentDebtIMF(): Promise<IMFDataPoint[]> {
  return (await fetchIMFGovernmentDebt()).Japan ?? [];
}

/**
 * The DataMapper API carries no policy or market interest rates; BIS, OECD
 * and FRED cover those.
 */
export async function fetchIMFInterestRates(): Promise<CountrySeries> {
  return {};
}

export function clearIMFCache(): void {
  clientCache.delete(`imf_weo_${IMF_GOVERNMENT_DEBT_SERIES}`);
}
