import { CountryData } from '../services/worldbank';

export function pearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n < 3) return 0;
  const xs = x.slice(0, n);
  const ys = y.slice(0, n);
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0, dx = 0, dy = 0;
  for (let i = 0; i < n; i++) {
    const xi = xs[i] - mx;
    const yi = ys[i] - my;
    num += xi * yi;
    dx += xi * xi;
    dy += yi * yi;
  }
  const denom = Math.sqrt(dx * dy);
  return denom === 0 ? 0 : num / denom;
}

export function extractTimeSeries(
  data: CountryData[],
  country: string
): { years: number[]; values: number[] } {
  const years: number[] = [];
  const values: number[] = [];
  for (const row of data) {
    const v = Number(row[country]);
    if (!isNaN(v) && v !== null && row.year) {
      years.push(Number(row.year));
      values.push(v);
    }
  }
  return { years, values };
}

export function alignTimeSeries(
  seriesA: { years: number[]; values: number[] },
  seriesB: { years: number[]; values: number[] }
): { a: number[]; b: number[] } {
  const yearSetB = new Set(seriesB.years);
  const mapB = new Map(seriesB.years.map((y, i) => [y, seriesB.values[i]]));
  const a: number[] = [];
  const b: number[] = [];
  for (let i = 0; i < seriesA.years.length; i++) {
    const yr = seriesA.years[i];
    if (yearSetB.has(yr)) {
      a.push(seriesA.values[i]);
      b.push(mapB.get(yr)!);
    }
  }
  return { a, b };
}

export interface CorrelationResult {
  metricA: string;
  metricB: string;
  correlation: number;
  sampleSize: number;
}

export function computeCorrelationMatrix(
  data: Record<string, CountryData[]>,
  country: string,
  metricKeys: string[]
): CorrelationResult[] {
  const results: CorrelationResult[] = [];
  const seriesMap: Record<string, { years: number[]; values: number[] }> = {};

  for (const key of metricKeys) {
    if (data[key]) {
      seriesMap[key] = extractTimeSeries(data[key], country);
    }
  }

  for (let i = 0; i < metricKeys.length; i++) {
    for (let j = i + 1; j < metricKeys.length; j++) {
      const a = seriesMap[metricKeys[i]];
      const b = seriesMap[metricKeys[j]];
      if (a && b) {
        const aligned = alignTimeSeries(a, b);
        if (aligned.a.length >= 5) {
          results.push({
            metricA: metricKeys[i],
            metricB: metricKeys[j],
            correlation: pearsonCorrelation(aligned.a, aligned.b),
            sampleSize: aligned.a.length,
          });
        }
      }
    }
  }
  return results;
}

export interface LaggedCorrelation {
  lag: number;
  correlation: number;
}

export function computeLaggedCorrelations(
  inputSeries: number[],
  outputSeries: number[],
  maxLag: number = 5
): LaggedCorrelation[] {
  const results: LaggedCorrelation[] = [];
  for (let lag = 0; lag <= maxLag; lag++) {
    const input = inputSeries.slice(0, inputSeries.length - lag);
    const output = outputSeries.slice(lag);
    const n = Math.min(input.length, output.length);
    if (n >= 5) {
      results.push({
        lag,
        correlation: pearsonCorrelation(input.slice(0, n), output.slice(0, n)),
      });
    }
  }
  return results;
}

export interface ScenarioImpact {
  metric: string;
  estimatedChange: number;
  confidence: number;
  bestLag: number;
  historicalCorrelation: number;
}

// ---------- Correlation Lab helpers ----------

/** Minimum overlapping years for a correlation to be shown at all, and for it to count as reliable. */
export const MIN_YEARS = 5;
export const RELIABLE_YEARS = 10;

export type YearSeries = [number, number][];

/** A country's series as [year, value] pairs, oldest first. Missing or blank values are skipped, never read as zero. */
export function yearSeries(data: CountryData[] | undefined, country: string): YearSeries {
  if (!data) return [];
  const out: YearSeries = [];
  for (const row of data) {
    const raw = row[country];
    if (raw === null || raw === undefined || raw === '') continue;
    const v = Number(raw);
    const y = Number(row.year);
    if (Number.isFinite(v) && Number.isFinite(y)) out.push([y, v]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

/** Year-on-year changes. A change is only taken between consecutive years, so gaps don't produce multi-year jumps. */
export function firstDifferences(series: YearSeries): YearSeries {
  const out: YearSeries = [];
  for (let i = 1; i < series.length; i++) {
    if (series[i][0] === series[i - 1][0] + 1) out.push([series[i][0], series[i][1] - series[i - 1][1]]);
  }
  return out;
}

export interface PairedSeries {
  /** Years of series A; the matching B value is from year + lag. */
  years: number[];
  xs: number[];
  ys: number[];
}

/** Pairs A in year t with B in year t + lag. */
export function pairSeries(a: YearSeries, b: YearSeries, lag = 0): PairedSeries {
  const mapB = new Map(b);
  const out: PairedSeries = { years: [], xs: [], ys: [] };
  for (const [year, x] of a) {
    const y = mapB.get(year + lag);
    if (y === undefined) continue;
    out.years.push(year);
    out.xs.push(x);
    out.ys.push(y);
  }
  return out;
}

export function pairForCountry(
  dataA: CountryData[] | undefined,
  dataB: CountryData[] | undefined,
  country: string,
  lag = 0,
  changes = false,
): PairedSeries {
  let a = yearSeries(dataA, country);
  let b = yearSeries(dataB, country);
  if (changes) {
    a = firstDifferences(a);
    b = firstDifferences(b);
  }
  return pairSeries(a, b, lag);
}

export interface FisherInterval {
  low: number;
  high: number;
  /** True when the 95% range excludes zero. */
  significant: boolean;
}

/** 95% range for a Pearson r using Fisher's z transform. */
export function fisherInterval(r: number, n: number): FisherInterval {
  if (n < 4 || !Number.isFinite(r)) return { low: -1, high: 1, significant: false };
  const clipped = Math.max(-0.999999, Math.min(0.999999, r));
  const z = Math.atanh(clipped);
  const se = 1 / Math.sqrt(n - 3);
  const low = Math.tanh(z - 1.96 * se);
  const high = Math.tanh(z + 1.96 * se);
  return { low, high, significant: low > 0 || high < 0 };
}

/** Correlation over a moving window, labelled by the window's last year. */
export function rollingCorrelation(xs: number[], ys: number[], years: number[], window = 10): { year: number; r: number }[] {
  const out: { year: number; r: number }[] = [];
  const n = Math.min(xs.length, ys.length, years.length);
  for (let end = window; end <= n; end++) {
    out.push({ year: years[end - 1], r: pearsonCorrelation(xs.slice(end - window, end), ys.slice(end - window, end)) });
  }
  return out;
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

export interface MatrixCell {
  a: string;
  b: string;
  /** Median r across the countries with enough data, or the single country's r. */
  r: number | null;
  /** Countries that contributed (1 for a single-country matrix). */
  countries: number;
  /** Overlapping years; for the cross-country matrix, the median across countries. */
  n: number;
}

/** Correlation between every pair of metrics: the median r across countries, or one country's r when given one country. */
export function crossCountryMatrix(
  data: Record<string, CountryData[] | undefined>,
  metrics: string[],
  countries: readonly string[],
  lag = 0,
  changes = false,
): MatrixCell[] {
  const prep = (m: string, c: string) => {
    const s = yearSeries(data[m], c);
    return changes ? firstDifferences(s) : s;
  };
  const cache = new Map<string, YearSeries>();
  const get = (m: string, c: string) => {
    const k = `${m}|${c}`;
    if (!cache.has(k)) cache.set(k, prep(m, c));
    return cache.get(k)!;
  };
  const cells: MatrixCell[] = [];
  for (let i = 0; i < metrics.length; i++) {
    for (let j = i + 1; j < metrics.length; j++) {
      const rs: number[] = [];
      const ns: number[] = [];
      for (const c of countries) {
        const p = pairSeries(get(metrics[i], c), get(metrics[j], c), lag);
        if (p.xs.length < MIN_YEARS) continue;
        rs.push(pearsonCorrelation(p.xs, p.ys));
        ns.push(p.xs.length);
      }
      cells.push({ a: metrics[i], b: metrics[j], r: median(rs), countries: rs.length, n: median(ns) ?? 0 });
    }
  }
  return cells;
}

export type StrengthBand = 'no meaningful' | 'weak' | 'moderate' | 'strong' | 'very strong';

export function strengthBand(r: number): StrengthBand {
  const a = Math.abs(r);
  if (a < 0.1) return 'no meaningful';
  if (a < 0.3) return 'weak';
  if (a < 0.5) return 'moderate';
  if (a < 0.7) return 'strong';
  return 'very strong';
}

export interface DescribeInput {
  /** Plain labels, e.g. "inflation" and "growth". */
  a: string;
  b: string;
  r: number;
  lag: number;
  changes?: boolean;
  /** One country: its name, overlapping years and 95% range. */
  country?: { name: string; n: number; interval: FisherInterval };
  /** Across countries: how many, and how many show a significant link in the same direction as r. */
  across?: { countries: number; agreeing: number };
}

const fmtR = (r: number) => `${r <= -0.005 ? '−' : ''}${Math.abs(r).toFixed(2)}`;

/** Country name as used mid-sentence: "the United Kingdom", "the Netherlands", "Japan". */
export function withArticle(name: string): string {
  return /^(United |Netherlands|Philippines)/.test(name) ? `the ${name}` : name;
}

function lagPhrase(lag: number): string {
  if (lag === 0) return ' in the same year';
  const n = Math.abs(lag);
  const span = n === 1 ? 'a year' : `${n} years`;
  return lag > 0 ? ` ${span} later` : ` ${span} earlier`;
}

/** One or two plain-English sentences describing a correlation, always ending with a reminder that it isn't proof of cause. */
export function describeCorrelation(d: DescribeInput): string {
  const band = strengthBand(d.r);
  const where = d.country ? `In ${withArticle(d.country.name)}` : `Across ${d.across?.countries ?? 0} countries`;
  const stat = d.country ? `r = ${fmtR(d.r)}, ${d.country.n} years` : `median r = ${fmtR(d.r)}`;
  const rise = d.changes ? 'rises in' : 'higher';
  const out: string[] = [];
  if (band === 'no meaningful') {
    out.push(`${where}, ${d.changes ? 'changes in ' : ''}${d.a} and ${d.changes ? 'changes in ' : ''}${d.b}${lagPhrase(d.lag)} showed no meaningful link (${stat}).`);
  } else {
    const follow = d.r > 0 ? (d.changes ? 'rises in' : 'higher') : (d.changes ? 'falls in' : 'lower');
    out.push(`${where}, ${rise} ${d.a} tended to come with ${follow} ${d.b}${lagPhrase(d.lag)} (${band}, ${stat}).`);
  }
  if (d.country) {
    if (d.country.n < RELIABLE_YEARS) out.push(`With only ${d.country.n} years of data, treat this as a rough guide.`);
    else if (!d.country.interval.significant && band !== 'no meaningful') {
      out.push(`The likely range (${fmtR(d.country.interval.low)} to ${fmtR(d.country.interval.high)}) includes zero, so it could be chance.`);
    }
  } else if (d.across && band !== 'no meaningful') {
    out.push(`${d.across.agreeing} of ${d.across.countries} countries show a clear link in this direction.`);
  }
  out.push('Correlation is not proof of cause.');
  return out.join(' ');
}

export function simulateScenario(
  data: Record<string, CountryData[]>,
  country: string,
  inputMetric: string,
  changeMagnitude: number,
  outputMetrics: string[]
): ScenarioImpact[] {
  const inputSeries = extractTimeSeries(data[inputMetric] || [], country);
  const impacts: ScenarioImpact[] = [];

  for (const outMetric of outputMetrics) {
    const outputSeriesRaw = extractTimeSeries(data[outMetric] || [], country);
    const aligned = alignTimeSeries(inputSeries, outputSeriesRaw);
    if (aligned.a.length < 5) continue;

    const lagged = computeLaggedCorrelations(aligned.a, aligned.b, 3);
    if (lagged.length === 0) continue;

    const best = lagged.reduce((a, b) => Math.abs(b.correlation) > Math.abs(a.correlation) ? b : a);

    const inputStd = Math.sqrt(aligned.a.reduce((s, v) => s + v * v, 0) / aligned.a.length - Math.pow(aligned.a.reduce((s, v) => s + v, 0) / aligned.a.length, 2));
    const outputStd = Math.sqrt(aligned.b.reduce((s, v) => s + v * v, 0) / aligned.b.length - Math.pow(aligned.b.reduce((s, v) => s + v, 0) / aligned.b.length, 2));

    const estimatedChange = inputStd > 0
      ? (changeMagnitude / inputStd) * best.correlation * outputStd
      : 0;

    impacts.push({
      metric: outMetric,
      estimatedChange,
      confidence: Math.min(Math.abs(best.correlation) * (aligned.a.length / 20), 1),
      bestLag: best.lag,
      historicalCorrelation: best.correlation,
    });
  }

  return impacts.sort((a, b) => Math.abs(b.historicalCorrelation) - Math.abs(a.historicalCorrelation));
}
