import type { CountryData } from '../services/worldbank';
import { COUNTRY_KEYS } from './countryMappings';
import { ALL_METRICS } from './metricCategories';
import { withArticle, yearSeries, type YearSeries } from './correlationEngine';
import { DATA_SOURCES, type DataSourceEntry } from '../data/dataProvenance';

export interface Point { year: number; value: number }

export interface SeriesStats {
  latest: Point;
  average: number;
  high: Point;
  low: Point;
  count: number;
}

/** Stats for one country's series. Returns null when there is no data. */
export function seriesStats(series: YearSeries): SeriesStats | null {
  if (series.length === 0) return null;
  let high = series[0];
  let low = series[0];
  let sum = 0;
  for (const p of series) {
    if (p[1] > high[1]) high = p;
    if (p[1] < low[1]) low = p;
    sum += p[1];
  }
  const last = series[series.length - 1];
  return {
    latest: { year: last[0], value: last[1] },
    average: sum / series.length,
    high: { year: high[0], value: high[1] },
    low: { year: low[0], value: low[1] },
    count: series.length,
  };
}

export function statsFor(data: CountryData[] | undefined, country: string, startYear: number): SeriesStats | null {
  return seriesStats(yearSeries(data, country).filter(([y]) => y >= startYear));
}

/** Rank by latest value, 1 = highest. Countries without data are left out. */
export function rankLatest(stats: Record<string, SeriesStats | null>): Record<string, number> {
  const order = Object.entries(stats)
    .filter((e): e is [string, SeriesStats] => e[1] !== null)
    .sort((a, b) => b[1].latest.value - a[1].latest.value);
  return Object.fromEntries(order.map(([c], i) => [c, i + 1]));
}

/**
 * Plain-English lines for one metric, built from simple rules:
 * one line per country (peak and latest), then the highest and lowest latest readings.
 */
export function summariseMetric(
  metric: string,
  entries: { name: string; stats: SeriesStats | null }[],
  fmt: (v: number) => string,
): string[] {
  const lines: string[] = [];
  const Metric = metric.charAt(0).toUpperCase() + metric.slice(1);
  const withData = entries.filter((e): e is { name: string; stats: SeriesStats } => e.stats !== null);
  for (const { name, stats: s } of withData) {
    const subject = `${Metric} in ${withArticle(name)}`;
    const latest = `${fmt(s.latest.value)} in ${s.latest.year}`;
    if (s.count < 2) lines.push(`${subject} was ${latest}.`);
    else if (s.high.year === s.latest.year) lines.push(`${subject} was ${latest}, the highest in the period.`);
    else if (s.low.year === s.latest.year) lines.push(`${subject} was ${latest}, the lowest in the period (it peaked at ${fmt(s.high.value)} in ${s.high.year}).`);
    else lines.push(`${subject} peaked at ${fmt(s.high.value)} in ${s.high.year} and was ${latest}.`);
  }
  if (withData.length >= 2) {
    const sorted = [...withData].sort((a, b) => b.stats.latest.value - a.stats.latest.value);
    const top = sorted[0];
    const bottom = sorted[sorted.length - 1];
    if (top.stats.latest.value !== bottom.stats.latest.value) {
      lines.push(
        `Of the selected countries, ${withArticle(top.name)} had the highest latest reading (${fmt(top.stats.latest.value)}) and ${withArticle(bottom.name)} the lowest (${fmt(bottom.stats.latest.value)}).`,
      );
    }
  }
  const missing = entries.filter(e => e.stats === null).map(e => e.name);
  if (missing.length) lines.push(`No data in this period for ${missing.join(', ')}.`);
  return lines;
}

// ---------- Report setup: templates, URL state, saved reports ----------

export type RowChoice = 5 | 10 | 0;

export interface ReportSetup {
  countries: string[];
  metrics: string[];
  /** Years back from the current year; 0 = all time. */
  period: number;
  rows: RowChoice;
}

export const PERIODS = [5, 10, 20, 0] as const;
export const ROW_CHOICES: RowChoice[] = [5, 10, 0];

export interface ReportTemplate {
  id: string;
  title: string;
  description: string;
  /** Builds the setup; country snapshot keeps the first selected country. */
  build: (current: ReportSetup) => ReportSetup;
}

export const REPORT_TEMPLATES: ReportTemplate[] = [
  {
    id: 'snapshot',
    title: 'Country snapshot',
    description: 'One country across the headline indicators, over 20 years.',
    build: cur => ({
      countries: [cur.countries[0] ?? 'USA'],
      metrics: ['gdpGrowth', 'inflationRates', 'interestRates', 'unemploymentRates', 'governmentDebt', 'currentAccount'],
      period: 20,
      rows: 10,
    }),
  },
  {
    id: 'peers',
    title: 'Comparison with peers',
    description: 'The G7 side by side on growth, inflation and jobs over 10 years.',
    build: () => ({
      countries: ['USA', 'UK', 'Japan', 'Germany', 'France', 'Italy', 'Canada'],
      metrics: ['gdpGrowth', 'inflationRates', 'unemploymentRates'],
      period: 10,
      rows: 5,
    }),
  },
  {
    id: 'cost-of-living',
    title: 'Cost of living',
    description: 'Inflation, prices, interest rates and jobs in five large economies.',
    build: () => ({
      countries: ['USA', 'UK', 'Germany', 'Japan', 'Canada'],
      metrics: ['inflationRates', 'cpiData', 'interestRates', 'unemploymentRates'],
      period: 10,
      rows: 10,
    }),
  },
  {
    id: 'public-finances',
    title: 'Public finances',
    description: 'Debt, deficits, tax, spending and interest costs for big borrowers over 20 years.',
    build: () => ({
      countries: ['USA', 'UK', 'Japan', 'Italy', 'France', 'Germany'],
      metrics: ['governmentDebt', 'budgetBalance', 'taxRevenue', 'governmentSpending', 'publicDebtService'],
      period: 20,
      rows: 5,
    }),
  },
];

const COUNTRY_SET = new Set<string>(COUNTRY_KEYS);
const METRIC_SET = new Set(ALL_METRICS.map(m => m.key));
const MAX_COUNTRIES = 12;
const MAX_METRICS = 12;

export const DEFAULT_SETUP: ReportSetup = { countries: ['USA', 'UK'], metrics: ['gdpGrowth', 'inflationRates'], period: 10, rows: 5 };

const uniq = <T,>(xs: T[]) => xs.filter((x, i) => xs.indexOf(x) === i);

/** Validates a setup from untrusted input (URL or storage). Unknown keys are dropped. */
export function cleanSetup(s: Partial<Record<keyof ReportSetup, unknown>>): ReportSetup {
  const list = (v: unknown, ok: Set<string>, max: number) =>
    Array.isArray(v) ? uniq(v.filter((x): x is string => typeof x === 'string' && ok.has(x))).slice(0, max) : [];
  const period = Number(s.period);
  const rows = Number(s.rows);
  return {
    countries: list(s.countries, COUNTRY_SET, MAX_COUNTRIES),
    metrics: list(s.metrics, METRIC_SET, MAX_METRICS),
    period: (PERIODS as readonly number[]).includes(period) ? period : DEFAULT_SETUP.period,
    rows: (ROW_CHOICES as number[]).includes(rows) ? (rows as RowChoice) : DEFAULT_SETUP.rows,
  };
}

export function setupToQuery(s: ReportSetup): string {
  const p = new URLSearchParams({
    countries: s.countries.join(','),
    metrics: s.metrics.join(','),
    period: String(s.period),
    rows: String(s.rows),
  });
  return p.toString().replace(/%2C/g, ',');
}

/** Reads a setup from a query string; returns null when it has no report parameters. */
export function setupFromQuery(search: string): ReportSetup | null {
  const p = new URLSearchParams(search);
  if (!p.has('countries') && !p.has('metrics')) return null;
  return cleanSetup({
    countries: (p.get('countries') ?? '').split(','),
    metrics: (p.get('metrics') ?? '').split(','),
    period: p.get('period') ?? DEFAULT_SETUP.period,
    rows: p.get('rows') ?? DEFAULT_SETUP.rows,
  });
}

export interface SavedReport extends ReportSetup {
  id: string;
  name: string;
  savedAt: number;
}

export const MAX_SAVED_REPORTS = 20;

export function parseSavedReports(raw: string | null): SavedReport[] {
  if (!raw) return [];
  try {
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter(r => r && typeof r.id === 'string' && typeof r.name === 'string')
      .map(r => ({ ...cleanSetup(r), id: r.id, name: String(r.name).slice(0, 80), savedAt: Number(r.savedAt) || 0 }))
      .slice(0, MAX_SAVED_REPORTS);
  } catch {
    return [];
  }
}

// ---------- Sources for the PDF ----------

export const METRIC_SOURCE: Record<string, string> = {
  gdpGrowth: 'wb-gdp-growth',
  gdpPerCapitaPPP: 'wb-gdp-pcap-ppp',
  inflationRates: 'wb-inflation',
  cpiData: 'wb-cpi-index',
  interestRates: 'bis-direct',
  unemploymentRates: 'wb-unemployment',
  youthUnemployment: 'wb-labor-market',
  employmentRates: 'wb-labor-market',
  laborForceParticipation: 'wb-labor-market',
  femaleLaborForce: 'wb-labor-market',
  governmentDebt: 'wb-government-debt',
  tradeBalance: 'wb-trade-balance',
  currentAccount: 'wb-trade-balance',
  giniCoefficient: 'wb-gini',
  povertyRate: 'wb-poverty',
  healthcareExpenditure: 'wb-health-spend',
  militaryExpenditure: 'wb-military-spend',
  co2Emissions: 'wb-ghg',
  renewableEnergy: 'wb-energy-mix',
  elecFromCoal: 'wb-energy-mix',
  netEnergyImports: 'wb-energy-dependence',
};

export const WDI_FALLBACK = {
  name: 'World Development Indicators',
  provider: 'World Bank',
  url: 'https://databank.worldbank.org/source/world-development-indicators',
};

/** The distinct sources behind a set of metrics, for the report's sources page. */
export function sourcesForMetrics(metrics: string[]): { name: string; provider: string; url: string }[] {
  const out: { name: string; provider: string; url: string }[] = [];
  const seen = new Set<string>();
  for (const m of metrics) {
    const entry: DataSourceEntry | undefined = DATA_SOURCES.find(s => s.id === METRIC_SOURCE[m]);
    const src = entry
      ? { name: entry.name, provider: entry.provider, url: entry.sourceUrl ?? WDI_FALLBACK.url }
      : WDI_FALLBACK;
    if (seen.has(src.name)) continue;
    seen.add(src.name);
    out.push(src);
  }
  return out;
}
