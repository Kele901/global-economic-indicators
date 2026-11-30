import axios from 'axios';
import type { CountryData } from './worldbank';
import { ISO3_TO_COUNTRY } from '../utils/countryMappings';

// UNHCR Refugee Data Finder. The World Bank archived its copy of this series
// (SM.POP.REFG.OR), so refugees by origin come straight from UNHCR. With
// coo_all=true the API returns one row per origin country and year, summed
// over every country of asylum. The latest year is UNHCR's mid-year figure.
const UNHCR_POPULATION_URL = 'https://api.unhcr.org/population/v1/population/';

interface UnhcrRow {
  year: number;
  coo_iso: string;
  refugees: number | string;
}

export async function fetchUnhcrRefugeesByOrigin(fromYear = 1960): Promise<CountryData[]> {
  const response = await axios.get<{ items: UnhcrRow[] }>(UNHCR_POPULATION_URL, {
    params: { limit: 20000, yearFrom: fromYear, coo_all: true, cf_type: 'ISO' },
    timeout: 60000,
  });

  const byYear = new Map<number, CountryData>();
  for (const row of response.data.items ?? []) {
    const country = ISO3_TO_COUNTRY[row.coo_iso];
    const value = Number(row.refugees);
    if (!country || !Number.isFinite(value)) continue;
    const entry = byYear.get(row.year) ?? { year: row.year };
    entry[country] = value;
    byYear.set(row.year, entry);
  }
  return [...byYear.values()].sort((a, b) => a.year - b.year);
}
