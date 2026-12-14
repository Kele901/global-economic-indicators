import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SETUP,
  METRIC_SOURCE,
  REPORT_TEMPLATES,
  WDI_FALLBACK,
  cleanSetup,
  parseSavedReports,
  rankLatest,
  seriesStats,
  setupFromQuery,
  setupToQuery,
  sourcesForMetrics,
  statsFor,
  summariseMetric,
} from '../reportSummary';
import { DATA_SOURCES } from '../../data/dataProvenance';
import { ALL_METRICS } from '../metricCategories';
import { COUNTRY_KEYS } from '../countryMappings';
import type { CountryData } from '../../services/worldbank';

const pct = (v: number) => `${v.toFixed(1)}%`;

describe('seriesStats', () => {
  it('finds the latest, average, high and low', () => {
    expect(seriesStats([[2020, 1], [2021, 5], [2022, 9.1], [2023, 3.9]])).toEqual({
      latest: { year: 2023, value: 3.9 },
      average: 4.75,
      high: { year: 2022, value: 9.1 },
      low: { year: 2020, value: 1 },
      count: 4,
    });
    expect(seriesStats([])).toBeNull();
  });

  it('filters by start year and skips missing values', () => {
    const data = [{ year: '2019', UK: 2 }, { year: '2020', UK: null }, { year: '2021', UK: 4 }] as unknown as CountryData[];
    expect(statsFor(data, 'UK', 2020)).toMatchObject({ count: 1, latest: { year: 2021, value: 4 } });
  });
});

describe('summariseMetric', () => {
  const uk = seriesStats([[2021, 2.6], [2022, 9.1], [2023, 7.3], [2025, 3.9]]);
  const us = seriesStats([[2021, 4.7], [2022, 8], [2025, 2.9]]);

  it('describes the peak and the latest reading', () => {
    const lines = summariseMetric('inflation', [{ name: 'United Kingdom', stats: uk }, { name: 'United States', stats: us }], pct);
    expect(lines[0]).toBe('Inflation in the United Kingdom peaked at 9.1% in 2022 and was 3.9% in 2025.');
    expect(lines[2]).toBe('Of the selected countries, the United Kingdom had the highest latest reading (3.9%) and the United States the lowest (2.9%).');
  });

  it('says when the latest reading is the high or low, and lists countries without data', () => {
    const rising = seriesStats([[2020, 1], [2021, 2]]);
    const falling = seriesStats([[2020, 3], [2021, 2]]);
    const lines = summariseMetric('debt', [{ name: 'A', stats: rising }, { name: 'B', stats: falling }, { name: 'C', stats: null }], pct);
    expect(lines[0]).toContain('the highest in the period');
    expect(lines[1]).toContain('the lowest in the period (it peaked at 3.0% in 2020)');
    expect(lines.at(-1)).toBe('No data in this period for C.');
  });
});

describe('rankLatest', () => {
  it('ranks by latest value, highest first, skipping missing', () => {
    expect(rankLatest({ A: seriesStats([[2020, 1]]), B: seriesStats([[2020, 5]]), C: null })).toEqual({ B: 1, A: 2 });
  });
});

describe('report setup', () => {
  it('round-trips through the URL', () => {
    const s = { countries: ['USA', 'Japan'], metrics: ['gdpGrowth'], period: 20, rows: 0 as const };
    const q = setupToQuery(s);
    expect(q).toBe('countries=USA,Japan&metrics=gdpGrowth&period=20&rows=0');
    expect(setupFromQuery(`?${q}`)).toEqual(s);
    expect(setupFromQuery('?foo=1')).toBeNull();
  });

  it('drops unknown keys and bad numbers', () => {
    expect(cleanSetup({ countries: ['USA', 'Atlantis', 'USA'], metrics: ['nope'], period: 7, rows: 3 }))
      .toEqual({ countries: ['USA'], metrics: [], period: DEFAULT_SETUP.period, rows: DEFAULT_SETUP.rows });
  });

  it('reads saved reports defensively', () => {
    expect(parseSavedReports('not json')).toEqual([]);
    expect(parseSavedReports(JSON.stringify([{ id: 'a', name: 'Mine', countries: ['UK'], metrics: ['gdpGrowth'], period: 5, rows: 10, savedAt: 1 }, { bad: true }])))
      .toEqual([{ id: 'a', name: 'Mine', countries: ['UK'], metrics: ['gdpGrowth'], period: 5, rows: 10, savedAt: 1 }]);
  });

  it('templates only use real countries and metrics', () => {
    const metrics = new Set(ALL_METRICS.map(m => m.key));
    for (const t of REPORT_TEMPLATES) {
      const s = t.build(DEFAULT_SETUP);
      expect(s.countries.every(c => (COUNTRY_KEYS as readonly string[]).includes(c))).toBe(true);
      expect(s.metrics.every(m => metrics.has(m))).toBe(true);
      expect(cleanSetup(s)).toEqual(s);
    }
  });
});

describe('sources', () => {
  it('maps every metric to a registered source', () => {
    const ids = new Set(DATA_SOURCES.map(s => s.id));
    for (const id of Object.values(METRIC_SOURCE)) expect(ids.has(id)).toBe(true);
  });

  it('deduplicates and falls back to the World Development Indicators', () => {
    const out = sourcesForMetrics(['unemploymentRates', 'taxRevenue', 'tariffRate']);
    expect(out).toHaveLength(2);
    expect(out[1]).toEqual(WDI_FALLBACK);
  });
});
