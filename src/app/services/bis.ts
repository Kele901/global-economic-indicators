import axios from "axios";
import { clientCache } from "./clientCache";
import { debugLog, debugWarn } from '../lib/log';

// BIS Dataset for Central Bank Policy Rates
const BIS_DATASETS = {
  POLICY_RATES: 'WS_CBPOL',
  EXCHANGE_RATES: 'WS_EER',
  CREDIT_TO_GDP: 'WS_LONG_CRE',
};

// Map your country codes to BIS codes
const COUNTRY_CODE_MAP: { [key: string]: string } = {
  USA: 'US',
  Canada: 'CA',
  UK: 'GB',
  France: 'FR',
  Germany: 'DE',
  Italy: 'IT',
  Japan: 'JP',
  Australia: 'AU',
  Mexico: 'MX',
  SouthKorea: 'KR',
  Spain: 'ES',
  Sweden: 'SE',
  Switzerland: 'CH',
  Turkey: 'TR',
  China: 'CN',
  Russia: 'RU',
  Brazil: 'BR',
  Chile: 'CL',
  Argentina: 'AR',
  India: 'IN',
  Norway: 'NO',
  Netherlands: 'NL',
  Portugal: 'PT',
  Belgium: 'BE',
  Indonesia: 'ID',
  SouthAfrica: 'ZA',
  Poland: 'PL',
  SaudiArabia: 'SA',
  Greece: 'GR',
  Colombia: 'CO',
  Israel: 'IL',
  Philippines: 'PH',
  Thailand: 'TH',
  // Note: BIS has excellent coverage for major economies
};

// BIS stops the national series when a country joins the euro; from then on
// the policy rate is the ECB's, filed under the euro-area code XM.
const EURO_AREA_CODE = 'XM';
const EURO_ADOPTION_YEAR: { [country: string]: number } = {
  France: 1999,
  Germany: 1999,
  Italy: 1999,
  Spain: 1999,
  Netherlands: 1999,
  Portugal: 1999,
  Belgium: 1999,
  Greece: 2001,
};

export interface BISDataPoint {
  country: string;
  year: number;
  value: number;
}

function annualAverages(payload: any, country: string): BISDataPoint[] {
  const series = payload?.data?.dataSets?.[0]?.series;
  const timeDimension = payload?.data?.structure?.dimensions?.observation?.find(
    (d: any) => d.id === 'TIME_PERIOD' || d.id === 'time',
  );
  if (!series || !timeDimension?.values) return [];

  const yearly: { [year: number]: number[] } = {};
  Object.values(series).forEach((seriesData: any) => {
    Object.entries(seriesData?.observations ?? {}).forEach(([timeIndex, observation]: [string, any]) => {
      const value = Number(observation?.[0]);
      const period = timeDimension.values[parseInt(timeIndex)]?.id;
      const year = period ? parseInt(period.split('-')[0]) : NaN;
      if (Number.isFinite(value) && !isNaN(year)) (yearly[year] ??= []).push(value);
    });
  });
  return Object.entries(yearly)
    .map(([year, values]) => ({
      country,
      year: parseInt(year),
      value: values.reduce((sum, v) => sum + v, 0) / values.length,
    }))
    .sort((a, b) => a.year - b.year);
}

/** Replace each euro member's series from its adoption year with the ECB rate. */
function spliceEuroArea(
  results: { [country: string]: BISDataPoint[] },
  euroArea: BISDataPoint[],
): void {
  if (euroArea.length === 0) return;
  for (const [country, adoption] of Object.entries(EURO_ADOPTION_YEAR)) {
    const national = (results[country] ?? []).filter(p => p.year < adoption);
    const ecb = euroArea.filter(p => p.year >= adoption).map(p => ({ ...p, country }));
    results[country] = [...national, ...ecb];
  }
}

/**
 * Fetch central bank policy rates from BIS
 * BIS has monthly data that we'll aggregate to annual
 */
export async function fetchBISPolicyRates(): Promise<{ [country: string]: BISDataPoint[] }> {
  try {
    const cacheKey = 'bis_policy_rates';
    const cached = clientCache.get<{ [country: string]: BISDataPoint[] }>(cacheKey);
    
    if (cached) {
      debugLog('Using cached BIS policy rates data');
      return cached;
    }

    const results: { [country: string]: BISDataPoint[] } = {};
    const fetchSeries = async (bisCode: string, country: string): Promise<BISDataPoint[]> => {
      try {
        const url = `/api/bis?dataset=${BIS_DATASETS.POLICY_RATES}&country=${bisCode}&startPeriod=1990`;
        const response = await axios.get(url, { timeout: 15000 });
        return annualAverages(response.data, country);
      } catch (error: any) {
        if (error.response?.status !== 404) {
          console.warn(`BIS: could not fetch ${country} policy rates -`, error.message);
        }
        return [];
      }
    };

    const [, euroArea] = await Promise.all([
      Promise.all(
        Object.entries(COUNTRY_CODE_MAP).map(async ([country, bisCode]) => {
          const data = await fetchSeries(bisCode, country);
          if (data.length > 0) results[country] = data;
        }),
      ),
      fetchSeries(EURO_AREA_CODE, 'EuroArea'),
    ]);
    spliceEuroArea(results, euroArea);

    clientCache.set(cacheKey, results, 1000 * 60 * 60 * 24);
    return results;
  } catch (error: any) {
    console.error('BIS: Error fetching policy rates');
    console.error('   Error:', error.message);
    if (error.code === 'ERR_NETWORK' || error.message.includes('CORS')) {
      debugLog('ℹ️ CORS error detected - ensure BIS API route is working');
    }
    return {};
  }
}

/**
 * Fetch Japan policy rates specifically from BIS
 */
export async function fetchJapanPolicyRatesBIS(): Promise<BISDataPoint[]> {
  try {
    const cacheKey = 'bis_japan_policy_rates';
    const cached = clientCache.get<BISDataPoint[]>(cacheKey);
    
    if (cached) {
      debugLog('Using cached BIS Japan policy rates');
      return cached;
    }

    debugLog('Fetching Japan policy rates from BIS...');
    
    const url = `/api/bis?dataset=${BIS_DATASETS.POLICY_RATES}&country=JP&startPeriod=1990`;
    
    const response = await axios.get(url, {
      timeout: 15000
    });
    
    const data: BISDataPoint[] = [];
    
    // Parse response (similar logic as above)
    if (response.data?.data?.dataSets?.[0]?.series) {
      const series = response.data.data.dataSets[0].series;
      const structure = response.data.data.structure;
      
      const timeDimension = structure.dimensions?.observation?.find((d: any) => 
        d.id === 'TIME_PERIOD' || d.id === 'time'
      );
      
      if (timeDimension?.values) {
        const yearlyData: { [year: number]: number[] } = {};
        
        Object.values(series).forEach((seriesData: any) => {
          if (seriesData.observations) {
            Object.entries(seriesData.observations).forEach(([timeIndex, observation]: [string, any]) => {
              const value = observation[0];
              if (value !== null && !isNaN(value)) {
                const timePeriod = timeDimension.values[parseInt(timeIndex)]?.id;
                if (timePeriod) {
                  const year = parseInt(timePeriod.split('-')[0]);
                  if (!isNaN(year)) {
                    if (!yearlyData[year]) {
                      yearlyData[year] = [];
                    }
                    // Convert to number to prevent string concatenation in reduce
                    yearlyData[year].push(Number(value));
                  }
                }
              }
            });
          }
        });
        
        Object.entries(yearlyData).forEach(([year, values]) => {
          data.push({
            country: 'Japan',
            year: parseInt(year),
            value: values.reduce((sum, val) => sum + val, 0) / values.length
          });
        });
      }
    }
    
    const sortedData = data.sort((a, b) => a.year - b.year);
    
    if (sortedData.length > 0) {
      debugLog(`BIS: Japan policy rates - ${sortedData.length} years (${sortedData[0].year}-${sortedData[sortedData.length-1].year})`);
      clientCache.set(cacheKey, sortedData, 1000 * 60 * 60 * 24);
    } else {
      debugWarn('BIS: No Japan policy rate data found');
    }
    
    return sortedData;
  } catch (error: any) {
    console.error('BIS: Error fetching Japan policy rates:', error.message);
    return [];
  }
}

// Clear BIS cache
export function clearBISCache(): void {
  clientCache.delete('bis_policy_rates');
  clientCache.delete('bis_japan_policy_rates');
  clientCache.delete('bis_reer_data');
  debugLog('Cleared BIS cached data');
}

// REER Data Types
export interface REERData {
  currency: string;
  current: number;
  historicalAverage: number;
  deviation: number;
  isOvervalued: boolean;
  trend: 'appreciating' | 'depreciating' | 'stable';
  lastUpdated: string;
}

const CURRENCY_TO_BIS: Record<string, string> = {
  USD: 'US',
  EUR: 'XM',
  JPY: 'JP',
  GBP: 'GB',
  CHF: 'CH',
  CAD: 'CA',
  AUD: 'AU',
  NZD: 'NZ',
  CNY: 'CN',
  SEK: 'SE',
  NOK: 'NO',
  INR: 'IN',
  BRL: 'BR',
  MXN: 'MX',
  ZAR: 'ZA',
  KRW: 'KR',
};

/**
 * Fetch Real Effective Exchange Rate data from BIS
 */
export async function fetchREERData(): Promise<REERData[]> {
  const cacheKey = 'bis_reer_data';
  const cached = clientCache.get<REERData[]>(cacheKey);
  
  if (cached) {
    debugLog('Using cached BIS REER data');
    return cached;
  }
  
  debugLog('Fetching REER data from BIS...');
  
  const results: REERData[] = [];
  
  for (const [currency, bisCode] of Object.entries(CURRENCY_TO_BIS)) {
    try {
      const url = `/api/bis?dataset=${BIS_DATASETS.EXCHANGE_RATES}&country=${bisCode}&startPeriod=2010`;
      
      const response = await axios.get(url, { timeout: 15000 });
      
      if (response.data?.data?.dataSets?.[0]?.series) {
        const series = response.data.data.dataSets[0].series;
        const structure = response.data.data.structure;
        const timeDimension = structure.dimensions?.observation?.find((d: any) => 
          d.id === 'TIME_PERIOD' || d.id === 'time'
        );
        
        if (timeDimension?.values) {
          const values: { period: string; value: number }[] = [];
          
          Object.entries(series).forEach(([key, seriesData]: [string, any]) => {
            if (seriesData.observations) {
              Object.entries(seriesData.observations).forEach(([timeIndex, obs]: [string, any]) => {
                const value = obs[0];
                if (value !== null && !isNaN(value)) {
                  const period = timeDimension.values[parseInt(timeIndex)]?.id;
                  if (period) {
                    values.push({ period, value: Number(value) });
                  }
                }
              });
            }
          });
          
          if (values.length > 0) {
            values.sort((a, b) => b.period.localeCompare(a.period));
            
            const current = values[0].value;
            const historicalAverage = values.reduce((sum, v) => sum + v.value, 0) / values.length;
            const deviation = ((current - historicalAverage) / historicalAverage) * 100;
            
            const recent = values.slice(0, 3);
            let trend: 'appreciating' | 'depreciating' | 'stable' = 'stable';
            if (recent.length >= 2) {
              const change = recent[0].value - recent[recent.length - 1].value;
              if (change > 1) trend = 'appreciating';
              else if (change < -1) trend = 'depreciating';
            }
            
            results.push({
              currency,
              current: Math.round(current * 10) / 10,
              historicalAverage: Math.round(historicalAverage * 10) / 10,
              deviation: Math.round(deviation * 10) / 10,
              isOvervalued: deviation > 0,
              trend,
              lastUpdated: values[0].period
            });
          }
        }
      }
    } catch (error) {
      console.warn(`Failed to fetch REER for ${currency}:`, error);
    }
    
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  clientCache.set(cacheKey, results, 1000 * 60 * 60 * 24);
  
  debugLog(`Fetched REER data for ${results.length} currencies`);
  
  return results;
}

export function clearREERCache(): void {
  clientCache.delete('bis_reer_data');
  debugLog('Cleared REER cache');
}

