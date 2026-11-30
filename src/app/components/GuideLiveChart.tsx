import Link from 'next/link';
import type { ReactNode } from 'react';
import type { GlobalData } from '../services/worldbank';
import { getGlobalSnapshot, getSnapshotMeta } from '../../server/snapshot';
import { formatRefreshDate } from '../lib/snapshotMeta';
import { COUNTRY_COLORS, getDisplayName, type CountryKey } from '../utils/countryMappings';

// A static chart of snapshot data for use inside a guide. Rendered entirely on
// the server as SVG, so the figures are in the HTML and need no client script.

type Row = { year: number } & Record<string, number | null | undefined>;

export interface Reading {
  country: CountryKey;
  name: string;
  year: number;
  value: number;
  previous?: { year: number; value: number };
}

export type Readings = Partial<Record<CountryKey, Reading>>;

function seriesFor(rows: Row[], country: CountryKey, throughYear = Infinity) {
  return rows
    .filter(r => r.year <= throughYear && typeof r[country] === 'number' && Number.isFinite(r[country]))
    .map(r => ({ year: r.year, value: r[country] as number }))
    .sort((a, b) => a.year - b.year);
}

export function latestReadings(dataKey: keyof GlobalData, countries: CountryKey[], throughYear?: number): Readings {
  const rows = (getGlobalSnapshot()[dataKey] ?? []) as unknown as Row[];
  const out: Readings = {};
  for (const country of countries) {
    const points = seriesFor(rows, country, throughYear);
    const last = points[points.length - 1];
    if (!last) continue;
    const prev = points[points.length - 2];
    out[country] = {
      country,
      name: getDisplayName(country),
      year: last.year,
      value: last.value,
      previous: prev && prev.year === last.year - 1 ? prev : undefined,
    };
  }
  return out;
}

/** A country's value in a given year, if reported. */
export function valueIn(dataKey: keyof GlobalData, country: CountryKey, year: number): number | undefined {
  const rows = (getGlobalSnapshot()[dataKey] ?? []) as unknown as Row[];
  const v = rows.find(r => r.year === year)?.[country];
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

/** Highest value and its year within [from, to]. */
export function peakBetween(dataKey: keyof GlobalData, country: CountryKey, from: number, to: number) {
  const rows = (getGlobalSnapshot()[dataKey] ?? []) as unknown as Row[];
  return seriesFor(rows, country)
    .filter(p => p.year >= from && p.year <= to)
    .reduce<{ year: number; value: number } | undefined>((best, p) => (!best || p.value > best.value ? p : best), undefined);
}

export const pct = (v: number) => `${v.toFixed(1)}%`;

/** "down from 4.2% in 2025" / "up from ..." / "unchanged from ...", or '' with no prior year. */
export function changeFrom(r?: Reading): string {
  if (!r?.previous) return '';
  const diff = r.value - r.previous.value;
  const verb = Math.abs(diff) < 0.05 ? 'unchanged from' : diff < 0 ? 'down from' : 'up from';
  return `${verb} ${pct(r.previous.value)} in ${r.previous.year}`;
}

function niceStep(range: number, target = 5): number {
  const raw = range / target;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  return (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * mag;
}

const fmt = (v: number, unit: string) => `${v.toFixed(Math.abs(v) >= 10 ? 0 : 1)}${unit}`;

interface Props {
  dataKey: keyof GlobalData;
  title: string;
  countries: CountryKey[];
  fromYear: number;
  unit?: string;
  topic: { slug: string; title: string };
  source: string;
  /** Ignore years after this, e.g. a partial year that only one country reports. */
  throughYear?: number;
  /** The "What the data shows now" paragraph, given the latest reading per country. */
  summary: (latest: Readings) => ReactNode;
}

export default function GuideLiveChart({ dataKey, title, countries, fromYear, unit = '%', topic, source, throughYear, summary }: Props) {
  const rows = (getGlobalSnapshot()[dataKey] ?? []) as unknown as Row[];
  const series = countries
    .map(country => ({ country, points: seriesFor(rows, country, throughYear).filter(p => p.year >= fromYear) }))
    .filter(s => s.points.length > 1);
  const latest = latestReadings(dataKey, countries, throughYear);
  const meta = getSnapshotMeta();

  const W = 640, H = 280, L = 44, R = 92, T = 12, B = 28;
  const values = series.flatMap(s => s.points.map(p => p.value));
  const years = series.flatMap(s => s.points.map(p => p.year));
  if (values.length === 0) return null;

  const minYear = Math.min(...years), maxYear = Math.max(...years);
  const step = niceStep(Math.max(...values) - Math.min(0, ...values) || 1);
  const yMin = Math.floor(Math.min(0, ...values) / step) * step;
  const yMax = Math.ceil(Math.max(...values) / step) * step;
  const x = (year: number) => L + ((year - minYear) / Math.max(1, maxYear - minYear)) * (W - L - R);
  const y = (v: number) => T + (1 - (v - yMin) / (yMax - yMin || 1)) * (H - T - B);
  const yTicks: number[] = [];
  for (let v = yMin; v <= yMax + step / 2; v += step) yTicks.push(Number(v.toFixed(6)));
  const yearStep = maxYear - minYear > 20 ? 5 : 2;
  const xTicks: number[] = [];
  for (let yr = Math.ceil(minYear / yearStep) * yearStep; yr <= maxYear; yr += yearStep) xTicks.push(yr);

  // Spread end labels so they do not overlap.
  const labels = series
    .map(s => ({ country: s.country, last: s.points[s.points.length - 1] }))
    .map(l => ({ ...l, ly: y(l.last.value) }))
    .sort((a, b) => a.ly - b.ly);
  for (let i = 1; i < labels.length; i++) labels[i].ly = Math.max(labels[i].ly, labels[i - 1].ly + 12);

  const tableRows = countries.map(c => latest[c]).filter((r): r is Reading => !!r);

  return (
    <figure className="my-8 rounded-xl border border-gray-200 dark:border-gray-700 p-4 sm:p-5 bg-white dark:bg-gray-800/40">
      <h2 className="text-2xl font-semibold mb-1">What the data shows now</h2>
      <figcaption className="text-sm text-gray-600 dark:text-gray-400 mb-4">{title}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className="w-full h-auto">
        {yTicks.map(v => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} className="stroke-gray-200 dark:stroke-gray-700" strokeWidth={v === 0 ? 1.2 : 0.6} />
            <text x={L - 6} y={y(v) + 3} textAnchor="end" fontSize="10" className="fill-gray-500 dark:fill-gray-400">{fmt(v, unit)}</text>
          </g>
        ))}
        {xTicks.map(yr => (
          <text key={yr} x={x(yr)} y={H - 8} textAnchor="middle" fontSize="10" className="fill-gray-500 dark:fill-gray-400">{yr}</text>
        ))}
        {series.map(s => (
          <polyline
            key={s.country}
            fill="none"
            stroke={COUNTRY_COLORS[s.country] ?? '#3b82f6'}
            strokeWidth={1.8}
            strokeLinejoin="round"
            points={s.points.map(p => `${x(p.year).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')}
          />
        ))}
        {labels.map(l => (
          <text key={l.country} x={W - R + 6} y={l.ly + 3} fontSize="10" fill={COUNTRY_COLORS[l.country] ?? '#3b82f6'}>
            {getDisplayName(l.country)} {fmt(l.last.value, unit)}
          </text>
        ))}
      </svg>

      <div className="mt-4 text-base leading-relaxed">{summary(latest)}</div>

      <table className="mt-4 w-full text-sm">
        <caption className="sr-only">Latest values</caption>
        <thead>
          <tr className="text-left text-gray-500 dark:text-gray-400">
            <th className="py-1 font-medium">Economy</th>
            <th className="py-1 font-medium">Latest</th>
            <th className="py-1 font-medium">Year</th>
            <th className="py-1 font-medium">Year before</th>
          </tr>
        </thead>
        <tbody>
          {tableRows.map(r => (
            <tr key={r.country} className="border-t border-gray-100 dark:border-gray-700">
              <td className="py-1">{r.name}</td>
              <td className="py-1 tabular-nums">{r.value.toFixed(2)}{unit}</td>
              <td className="py-1 tabular-nums">{r.year}</td>
              <td className="py-1 tabular-nums">{r.previous ? `${r.previous.value.toFixed(2)}${unit}` : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
        {source} Annual averages; the latest year may be partial. Data refreshed {formatRefreshDate(meta.generatedAt)}.{' '}
        <Link href={`/indicators/${topic.slug}`} className="text-blue-600 dark:text-blue-400 hover:underline">
          Explore {topic.title.toLowerCase()} for every economy &rarr;
        </Link>
      </p>
    </figure>
  );
}
