import axios from "axios";
import { clientCache } from "./clientCache";

// OECD SDMX API. It allows roughly 60 data requests an hour per client, so
// every series is fetched for all countries in a single multi-country query
// (REF_AREA joined with '+') rather than one request per country.

// Our country names -> OECD ISO-3 codes (OECD members in our roster).
const COUNTRY_CODE_MAP: { [key: string]: string } = {
  USA: 'USA',
  Canada: 'CAN',
  UK: 'GBR',
  France: 'FRA',
  Germany: 'DEU',
  Italy: 'ITA',
  Japan: 'JPN',
  Australia: 'AUS',
  Mexico: 'MEX',
  SouthKorea: 'KOR',
  Spain: 'ESP',
  Sweden: 'SWE',
  Switzerland: 'CHE',
  Turkey: 'TUR',
  Chile: 'CHL',
  Norway: 'NOR',
  Netherlands: 'NLD',
  Portugal: 'PRT',
  Belgium: 'BEL',
  Poland: 'POL',
  Greece: 'GRC',
  Israel: 'ISR',
};

const OECD_TO_COUNTRY: { [code: string]: string } = Object.fromEntries(
  Object.entries(COUNTRY_CODE_MAP).map(([name, code]) => [code, name]),
);

const ALL_AREAS = Object.values(COUNTRY_CODE_MAP).join('+');

// Financial market indicators (replaced the retired KEI IRSTCI/IRLTLT keys).
// Key: REF_AREA.FREQ.MEASURE.UNIT_MEASURE.ACTIVITY.ADJUSTMENT.TRANSFORMATION.TIME_HORIZ.METHODOLOGY
const FINMARK_DATAFLOW = 'OECD.SDD.STES,DSD_STES@DF_FINMARK';
const SHORT_TERM_MEASURE = 'IR3TIB'; // 3-month interbank rate
const LONG_TERM_MEASURE = 'IRLT'; // 10-year government bond yield

// Analytical house price indicators. Key: REF_AREA.FREQ.MEASURE.UNIT_MEASURE
const HOUSE_PRICE_DATAFLOW = 'OECD.ECO.MPD,DSD_AN_HOUSE_PRICES@DF_HOUSE_PRICES';

export interface OECDDataPoint {
  country: string;
  year: number;
  value: number;
}

type CountrySeries = { [country: string]: OECDDataPoint[] };

/**
 * Parse an SDMX-JSON response requested with dimensionAtObservation=AllDimensions
 * into annual averages keyed by measure and country.
 */
function parseByMeasure(payload: any): { [measure: string]: CountrySeries } {
  const data = payload?.data;
  const observations = data?.dataSets?.[0]?.observations;
  const structure = data?.structure ?? data?.structures?.[0];
  const dims: any[] = structure?.dimensions?.observation ?? [];
  if (!observations || dims.length === 0) return {};

  const areaIdx = dims.findIndex(d => d.id === 'REF_AREA');
  const measureIdx = dims.findIndex(d => d.id === 'MEASURE');
  const timeIdx = dims.findIndex(d => d.id === 'TIME_PERIOD');
  if (areaIdx < 0 || timeIdx < 0) return {};

  const sums: { [measure: string]: { [country: string]: { [year: number]: number[] } } } = {};
  for (const [key, obs] of Object.entries<any>(observations)) {
    const value = Number(obs?.[0]);
    if (obs?.[0] === null || !Number.isFinite(value)) continue;
    const parts = key.split(':').map(Number);
    const area = dims[areaIdx].values[parts[areaIdx]]?.id;
    const country = OECD_TO_COUNTRY[area];
    const measure = measureIdx >= 0 ? dims[measureIdx].values[parts[measureIdx]]?.id : 'value';
    const year = parseInt(String(dims[timeIdx].values[parts[timeIdx]]?.id ?? '').split('-')[0]);
    if (!country || !measure || isNaN(year)) continue;
    ((sums[measure] ??= {})[country] ??= {})[year] ??= [];
    sums[measure][country][year].push(value);
  }

  const out: { [measure: string]: CountrySeries } = {};
  for (const [measure, byCountry] of Object.entries(sums)) {
    out[measure] = {};
    for (const [country, byYear] of Object.entries(byCountry)) {
      out[measure][country] = Object.entries(byYear)
        .map(([year, values]) => ({
          country,
          year: parseInt(year),
          value: values.reduce((s, v) => s + v, 0) / values.length,
        }))
        .sort((a, b) => a.year - b.year);
    }
  }
  return out;
}

async function fetchBatch(cacheKey: string, dataset: string, startPeriod: string): Promise<{ [measure: string]: CountrySeries }> {
  const cached = clientCache.get<{ [measure: string]: CountrySeries }>(cacheKey);
  if (cached) return cached;
  try {
    const url = `/api/oecd?dataset=${encodeURIComponent(dataset)}&startPeriod=${startPeriod}`;
    const response = await axios.get(url, { timeout: 60000 });
    const parsed = parseByMeasure(response.data);
    clientCache.set(cacheKey, parsed, 1000 * 60 * 60 * 24);
    return parsed;
  } catch (error: any) {
    console.warn(`OECD: ${dataset.split('/')[0]} unavailable -`, error.response?.status ?? error.message);
    return {};
  }
}

let ratesBatch: Promise<{ [measure: string]: CountrySeries }> | null = null;

function fetchRatesBatch() {
  ratesBatch ??= fetchBatch(
    'oecd_rates_batch',
    `${FINMARK_DATAFLOW}/${ALL_AREAS}.M.${SHORT_TERM_MEASURE}+${LONG_TERM_MEASURE}.PA.....`,
    '1990-01',
  ).finally(() => {
    ratesBatch = null;
  });
  return ratesBatch;
}

/** Short-term (3-month interbank) interest rates, annual averages. */
export async function fetchOECDPolicyRates(): Promise<CountrySeries> {
  return (await fetchRatesBatch())[SHORT_TERM_MEASURE] ?? {};
}

/** Long-term (10-year government bond) interest rates, annual averages. */
export async function fetchOECDLongTermRates(): Promise<CountrySeries> {
  return (await fetchRatesBatch())[LONG_TERM_MEASURE] ?? {};
}

/** Real house price index (RHP) and price-to-income ratio (HPI_YDH). */
export async function fetchOECDHousePrices(): Promise<{
  realPriceIndex: CountrySeries;
  priceToIncome: CountrySeries;
}> {
  const parsed = await fetchBatch(
    'oecd_house_prices_batch',
    `${HOUSE_PRICE_DATAFLOW}/${ALL_AREAS}.A.RHP+HPI_YDH.IX`,
    '1990',
  );
  return { realPriceIndex: parsed.RHP ?? {}, priceToIncome: parsed.HPI_YDH ?? {} };
}

export function clearOECDCache(): void {
  clientCache.delete('oecd_rates_batch');
  clientCache.delete('oecd_house_prices_batch');
}

// ============================================
// OECD Technology & Innovation Data
// ============================================

export interface OECDTechData {
  rdSpending: CountrySeries;
  researchers: CountrySeries;
  patents: CountrySeries;
  hightechExports: CountrySeries;
}

/**
 * The OECD MSTI dataflow changed shape and is heavily rate-limited, so the
 * technology page relies on its fallback datasets instead.
 */
export async function fetchOECDTechnologyData(): Promise<OECDTechData> {
  return { rdSpending: {}, researchers: {}, patents: {}, hightechExports: {} };
}
