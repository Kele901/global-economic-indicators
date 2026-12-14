'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocalStorage } from '../hooks/useLocalStorage';
import ThemeToggle from '../components/ThemeToggle';
import PageTakeaways from '../components/PageTakeaways';
import Breadcrumbs from '../components/Breadcrumbs';
import SocialShareMenu from '../components/SocialShareMenu';
import RelatedPages from '../components/RelatedPages';
import DataQualityBadge from '../components/DataQualityBadge';
import CountryFlag from '../components/CountryFlag';
import { fetchGlobalData, type CountryData } from '../services/worldbank';
import { ALL_METRICS, getMetricByKey } from '../utils/metricCategories';
import { COUNTRY_KEYS, COUNTRY_DISPLAY_NAMES, type CountryKey } from '../utils/countryMappings';
import {
  MIN_YEARS,
  RELIABLE_YEARS,
  crossCountryMatrix,
  describeCorrelation,
  fisherInterval,
  median,
  pairForCountry,
  pearsonCorrelation,
  rollingCorrelation,
  type FisherInterval,
} from '../utils/correlationEngine';
import { LINKS, EVIDENCE_LABELS, FACTOR_BY_ID } from '../services/dominoCurated';
import { slugify } from '../lib/share';
import {
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, ReferenceLine, Legend,
} from 'recharts';

type GlobalData = Record<string, CountryData[] | undefined>;

const METRICS = ALL_METRICS.filter((m, i, arr) => arr.findIndex(x => x.key === m.key) === i);
const METRIC_KEYS = new Set(METRICS.map(m => m.key));

/** Core metrics for the matrix view, with short labels that fit the grid. */
const MATRIX_METRICS: { key: string; short: string }[] = [
  { key: 'gdpGrowth', short: 'Growth' },
  { key: 'inflationRates', short: 'Inflation' },
  { key: 'interestRates', short: 'Policy rate' },
  { key: 'unemploymentRates', short: 'Unemployment' },
  { key: 'governmentDebt', short: 'Debt' },
  { key: 'budgetBalance', short: 'Budget balance' },
  { key: 'currentAccount', short: 'Current account' },
  { key: 'exchangeRate', short: 'Exchange rate' },
  { key: 'gdpPerCapitaPPP', short: 'GDP per head' },
  { key: 'tradeOpenness', short: 'Trade openness' },
  { key: 'giniCoefficient', short: 'Inequality' },
  { key: 'reservesMonthsImports', short: 'Reserves' },
];
/** A smaller headline set: growth, prices, policy, jobs, public and external balance. */
const MATRIX_SIX = new Set(['gdpGrowth', 'inflationRates', 'interestRates', 'unemploymentRates', 'governmentDebt', 'currentAccount']);
const MATRIX_VIEWS = [
  { view: 'matrix6', metrics: MATRIX_METRICS.filter(m => MATRIX_SIX.has(m.key)) },
  { view: 'matrix', metrics: MATRIX_METRICS },
] as const;

/** Site metrics that correspond to a Domino Ledger factor. */
const METRIC_TO_FACTOR: Record<string, string> = {
  inflationRates: 'inflation',
  cpiData: 'inflation',
  unemploymentRates: 'unemployment',
  youthUnemployment: 'unemployment',
  gdpGrowth: 'growth',
  exchangeRate: 'currency',
  interestRates: 'rate-hikes',
  giniCoefficient: 'inequality',
  reservesMonthsImports: 'reserves',
};

interface CountryRow {
  country: CountryKey;
  name: string;
  meanX: number;
  meanY: number;
  r: number;
  n: number;
  interval: FisherInterval;
}

interface DotProps {
  cx?: number;
  cy?: number;
  fill?: string;
  payload?: CountryRow;
}

type SortKey = 'country' | 'r' | 'n';
type View = 'scatter' | 'matrix6' | 'matrix';

const label = (key: string) => getMetricByKey(key)?.label ?? key;
/** Label for use mid-sentence: "GDP Growth" becomes "GDP growth"; acronyms keep their capitals. */
const plain = (key: string) =>
  label(key).split(' ').map(w => (/^[A-Z0-9]{2,}/.test(w) ? w : w.toLowerCase())).join(' ');
const SCATTER_LABELS = 6;

/** Values beyond 3 interquartile ranges from the middle half; wide enough to keep ordinary spread. */
function outlierFence(values: number[]): [number, number] {
  const s = [...values].sort((a, b) => a - b);
  if (s.length < 4) return [-Infinity, Infinity];
  const q = (p: number) => s[Math.floor(p * (s.length - 1))];
  const iqr = q(0.75) - q(0.25);
  return iqr > 0 ? [q(0.25) - 3 * iqr, q(0.75) + 3 * iqr] : [-Infinity, Infinity];
}

/** The points furthest from the middle of the cloud, skipping any whose label would collide with one already chosen. */
function pickLabelled(rows: CountryRow[], max: number): Set<CountryKey> {
  if (rows.length < 2) return new Set(rows.map(r => r.country));
  const xs = rows.map(r => r.meanX);
  const ys = rows.map(r => r.meanY);
  const spanX = Math.max(...xs) - Math.min(...xs) || 1;
  const spanY = Math.max(...ys) - Math.min(...ys) || 1;
  const mx = median(xs) ?? 0;
  const my = median(ys) ?? 0;
  const at = (r: CountryRow) => [(r.meanX - mx) / spanX, (r.meanY - my) / spanY] as const;
  const chosen: CountryRow[] = [];
  for (const r of [...rows].sort((a, b) => Math.hypot(...at(b)) - Math.hypot(...at(a)))) {
    if (chosen.length >= max) break;
    const [x, y] = at(r);
    // Labels are wide and short, so neighbours need more horizontal than vertical clearance.
    if (chosen.every(c => { const [cx, cy] = at(c); return Math.abs(x - cx) > 0.18 || Math.abs(y - cy) > 0.08; })) chosen.push(r);
  }
  return new Set(chosen.map(r => r.country));
}

const fmtR = (r: number) => (Math.abs(r) < 0.005 ? '0.00' : `${r > 0 ? '+' : '−'}${Math.abs(r).toFixed(2)}`);

function cellColour(r: number | null, dark: boolean): { background: string; color: string } {
  if (r === null) return { background: dark ? '#1f2937' : '#f3f4f6', color: dark ? '#6b7280' : '#9ca3af' };
  const a = Math.min(1, Math.abs(r));
  const rgb = r >= 0 ? '37, 99, 235' : '220, 38, 38';
  return { background: `rgba(${rgb}, ${0.1 + a * 0.75})`, color: a > 0.45 ? '#fff' : dark ? '#e5e7eb' : '#111827' };
}

function readUrl() {
  const p = new URLSearchParams(window.location.search);
  const metric = (k: string) => {
    const v = p.get(k);
    return v && METRIC_KEYS.has(v) ? v : null;
  };
  const lag = Number(p.get('lag'));
  const country = p.get('country');
  const scope = p.get('scope');
  return {
    a: metric('a'),
    b: metric('b'),
    lag: Number.isInteger(lag) && Math.abs(lag) <= 5 ? lag : 0,
    changes: p.get('changes') === '1',
    view: (MATRIX_VIEWS.some(m => m.view === p.get('view')) ? p.get('view') : 'scatter') as View,
    country: country && (COUNTRY_KEYS as readonly string[]).includes(country) ? (country as CountryKey) : null,
    scope: scope && (COUNTRY_KEYS as readonly string[]).includes(scope) ? scope : 'all',
  };
}

export default function CorrelationLabPage() {
  const [isDarkMode] = useLocalStorage('isDarkMode', false);
  const [data, setData] = useState<GlobalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [metricA, setMetricA] = useState('inflationRates');
  const [metricB, setMetricB] = useState('gdpGrowth');
  const [lag, setLag] = useState(0);
  const [changes, setChanges] = useState(false);
  const [view, setView] = useState<View>('scatter');
  const [selected, setSelected] = useState<CountryKey | null>(null);
  const [hideOutliers, setHideOutliers] = useState(false);
  const [scope, setScope] = useState('all');
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: 'r', desc: true });
  const [showAll, setShowAll] = useState(false);
  const [urlRead, setUrlRead] = useState(false);

  useEffect(() => {
    const u = readUrl();
    if (u.a) setMetricA(u.a);
    if (u.b) setMetricB(u.b);
    setLag(u.lag);
    setChanges(u.changes);
    setView(u.view);
    setSelected(u.country);
    setScope(u.scope);
    setUrlRead(true);
  }, []);

  useEffect(() => {
    if (!urlRead) return;
    const p = new URLSearchParams({ a: metricA, b: metricB });
    if (lag) p.set('lag', String(lag));
    if (changes) p.set('changes', '1');
    if (view !== 'scatter') p.set('view', view);
    if (selected) p.set('country', selected);
    if (scope !== 'all') p.set('scope', scope);
    window.history.replaceState(null, '', `${window.location.pathname}?${p.toString()}${window.location.hash}`);
  }, [urlRead, metricA, metricB, lag, changes, view, selected, scope]);

  const load = () => {
    setLoading(true);
    setFailed(false);
    fetchGlobalData()
      .then(d => { setData(d as unknown as GlobalData); setLoading(false); })
      .catch(() => { setFailed(true); setLoading(false); });
  };
  useEffect(load, []);

  const rows: CountryRow[] = useMemo(() => {
    if (!data) return [];
    const out: CountryRow[] = [];
    for (const c of COUNTRY_KEYS) {
      const { xs, ys } = pairForCountry(data[metricA], data[metricB], c, lag, changes);
      if (xs.length < MIN_YEARS) continue;
      const r = pearsonCorrelation(xs, ys);
      out.push({
        country: c,
        name: COUNTRY_DISPLAY_NAMES[c] ?? c,
        meanX: xs.reduce((s, v) => s + v, 0) / xs.length,
        meanY: ys.reduce((s, v) => s + v, 0) / ys.length,
        r,
        n: xs.length,
        interval: fisherInterval(r, xs.length),
      });
    }
    return out;
  }, [data, metricA, metricB, lag, changes]);

  const medianR = median(rows.map(r => r.r));
  const averagesR = rows.length >= 3 ? pearsonCorrelation(rows.map(r => r.meanX), rows.map(r => r.meanY)) : null;
  const agreeing = medianR === null ? 0 : rows.filter(r => r.interval.significant && Math.sign(r.r) === Math.sign(medianR)).length;

  const summary = medianR === null ? null : describeCorrelation({
    a: plain(metricA), b: plain(metricB), r: medianR, lag, changes, across: { countries: rows.length, agreeing },
  });

  const sorted = useMemo(() => {
    const s = [...rows].sort((x, y) => {
      const v = sort.key === 'country' ? x.name.localeCompare(y.name) : sort.key === 'n' ? x.n - y.n : Math.abs(x.r) - Math.abs(y.r);
      return sort.desc ? -v : v;
    });
    return showAll ? s : s.slice(0, 10);
  }, [rows, sort, showAll]);

  const outliers = useMemo(() => {
    const [x0, x1] = outlierFence(rows.map(r => r.meanX));
    const [y0, y1] = outlierFence(rows.map(r => r.meanY));
    return new Set(rows.filter(r => r.meanX < x0 || r.meanX > x1 || r.meanY < y0 || r.meanY > y1).map(r => r.country));
  }, [rows]);
  const plotted = hideOutliers ? rows.filter(r => !outliers.has(r.country)) : rows;
  const labelled = useMemo(() => pickLabelled(plotted, SCATTER_LABELS), [plotted]);
  const xRange = plotted.length
    ? { min: Math.min(...plotted.map(r => r.meanX)), max: Math.max(...plotted.map(r => r.meanX)) }
    : { min: 0, max: 1 };

  const selectedRow = rows.find(r => r.country === selected) ?? null;
  const drill = useMemo(() => {
    if (!data || !selected) return null;
    const p = pairForCountry(data[metricA], data[metricB], selected, lag, changes);
    return {
      points: p.years.map((y, i) => ({ year: y, a: p.xs[i], b: p.ys[i] })),
      rolling: rollingCorrelation(p.xs, p.ys, p.years, 10),
    };
  }, [data, selected, metricA, metricB, lag, changes]);

  const matrixMetrics = useMemo(() => MATRIX_VIEWS.find(m => m.view === view)?.metrics ?? [], [view]);
  const compact = matrixMetrics.length > 6;
  const cell = compact ? 'w-12 h-9' : 'w-20 h-12';
  const matrix = useMemo(() => {
    if (!data || matrixMetrics.length === 0) return [];
    const countries = scope === 'all' ? COUNTRY_KEYS : [scope];
    return crossCountryMatrix(data, matrixMetrics.map(m => m.key), countries, 0, changes);
  }, [data, matrixMetrics, scope, changes]);
  const cellFor = (a: string, b: string) => matrix.find(c => (c.a === a && c.b === b) || (c.a === b && c.b === a));

  const factorA = METRIC_TO_FACTOR[metricA];
  const factorB = METRIC_TO_FACTOR[metricB];
  const dominoLinks = factorA && factorB
    ? LINKS.filter(l => (l.from === factorA && l.to === factorB) || (l.from === factorB && l.to === factorA))
    : [];

  const pickPair = (a: string, b: string) => {
    setMetricA(a);
    setMetricB(b);
    setLag(0);
    setSelected(null);
    setView('scatter');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleSort = (key: SortKey) => setSort(s => ({ key, desc: s.key === key ? !s.desc : key !== 'country' }));
  const ariaSort = (key: SortKey) => (sort.key === key ? (sort.desc ? 'descending' : 'ascending') : 'none');

  const metricALabel = label(metricA);
  const metricBLabel = label(metricB);
  const scatterTitle = `Cross-country scatter: ${metricALabel} vs ${metricBLabel}`;
  const tableTitle = `Country correlations: ${metricALabel} vs ${metricBLabel}`;

  const bg = isDarkMode ? 'bg-gray-950 text-gray-100' : 'bg-white text-gray-900';
  const card = isDarkMode ? 'bg-gray-900/60 border-gray-800' : 'bg-white border-gray-200';
  const input = isDarkMode ? 'bg-gray-900 border-gray-700 text-gray-100' : 'bg-white border-gray-300';
  const muted = isDarkMode ? 'text-gray-400' : 'text-gray-600';
  const link = `underline underline-offset-2 hover:no-underline ${isDarkMode ? 'text-violet-300' : 'text-violet-700'}`;
  const axis = isDarkMode ? '#9ca3af' : '#6b7280';
  const grid = isDarkMode ? '#374151' : '#e5e7eb';
  const tooltipStyle = {
    backgroundColor: isDarkMode ? '#111827' : '#fff',
    border: `1px solid ${grid}`,
    borderRadius: 8,
    fontSize: 12,
  };
  const renderDot = ({ cx = 0, cy = 0, fill, payload }: DotProps, isSelected: boolean) => {
    if (!payload) return <g />;
    const nearRight = (payload.meanX - xRange.min) / (xRange.max - xRange.min || 1) > 0.8;
    return (
      <g>
        <circle cx={cx} cy={cy} r={isSelected ? 7 : 5} fill={fill}
          stroke={isSelected ? (isDarkMode ? '#fff' : '#111827') : 'none'} strokeWidth={2} />
        {(isSelected || labelled.has(payload.country)) && (
          <text x={cx + (nearRight ? -10 : 10)} y={cy + 4} textAnchor={nearRight ? 'end' : 'start'}
            fontSize={11} fontWeight={isSelected ? 700 : 500} fill={isDarkMode ? '#e5e7eb' : '#374151'}
            stroke={isDarkMode ? '#111827' : '#fff'} strokeWidth={3} paintOrder="stroke" pointerEvents="none">
            {payload.name}
          </text>
        )}
      </g>
    );
  };
  const tab = (on: boolean) => `px-3 py-1.5 text-sm rounded-md ${on ? 'bg-blue-600 text-white' : isDarkMode ? 'text-gray-300 hover:bg-gray-800' : 'text-gray-700 hover:bg-gray-100'}`;

  return (
    <div className={`min-h-screen transition-colors ${bg}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <Breadcrumbs isDarkMode={isDarkMode} />
        <header className="mb-8">
          <div className="flex items-start justify-between gap-4 mb-3">
            <h1 className="text-3xl sm:text-4xl font-bold">Correlation lab</h1>
            <ThemeToggle isDarkMode={isDarkMode} className="mt-2" />
          </div>
          <p className={`text-sm sm:text-base ${muted}`}>
            Pick any two metrics, optionally lag one by up to five years, and see how closely they moved together in every country.
            The Pearson correlation (r) runs from −1 (always moved in opposite directions) to +1 (always moved together); near 0 means no straight-line link.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <DataQualityBadge flag="revised" isDarkMode={isDarkMode} />
            <span className={muted}>Annual World Bank, IMF and BIS data. Recent years are often revised.</span>
          </div>
        </header>

        <PageTakeaways page="correlation" isDarkMode={isDarkMode} />

        <div className={`rounded-xl border p-4 sm:p-6 mb-6 ${card}`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="cl-a" className="block text-xs mb-1">Metric A (leads)</label>
              <select id="cl-a" value={metricA} onChange={e => { setMetricA(e.target.value); setSelected(null); }}
                className={`w-full rounded-md px-2 py-1.5 text-sm border ${input}`}>
                {METRICS.map(m => <option key={m.key} value={m.key}>{m.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="cl-b" className="block text-xs mb-1">Metric B (follows)</label>
              <select id="cl-b" value={metricB} onChange={e => { setMetricB(e.target.value); setSelected(null); }}
                className={`w-full rounded-md px-2 py-1.5 text-sm border ${input}`}>
                {METRICS.map(m => <option key={m.key} value={m.key}>{m.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="cl-lag" className="block text-xs mb-1">Lag (years, A then B)</label>
              <div className="flex items-center gap-2">
                <input id="cl-lag" type="range" min={-5} max={5} step={1} value={lag}
                  onChange={e => setLag(parseInt(e.target.value, 10))}
                  aria-valuetext={lag === 0 ? 'same year' : `${metricBLabel} ${Math.abs(lag)} years ${lag > 0 ? 'later' : 'earlier'}`}
                  className="flex-1" />
                <span className="text-sm font-medium w-10 text-center tabular-nums" aria-hidden>{lag >= 0 ? `+${lag}` : lag}</span>
              </div>
            </div>
            <div className="flex flex-col justify-end gap-2">
              <label htmlFor="cl-changes" className="flex items-center gap-2 text-sm cursor-pointer">
                <input id="cl-changes" type="checkbox" checked={changes} onChange={e => setChanges(e.target.checked)} className="h-4 w-4" />
                Compare yearly changes, not levels
              </label>
            </div>
          </div>
          {changes && (
            <p className={`mt-3 text-xs ${muted}`}>
              Two series that both drift up or down over time, like GDP per head and life expectancy, can look closely linked even when
              neither affects the other. Comparing each year&apos;s change instead of the level strips out that shared trend.
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-2" role="tablist" aria-label="View">
            <button type="button" role="tab" aria-selected={view === 'scatter'} onClick={() => setView('scatter')} className={tab(view === 'scatter')}>
              Two metrics
            </button>
            {MATRIX_VIEWS.map(m => (
              <button key={m.view} type="button" role="tab" aria-selected={view === m.view} onClick={() => setView(m.view)} className={tab(view === m.view)}>
                Matrix of {m.metrics.length} core metrics
              </button>
            ))}
          </div>
        </div>

        {failed && (
          <div role="alert" className="rounded-xl border border-red-300 bg-red-50 dark:bg-red-900/20 dark:border-red-800 p-4 mb-6 text-sm flex flex-wrap items-center gap-3">
            The data couldn&apos;t be loaded.
            <button type="button" onClick={load} className="px-3 py-1 rounded-lg bg-blue-600 text-white">Try again</button>
          </div>
        )}
        {loading && <p className={`mb-6 text-sm ${muted}`}>Loading data…</p>}

        {matrixMetrics.length > 0 && data && (
          <section className={`rounded-xl border p-4 sm:p-6 mb-6 ${card}`} aria-labelledby="cl-matrix">
            <div className="flex flex-wrap items-end justify-between gap-3 mb-3">
              <div>
                <h2 id="cl-matrix" className="text-lg font-semibold">Correlation matrix: {matrixMetrics.length} core metrics</h2>
                <p className={`text-xs ${muted}`}>
                  {scope === 'all'
                    ? 'Each cell is the median r across countries with at least 5 overlapping years.'
                    : `Each cell is r for ${COUNTRY_DISPLAY_NAMES[scope as CountryKey]}, same year.`}{' '}
                  Blue means the metrics moved together, red means opposite directions. Select a cell to explore that pair.
                </p>
              </div>
              <div>
                <label htmlFor="cl-scope" className="block text-xs mb-1">Countries</label>
                <select id="cl-scope" value={scope} onChange={e => setScope(e.target.value)} className={`rounded-md px-2 py-1.5 text-sm border ${input}`}>
                  <option value="all">Median across all countries</option>
                  {[...COUNTRY_KEYS].sort((x, y) => COUNTRY_DISPLAY_NAMES[x].localeCompare(COUNTRY_DISPLAY_NAMES[y])).map(c => (
                    <option key={c} value={c}>{COUNTRY_DISPLAY_NAMES[c]}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="overflow-x-auto pr-16">
              <table className={`${compact ? 'text-[11px]' : 'text-sm'} border-separate`} style={{ borderSpacing: compact ? 2 : 3 }}>
                <thead>
                  <tr>
                    <th scope="col" className="sr-only">Metric</th>
                    {matrixMetrics.map(m => (
                      <th key={m.key} scope="col" className={`relative font-medium ${compact ? 'h-24 w-12 min-w-[3rem]' : 'h-28 w-20 min-w-[5rem]'}`}>
                        <span className={`absolute bottom-1 origin-bottom-left -rotate-45 whitespace-nowrap ${compact ? 'left-5' : 'left-9'}`}>{m.short}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrixMetrics.map(row => (
                    <tr key={row.key}>
                      <th scope="row" className="text-right pr-2 font-medium whitespace-nowrap">{row.short}</th>
                      {matrixMetrics.map(col => {
                        if (row.key === col.key) return <td key={col.key} className={`${cell} ${isDarkMode ? 'bg-gray-800' : 'bg-gray-100'}`} />;
                        const c = cellFor(row.key, col.key);
                        const r = c?.r ?? null;
                        const desc = r === null
                          ? `${row.short} and ${col.short}: not enough data`
                          : `${row.short} and ${col.short}: r ${fmtR(r)}${scope === 'all' ? ` across ${c?.countries} countries` : `, ${c?.n} years`}`;
                        return (
                          <td key={col.key} className="p-0">
                            <button type="button" onClick={() => pickPair(row.key, col.key)} disabled={r === null}
                              title={desc} aria-label={desc}
                              className={`${cell} rounded tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-default`}
                              style={cellColour(r, isDarkMode)}>
                              {r === null ? '–' : Math.abs(r) < 0.005 ? '0.00' : r.toFixed(2).replace('-', '−')}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {view === 'scatter' && data && (
          <>
            <section className={`rounded-xl border p-4 sm:p-6 mb-6 ${isDarkMode ? 'bg-blue-500/10 border-blue-500/30' : 'bg-blue-50 border-blue-200'}`} aria-label="Summary">
              {summary ? <p className="text-sm sm:text-base">{summary}</p> : <p className="text-sm">Not enough overlapping data for these metrics.</p>}
              <dl className={`mt-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs ${muted}`}>
                <div><dt className="inline">Countries with {MIN_YEARS}+ overlapping years: </dt><dd className="inline font-semibold">{rows.length}</dd></div>
                <div><dt className="inline">Median r across countries: </dt><dd className="inline font-semibold">{medianR === null ? '–' : fmtR(medianR)}</dd></div>
                <div>
                  <dt className="inline">
                    <abbr title="Correlates each country's average of A with its average of B. This compares countries with each other, not changes over time within a country." className="cursor-help">
                      Correlation of country averages
                    </abbr>:{' '}
                  </dt>
                  <dd className="inline font-semibold">{averagesR === null ? '–' : fmtR(averagesR)}</dd>
                </div>
              </dl>
              {dominoLinks.map(l => (
                <p key={l.id} className="mt-3 text-sm">
                  <span className="font-medium">Domino Ledger: </span>
                  {/[.!?]$/.test(l.summary) ? l.summary : `${l.summary}.`} Evidence: {EVIDENCE_LABELS[l.evidence].label.toLowerCase()}.{' '}
                  <Link href={`/domino-ledger?factor=${l.from}`} className={link}>
                    See the {FACTOR_BY_ID[l.from]?.label.toLowerCase()} links
                  </Link>
                </p>
              ))}
            </section>

            {selected && selectedRow && drill && (
              <section className={`rounded-xl border p-4 sm:p-6 mb-6 ${card}`} aria-labelledby="cl-drill">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h2 id="cl-drill" className="text-lg font-semibold flex items-center gap-2">
                    <span aria-hidden="true" className="inline-flex shrink-0"><CountryFlag countryKey={selected} className="w-6 h-4 rounded shadow-sm" /></span>
                    {selectedRow.name}
                  </h2>
                  <button type="button" onClick={() => setSelected(null)} className={`text-sm underline underline-offset-2 ${muted}`}>Close</button>
                </div>
                <p className="text-sm mb-4">
                  {describeCorrelation({
                    a: plain(metricA), b: plain(metricB), r: selectedRow.r, lag, changes,
                    country: { name: selectedRow.name, n: selectedRow.n, interval: selectedRow.interval },
                  })}
                </p>
                <h3 className="text-sm font-medium mb-1">
                  {changes ? 'Yearly change in ' : ''}{metricALabel} and {metricBLabel}{lag ? ` (${Math.abs(lag)} year${Math.abs(lag) > 1 ? 's' : ''} ${lag > 0 ? 'later' : 'earlier'})` : ''}
                </h3>
                <div className="h-64 sm:h-72">
                  <ResponsiveContainer>
                    <LineChart data={drill.points} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={grid} />
                      <XAxis dataKey="year" stroke={axis} tick={{ fontSize: 11 }} />
                      <YAxis yAxisId="a" stroke="#2563eb" tick={{ fontSize: 11 }} width={44} />
                      <YAxis yAxisId="b" orientation="right" stroke="#d97706" tick={{ fontSize: 11 }} width={44} />
                      <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => v.toFixed(2)}
                        labelFormatter={y => (lag ? `A: ${y}, B: ${Number(y) + lag}` : String(y))} />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Line yAxisId="a" type="monotone" dataKey="a" name={`A: ${metricALabel}`} stroke="#2563eb" dot={false} strokeWidth={2} />
                      <Line yAxisId="b" type="monotone" dataKey="b" name={`B: ${metricBLabel}`} stroke="#d97706" dot={false} strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                {drill.rolling.length >= 2 ? (
                  <>
                    <h3 className="text-sm font-medium mt-5 mb-1">Rolling 10-year correlation</h3>
                    <p className={`text-xs mb-2 ${muted}`}>Each point is r over the ten years ending that year, showing whether the link has held steady or shifted.</p>
                    <div className="h-64">
                      <ResponsiveContainer>
                        <LineChart data={drill.rolling} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke={grid} />
                          <XAxis dataKey="year" stroke={axis} tick={{ fontSize: 11 }} />
                          <YAxis domain={[-1, 1]} ticks={[-1, -0.5, 0, 0.5, 1]} stroke={axis} tick={{ fontSize: 11 }} width={36} />
                          <ReferenceLine y={0} stroke={axis} />
                          <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => v.toFixed(2)} />
                          <Line type="monotone" dataKey="r" name="r" stroke="#7c3aed" dot={false} strokeWidth={2} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                ) : (
                  <p className={`text-xs mt-4 ${muted}`}>Fewer than 11 overlapping years, so there&apos;s no rolling correlation to show.</p>
                )}
              </section>
            )}

            <section id={slugify(scatterTitle)} className={`rounded-xl border p-4 sm:p-6 mb-6 ${card}`} aria-labelledby="cl-scatter">
              <div className="flex items-start justify-between gap-2 flex-wrap mb-3">
                <h2 id="cl-scatter" className="text-lg font-semibold">Country averages</h2>
                <SocialShareMenu title={scatterTitle} isDarkMode={isDarkMode} />
              </div>
              <p className={`text-xs mb-3 ${muted}`}>
                One point per country: across = average {metricALabel}, up = average {metricBLabel}
                {lag ? ` (${Math.abs(lag)} year${Math.abs(lag) > 1 ? 's' : ''} ${lag > 0 ? 'later' : 'earlier'})` : ''}. Grey points have fewer than {RELIABLE_YEARS} overlapping years.
                Hover a point for its country; the most unusual countries are labelled. Select a point or a table row to see that country over time
                {selectedRow ? <> (<span className={isDarkMode ? 'text-amber-300' : 'text-amber-700'}>{selectedRow.name}</span> is highlighted)</> : ''}.
              </p>
              {(outliers.size > 0 || hideOutliers) && (
                <label className="inline-flex items-center gap-2 text-sm mb-2 cursor-pointer">
                  <input type="checkbox" checked={hideOutliers} onChange={e => setHideOutliers(e.target.checked)} className="h-4 w-4" />
                  Hide extreme outliers to spread out the rest
                  {outliers.size > 0 && (
                    <span className={`text-xs ${muted}`}>
                      ({[...outliers].map(c => COUNTRY_DISPLAY_NAMES[c] ?? c).join(', ')})
                    </span>
                  )}
                </label>
              )}
              <div className="h-[360px]">
                <ResponsiveContainer>
                  <ScatterChart margin={{ top: 20, right: 20, left: 10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={grid} />
                    <XAxis type="number" dataKey="meanX" name={metricALabel} stroke={axis} tick={{ fontSize: 11 }} />
                    <YAxis type="number" dataKey="meanY" name={metricBLabel} stroke={axis} tick={{ fontSize: 11 }} />
                    <Tooltip cursor={{ strokeDasharray: '3 3' }}
                      content={({ active, payload }) => {
                        const row = active ? (payload?.[0]?.payload as CountryRow | undefined) : undefined;
                        if (!row) return null;
                        return (
                          <div style={tooltipStyle} className="px-3 py-2 space-y-0.5">
                            <p className="flex items-center gap-2 font-semibold text-sm">
                              <span aria-hidden="true" className="inline-flex shrink-0"><CountryFlag countryKey={row.country} className="w-5 h-3.5 rounded-sm" /></span>
                              {row.name}
                            </p>
                            <p>Average {metricALabel}: <span className="tabular-nums">{row.meanX.toFixed(2)}</span></p>
                            <p>Average {metricBLabel}: <span className="tabular-nums">{row.meanY.toFixed(2)}</span></p>
                            <p className={muted}>r {fmtR(row.r)} over {row.n} years</p>
                          </div>
                        );
                      }} />
                    {[true, false].map(reliable => (
                      <Scatter key={String(reliable)}
                        data={plotted.filter(r => r.country !== selected && (r.n >= RELIABLE_YEARS) === reliable)}
                        fill={reliable ? (isDarkMode ? '#60a5fa' : '#2563eb') : '#9ca3af'}
                        cursor="pointer"
                        shape={(p: unknown) => renderDot(p as DotProps, false)}
                        onClick={(p: { payload?: CountryRow }) => p.payload && setSelected(p.payload.country)} />
                    ))}
                    {selectedRow && plotted.includes(selectedRow) && (
                      <Scatter data={[selectedRow]} fill={isDarkMode ? '#fbbf24' : '#d97706'}
                        shape={(p: unknown) => renderDot(p as DotProps, true)} />
                    )}
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section id={slugify(tableTitle)} className={`rounded-xl border p-4 sm:p-6 mb-6 ${card}`} aria-labelledby="cl-table">
              <div className="flex items-start justify-between gap-2 flex-wrap mb-3">
                <h2 id="cl-table" className="text-lg font-semibold">Correlation by country</h2>
                <SocialShareMenu title={tableTitle} subject="dataset" isDarkMode={isDarkMode} />
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">{tableTitle}. Select a column heading to sort.</caption>
                  <thead>
                    <tr className={muted}>
                      {([['country', 'Country', 'text-left'], ['r', 'r', 'text-right'], ['n', 'Years', 'text-right']] as const).map(([k, l, align]) => (
                        <th key={k} scope="col" aria-sort={ariaSort(k)} className={`py-2 font-medium ${align}`}>
                          <button type="button" onClick={() => toggleSort(k)} className="hover:underline">
                            {l}{sort.key === k ? (sort.desc ? ' ↓' : ' ↑') : ''}
                          </button>
                        </th>
                      ))}
                      <th scope="col" className="py-2 font-medium text-right">Likely range (95%)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sorted.map(row => {
                      const small = row.n < RELIABLE_YEARS;
                      return (
                        <tr key={row.country}
                          className={`${isDarkMode ? 'border-t border-gray-800' : 'border-t border-gray-100'} ${small ? 'opacity-60' : ''} ${selected === row.country ? (isDarkMode ? 'bg-blue-500/10' : 'bg-blue-50') : ''}`}>
                          <td className="py-2">
                            <button type="button" onClick={() => setSelected(row.country)} className="flex items-center gap-2 text-left hover:underline">
                              <span aria-hidden="true" className="inline-flex shrink-0"><CountryFlag countryKey={row.country} className="w-5 h-3.5 rounded-sm shrink-0" /></span>
                              {row.name}
                            </button>
                          </td>
                          <td className={`text-right tabular-nums py-2 font-semibold ${small ? '' : row.r >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                            {fmtR(row.r)}
                          </td>
                          <td className="text-right tabular-nums py-2">
                            {row.n}{small && <span className="ml-1 text-[10px] uppercase">small sample</span>}
                          </td>
                          <td className="text-right tabular-nums py-2 whitespace-nowrap">
                            {fmtR(row.interval.low)} to {fmtR(row.interval.high)}
                          </td>
                        </tr>
                      );
                    })}
                    {rows.length === 0 && (
                      <tr><td colSpan={4} className={`py-4 text-center text-xs ${muted}`}>Not enough overlapping data for these metrics.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              {rows.length > 10 && (
                <button type="button" onClick={() => setShowAll(s => !s)} className={`mt-3 text-sm underline underline-offset-2 ${link}`}>
                  {showAll ? 'Show top 10' : `Show all ${rows.length} countries`}
                </button>
              )}
              <p className={`text-[11px] mt-3 ${muted}`}>
                The likely range is a 95% interval from Fisher&apos;s z; when it crosses zero the link could be chance. Correlation is not
                causation: a high r says two series moved together, not that one drove the other. For links where research does point to
                cause and effect, with the mechanism and evidence for each, see the{' '}
                <Link href="/domino-ledger" className={link}>Domino Ledger</Link>.
              </p>
            </section>
          </>
        )}

        <RelatedPages currentPath="/correlation-lab" isDarkMode={isDarkMode} />
      </div>
    </div>
  );
}
