'use client';

// Public transparency page. Renders directly from the DATA_SOURCES registry
// in src/app/data/dataProvenance.ts. When a new dataset is registered,
// nothing needs to change here — it will appear automatically, grouped by
// category and filterable by live vs curated.

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useLocalStorage } from '../hooks/useLocalStorage';
import ThemeToggle from '../components/ThemeToggle';
import PageTakeaways from '../components/PageTakeaways';
import RelatedPages from '../components/RelatedPages';
import {
  DATA_SOURCES,
  CATEGORY_LABELS,
  isStale,
  type DataCategory,
  type DataProvider,
  type DataSourceEntry,
} from '../data/dataProvenance';
import { HEALTH_PROBES, PROVIDER_INFO, citeDataset, expectedNextUpdate } from '../data/providerInfo';
import SOURCE_USAGE from '../data/generated/sourceUsage.json';
import DataDownloadButton from '../components/DataDownloadButton';
import { NAV_GROUPS, NAV_TOP_LINKS } from '../lib/navigation';
import { getMetricByKey } from '../utils/metricCategories';
import { COUNTRY_KEYS, COUNTRY_DISPLAY_NAMES, type CountryKey } from '../utils/countryMappings';
import { yearSeries } from '../utils/correlationEngine';
import { fetchGlobalData, type CountryData } from '../services/worldbank';

type FreshnessFilter = 'all' | 'live' | 'curated';
type ProbeStatus = 'ok' | 'degraded' | 'down';
interface Probe { status: ProbeStatus; latencyMs: number; error?: string }
interface Health { lastCheckedAt: string; sources: Record<string, Probe> }
interface Meta {
  generatedAt: string;
  coverage?: { worldBankThrough?: number; policyRatesThrough?: number };
  series: Record<string, { latestYear: number | null; countries: number }>;
}

const USAGE = SOURCE_USAGE as Record<string, string[]>;
const ROUTE_LABELS: Record<string, string> = Object.fromEntries(
  [...NAV_TOP_LINKS, ...NAV_GROUPS.flatMap(g => g.children)].map(l => [l.href, l.label]),
);
const routeLabel = (r: string) => ROUTE_LABELS[r] ?? r.replace(/^\//, '').replace(/[-/]/g, ' ') ?? r;
const TOTAL_COUNTRIES = COUNTRY_KEYS.length;
const COUNTRIES_BY_NAME = [...COUNTRY_KEYS].sort((a, b) => COUNTRY_DISPLAY_NAMES[a].localeCompare(COUNTRY_DISPLAY_NAMES[b]));

/** "elecFromCoal" becomes "Elec from coal" when the metric has no registered label. */
const seriesLabel = (key: string) =>
  getMetricByKey(key)?.label ?? key.replace(/([a-z])([A-Z0-9])/g, '$1 $2').replace(/^./, c => c.toUpperCase());

const fmtDate = (d: Date | string) =>
  new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

const PROBE_FOR_PROVIDER: Partial<Record<DataProvider, string>> = Object.fromEntries(
  Object.entries(HEALTH_PROBES).flatMap(([name, p]) => p.providers.map(prov => [prov, name])),
);

const STATUS_TEXT: Record<ProbeStatus, string> = { ok: 'Up', degraded: 'Slow', down: 'Down' };
const STATUS_DOT: Record<ProbeStatus, string> = { ok: 'bg-emerald-500', degraded: 'bg-amber-500', down: 'bg-red-500' };

export default function DataSourcesPage() {
  const [isDarkMode] = useLocalStorage('isDarkMode', false);
  const [filter, setFilter] = useState<FreshnessFilter>('all');
  const [query, setQuery] = useState('');
  const [health, setHealth] = useState<Health | null>(null);
  const [healthState, setHealthState] = useState<'loading' | 'ok' | 'failed'>('loading');
  const [meta, setMeta] = useState<Meta | null>(null);
  const [showAllFresh, setShowAllFresh] = useState(false);
  const [coverageQuery, setCoverageQuery] = useState('');
  const [country, setCountry] = useState('');
  const [globalData, setGlobalData] = useState<Record<string, CountryData[] | undefined> | null>(null);
  const [countryState, setCountryState] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [status, setStatus] = useState('');

  const checkHealth = () => {
    setHealthState('loading');
    fetch('/api/health', { cache: 'no-store' })
      .then(r => (r.ok || r.status === 503 ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d: Health) => { setHealth(d); setHealthState('ok'); })
      .catch(() => setHealthState('failed'));
  };

  useEffect(() => {
    checkHealth();
    fetch('/data/snapshots/meta.json').then(r => (r.ok ? r.json() : null)).then(setMeta).catch(() => setMeta(null));
  }, []);

  useEffect(() => {
    if (!country || globalData) return;
    setCountryState('loading');
    fetchGlobalData()
      .then(d => { setGlobalData(d as unknown as Record<string, CountryData[]>); setCountryState('idle'); })
      .catch(() => setCountryState('failed'));
  }, [country, globalData]);

  const say = (msg: string, keep = false) => {
    setStatus(msg);
    if (!keep) window.setTimeout(() => setStatus(s => (s === msg ? '' : s)), 4000);
  };

  const cite = async (entry: DataSourceEntry) => {
    const text = citeDataset(entry);
    try { await navigator.clipboard.writeText(text); say(`Citation copied: ${text}`); }
    catch { say(`Copy this citation: ${text}`, true); }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DATA_SOURCES.filter(entry => {
      if (filter === 'live' && !entry.live) return false;
      if (filter === 'curated' && entry.live) return false;
      if (!q) return true;
      const hay = [
        entry.name,
        entry.provider,
        entry.category,
        entry.notes ?? '',
        ...(entry.seriesIds ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [filter, query]);

  const grouped = useMemo(() => {
    const map = new Map<DataCategory, DataSourceEntry[]>();
    filtered.forEach(entry => {
      const list = map.get(entry.category) ?? [];
      list.push(entry);
      map.set(entry.category, list);
    });
    return Array.from(map.entries());
  }, [filtered]);

  const timeline = useMemo(() => {
    const now = Date.now();
    return DATA_SOURCES
      .filter(e => !e.live && /^\d{4}-\d{2}-\d{2}/.test(e.lastUpdated))
      .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated))
      .map(e => {
        const next = expectedNextUpdate(e);
        return { entry: e, next, overdue: next !== null && next.getTime() < now };
      });
  }, []);

  const coverage = useMemo(() => {
    if (!meta) return [];
    const q = coverageQuery.trim().toLowerCase();
    return Object.entries(meta.series)
      .map(([key, s]) => ({ key, label: seriesLabel(key), ...s }))
      .filter(s => !q || s.label.toLowerCase().includes(q) || s.key.toLowerCase().includes(q))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [meta, coverageQuery]);

  const countryCoverage = useMemo(() => {
    if (!country || !globalData) return null;
    const rows = Object.keys(meta?.series ?? globalData).map(key => {
      const s = yearSeries(globalData[key], country);
      return { key, label: seriesLabel(key), latest: s.length ? s[s.length - 1][0] : null };
    }).sort((a, b) => a.label.localeCompare(b.label));
    return { has: rows.filter(r => r.latest !== null), missing: rows.filter(r => r.latest === null) };
  }, [country, globalData, meta]);

  const totalCount = DATA_SOURCES.length;
  const liveCount = DATA_SOURCES.filter(e => e.live).length;
  const curatedCount = totalCount - liveCount;
  const staleCount = DATA_SOURCES.filter(e => isStale(e)).length;

  const bg = isDarkMode ? 'bg-gray-900' : 'bg-gray-50';
  const textPrimary = isDarkMode ? 'text-gray-100' : 'text-gray-900';
  const textSec = isDarkMode ? 'text-gray-400' : 'text-gray-600';
  const textMuted = isDarkMode ? 'text-gray-400' : 'text-gray-500';
  const cardBg = isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const heroBg = isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const inputCls = isDarkMode
    ? 'bg-gray-900 border-gray-700 text-gray-100 placeholder-gray-500'
    : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400';
  const chipInactive = isDarkMode
    ? 'bg-gray-800 border-gray-700 text-gray-300 hover:text-white'
    : 'bg-white border-gray-200 text-gray-700 hover:text-gray-900';
  const chipActive = isDarkMode
    ? 'bg-sky-500/20 border-sky-500/40 text-sky-200'
    : 'bg-sky-100 border-sky-400 text-sky-800';
  const link = isDarkMode ? 'text-sky-300 hover:text-sky-200' : 'text-sky-700 hover:text-sky-900';
  const shownTimeline = showAllFresh ? timeline : timeline.slice(0, 8);

  return (
    <div className={`min-h-screen ${bg} ${textPrimary}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-start sm:justify-between mb-6">
          <div>
            <div className={`text-[11px] uppercase tracking-[0.2em] mb-2 ${isDarkMode ? 'text-sky-400' : 'text-sky-700'}`}>
              Reference
            </div>
            <h1 className={`text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 ${textPrimary}`}>
              Data Sources
            </h1>
            <p className={`text-base sm:text-lg max-w-3xl ${textSec}`}>
              Every dataset the site consumes, with its provider, licence, refresh cadence and the pages that use it. Live
              series are refreshed by a daily scheduled job; curated snapshots list the publication date and get an amber
              banner on their pages once they age past twelve months.
            </p>
          </div>
          <ThemeToggle isDarkMode={isDarkMode} className="self-end sm:self-auto" />
        </div>

        <PageTakeaways page="data-sources" isDarkMode={isDarkMode} />

        <nav aria-label="On this page" className={`mb-6 flex flex-wrap gap-x-4 gap-y-1 text-sm ${textSec}`}>
          <a href="#status" className={`underline underline-offset-2 ${link}`}>Live status</a>
          <a href="#freshness" className={`underline underline-offset-2 ${link}`}>Freshness</a>
          <a href="#coverage" className={`underline underline-offset-2 ${link}`}>Coverage by country</a>
          <a href="#data-sources-registry" className={`underline underline-offset-2 ${link}`}>All datasets</a>
        </nav>

        <p role="status" aria-live="polite" className={`min-h-[1.25rem] text-xs mb-2 break-words ${textSec}`}>{status}</p>

        <section id="status" aria-labelledby="ds-status" className={`rounded-2xl border p-4 sm:p-5 mb-6 scroll-mt-16 ${heroBg}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
            <h2 id="ds-status" className="text-lg font-semibold">Live status</h2>
            <div className={`text-xs ${textMuted}`}>
              {healthState === 'loading' && 'Checking…'}
              {healthState === 'ok' && health && `Checked ${new Date(health.lastCheckedAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`}
              {healthState === 'failed' && 'The status check could not run.'}{' '}
              {healthState !== 'loading' && (
                <button type="button" onClick={checkHealth} className={`underline underline-offset-2 ${link}`}>Check again</button>
              )}
            </div>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {Object.entries(HEALTH_PROBES).map(([name, p]) => {
              const probe = health?.sources[name];
              return (
                <li key={name} className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${cardBg}`}>
                  <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${probe ? STATUS_DOT[probe.status] : 'bg-gray-400'}`} aria-hidden />
                  <span className="flex-1 min-w-0 truncate">{p.label}</span>
                  <span className={`text-xs tabular-nums ${textMuted}`}>
                    {probe ? `${STATUS_TEXT[probe.status]} · ${probe.latencyMs} ms` : healthState === 'loading' ? '…' : 'Unknown'}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className={`text-xs mt-3 ${textMuted}`}>
            A quick request to each upstream API the site calls directly. “Slow” means it answered but took over two seconds.
            Pages keep showing the last daily snapshot when an upstream is down.
          </p>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <section id="freshness" aria-labelledby="ds-fresh" className={`rounded-2xl border p-4 sm:p-5 scroll-mt-16 ${heroBg}`}>
            <h2 id="ds-fresh" className="text-lg font-semibold mb-1">Freshness</h2>
            <p className={`text-sm mb-4 ${textSec}`}>
              {meta
                ? <>The last scheduled refresh ran on <strong>{fmtDate(meta.generatedAt)}</strong>
                    {meta.coverage?.worldBankThrough ? `, with World Bank data through ${meta.coverage.worldBankThrough}` : ''}
                    {meta.coverage?.policyRatesThrough ? ` and policy rates through ${meta.coverage.policyRatesThrough}` : ''}.</>
                : 'Loading the latest refresh date…'}
              {' '}Curated snapshots, newest first:
            </p>
            <ol className={`relative border-l pl-4 space-y-3 ${isDarkMode ? 'border-gray-700' : 'border-gray-200'}`}>
              {shownTimeline.map(({ entry, next, overdue }) => (
                <li key={entry.id} className="relative">
                  <span className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full ${overdue ? 'bg-amber-500' : 'bg-sky-500'}`} aria-hidden />
                  <p className="text-sm font-medium">{entry.name}</p>
                  <p className={`text-xs ${textMuted}`}>
                    Updated {fmtDate(entry.lastUpdated)} · {next
                      ? <>next expected {fmtDate(next)}{overdue && <span className="text-amber-600 dark:text-amber-400 font-medium"> (overdue)</span>}</>
                      : 'no fixed schedule'}
                  </p>
                </li>
              ))}
            </ol>
            {timeline.length > 8 && (
              <button type="button" onClick={() => setShowAllFresh(s => !s)} className={`mt-3 text-sm underline underline-offset-2 ${link}`}>
                {showAllFresh ? 'Show fewer' : `Show all ${timeline.length} snapshots`}
              </button>
            )}
          </section>

          <section id="coverage" aria-labelledby="ds-coverage" className={`rounded-2xl border p-4 sm:p-5 scroll-mt-16 ${heroBg}`}>
            <h2 id="ds-coverage" className="text-lg font-semibold mb-1">Coverage by country</h2>
            <p className={`text-sm mb-3 ${textSec}`}>
              How many of the {TOTAL_COUNTRIES} economies each daily series covers, and its latest year. Pick a country to see which
              series have data for it.
            </p>
            <div className="flex flex-col sm:flex-row gap-2 mb-3">
              <div className="flex-1">
                <label htmlFor="ds-cov-q" className="sr-only">Filter series</label>
                <input id="ds-cov-q" type="search" value={coverageQuery} onChange={e => setCoverageQuery(e.target.value)}
                  placeholder="Filter series…" className={`w-full text-sm px-3 py-1.5 rounded-md border ${inputCls}`} />
              </div>
              <div className="sm:w-56">
                <label htmlFor="ds-country" className="sr-only">Country</label>
                <select id="ds-country" value={country} onChange={e => setCountry(e.target.value)}
                  className={`w-full text-sm px-3 py-1.5 rounded-md border ${inputCls}`}>
                  <option value="">All countries</option>
                  {COUNTRIES_BY_NAME.map(c => <option key={c} value={c}>{COUNTRY_DISPLAY_NAMES[c]}</option>)}
                </select>
              </div>
            </div>

            {country ? (
              countryState === 'loading' || (!countryCoverage && countryState !== 'failed') ? (
                <p className={`text-sm ${textMuted}`}>Loading {COUNTRY_DISPLAY_NAMES[country as CountryKey]}…</p>
              ) : countryState === 'failed' ? (
                <p role="alert" className="text-sm text-red-600 dark:text-red-400">The country data could not be loaded.</p>
              ) : countryCoverage && (
                <div>
                  <p className="text-sm mb-2">
                    <strong>{COUNTRY_DISPLAY_NAMES[country as CountryKey]}</strong> has data for {countryCoverage.has.length} of{' '}
                    {countryCoverage.has.length + countryCoverage.missing.length} series.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-1 text-xs">
                    <div>
                      <h3 className={`font-semibold mb-1 ${textSec}`}>With data (latest year)</h3>
                      <ul className="space-y-0.5">
                        {countryCoverage.has
                          .filter(r => !coverageQuery || r.label.toLowerCase().includes(coverageQuery.toLowerCase()))
                          .map(r => <li key={r.key}>{r.label} <span className={textMuted}>({r.latest})</span></li>)}
                      </ul>
                    </div>
                    <div>
                      <h3 className={`font-semibold mb-1 ${textSec}`}>No data</h3>
                      <ul className="space-y-0.5">
                        {countryCoverage.missing
                          .filter(r => !coverageQuery || r.label.toLowerCase().includes(coverageQuery.toLowerCase()))
                          .map(r => <li key={r.key} className={textMuted}>{r.label}</li>)}
                      </ul>
                    </div>
                  </div>
                </div>
              )
            ) : (
              <div className="max-h-80 overflow-y-auto pr-1">
                <table className="w-full text-xs">
                  <caption className="sr-only">Countries covered and latest year for each series</caption>
                  <thead>
                    <tr className={textMuted}>
                      <th scope="col" className="text-left font-medium py-1">Series</th>
                      <th scope="col" className="text-left font-medium py-1 w-2/5">Countries</th>
                      <th scope="col" className="text-right font-medium py-1">Latest</th>
                    </tr>
                  </thead>
                  <tbody>
                    {coverage.map(s => (
                      <tr key={s.key} className={`border-t ${isDarkMode ? 'border-gray-700' : 'border-gray-100'}`}>
                        <th scope="row" className="text-left font-normal py-1 pr-2">{s.label}</th>
                        <td className="py-1">
                          <div className="flex items-center gap-2">
                            <div className={`h-1.5 flex-1 rounded-full ${isDarkMode ? 'bg-gray-700' : 'bg-gray-100'}`} aria-hidden>
                              <div className="h-1.5 rounded-full bg-sky-500" style={{ width: `${(s.countries / TOTAL_COUNTRIES) * 100}%` }} />
                            </div>
                            <span className="tabular-nums w-12 text-right">{s.countries}/{TOTAL_COUNTRIES}</span>
                          </div>
                        </td>
                        <td className="text-right tabular-nums py-1">{s.latestYear ?? '–'}</td>
                      </tr>
                    ))}
                    {meta && coverage.length === 0 && (
                      <tr><td colSpan={3} className={`py-3 text-center ${textMuted}`}>No series match.</td></tr>
                    )}
                  </tbody>
                </table>
                {!meta && <p className={`text-sm ${textMuted}`}>Loading coverage…</p>}
              </div>
            )}
          </section>
        </div>

        <div id="data-sources-registry" className={`rounded-2xl border p-4 sm:p-6 mb-8 scroll-mt-16 ${heroBg}`}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className={`p-3 rounded-lg border ${cardBg}`}>
              <div className={`text-[11px] uppercase tracking-wider ${textMuted}`}>Total datasets</div>
              <div className={`text-2xl font-bold mt-1 ${textPrimary}`}>{totalCount}</div>
            </div>
            <div className={`p-3 rounded-lg border ${cardBg}`}>
              <div className={`text-[11px] uppercase tracking-wider ${textMuted}`}>Live feeds</div>
              <div className={`text-2xl font-bold mt-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>{liveCount}</div>
            </div>
            <div className={`p-3 rounded-lg border ${cardBg}`}>
              <div className={`text-[11px] uppercase tracking-wider ${textMuted}`}>Curated snapshots</div>
              <div className={`text-2xl font-bold mt-1 ${isDarkMode ? 'text-sky-400' : 'text-sky-700'}`}>{curatedCount}</div>
            </div>
            <div className={`p-3 rounded-lg border ${cardBg}`}>
              <div className={`text-[11px] uppercase tracking-wider ${textMuted}`}>Stale (&gt;12 mo)</div>
              <div className={`text-2xl font-bold mt-1 ${
                staleCount > 0
                  ? isDarkMode ? 'text-amber-400' : 'text-amber-700'
                  : isDarkMode ? 'text-emerald-400' : 'text-emerald-700'
              }`}>
                {staleCount}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-5">
            {(['all', 'live', 'curated'] as FreshnessFilter[]).map(f => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                  filter === f ? chipActive : chipInactive
                }`}
              >
                {f === 'all' ? 'All' : f === 'live' ? 'Live only' : 'Curated only'}
              </button>
            ))}
            <div className="flex-1" />
            <label htmlFor="ds-search" className="sr-only">Search datasets</label>
            <input
              id="ds-search"
              type="search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search provider, series, indicator…"
              className={`text-sm px-3 py-1.5 rounded-md border w-full sm:w-72 ${inputCls}`}
            />
            <DataDownloadButton
              isDarkMode={isDarkMode}
              filename="data-sources-registry"
              label="Export registry"
              shareTitle="Data sources registry"
              size="md"
              getData={() =>
                filtered.map(entry => ({
                  id: entry.id,
                  name: entry.name,
                  category: entry.category,
                  provider: entry.provider,
                  licence: PROVIDER_INFO[entry.provider].licence,
                  live: entry.live,
                  refreshCadence: entry.refreshCadence,
                  lastUpdated: entry.lastUpdated,
                  seriesIds: entry.seriesIds?.join('; ') ?? '',
                  usedOn: (USAGE[entry.id] ?? []).join('; '),
                  sourceUrl: entry.sourceUrl ?? '',
                  notes: entry.notes ?? '',
                }))
              }
            />
          </div>
        </div>

        {grouped.length === 0 && (
          <div className={`rounded-lg border p-8 text-center ${cardBg} ${textSec}`}>
            No datasets match this filter.
          </div>
        )}

        {grouped.map(([category, entries]) => (
          <section key={category} className="mb-10">
            <div className={`flex items-baseline justify-between mb-4 pb-2 border-b ${
              isDarkMode ? 'border-gray-800' : 'border-gray-200'
            }`}>
              <h2 className={`text-lg font-semibold ${textPrimary}`}>
                {CATEGORY_LABELS[category]}
              </h2>
              <span className={`text-xs ${textMuted}`}>
                {entries.length} dataset{entries.length === 1 ? '' : 's'}
              </span>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {entries.map(entry => {
                const probeName = PROBE_FOR_PROVIDER[entry.provider];
                return (
                  <DatasetCard
                    key={entry.id}
                    entry={entry}
                    isDarkMode={isDarkMode}
                    probe={entry.live && probeName ? health?.sources[probeName] : undefined}
                    onCite={() => cite(entry)}
                  />
                );
              })}
            </div>
          </section>
        ))}

        <div className={`text-xs mt-8 pt-6 border-t ${isDarkMode ? 'border-gray-800 text-gray-400' : 'border-gray-200 text-gray-500'}`}>
          <p>
            Every entry above is registered in{' '}
            <code className={isDarkMode ? 'text-gray-300' : 'text-gray-700'}>
              src/app/data/dataProvenance.ts
            </code>
            . When a live feed is proxied through a Next.js API route (World Bank, FRED, Frankfurter,
            EIA), the proxy adds server-side retry, IPv4-first DNS resolution and CDN caching
            headers on top of the upstream — see the /api/* routes for details. Licences summarise
            each provider&apos;s published terms; check the linked terms before reusing the data.
          </p>
        </div>

        <div className="mt-10">
          <RelatedPages currentPath="/data-sources" isDarkMode={isDarkMode} />
        </div>
      </div>
    </div>
  );
}

function DatasetCard({ entry, isDarkMode, probe, onCite }: {
  entry: DataSourceEntry;
  isDarkMode: boolean;
  probe?: Probe;
  onCite: () => void;
}) {
  const stale = isStale(entry);
  const info = PROVIDER_INFO[entry.provider];
  const usedOn = USAGE[entry.id] ?? [];
  const cardBg = isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200';
  const textPrimary = isDarkMode ? 'text-gray-100' : 'text-gray-900';
  const textSec = isDarkMode ? 'text-gray-400' : 'text-gray-600';
  const textMuted = isDarkMode ? 'text-gray-400' : 'text-gray-500';
  const link = isDarkMode ? 'text-gray-300 hover:text-white' : 'text-gray-700 hover:text-gray-900';

  const badgeClasses = entry.live
    ? isDarkMode
      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
      : 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : stale
      ? isDarkMode
        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
        : 'bg-amber-50 text-amber-700 border-amber-200'
      : isDarkMode
        ? 'bg-sky-500/15 text-sky-300 border-sky-500/30'
        : 'bg-sky-50 text-sky-700 border-sky-200';

  const badgeText = entry.live ? 'Live' : stale ? 'Curated · stale' : 'Curated';

  return (
    <div className={`rounded-lg border p-4 ${cardBg}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className={`text-sm font-semibold ${textPrimary}`}>{entry.name}</h3>
          <div className={`text-xs mt-0.5 ${textSec}`}>
            {entry.provider} · {entry.refreshCadence}
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded border ${badgeClasses}`}>
            {badgeText}
          </span>
          {probe && (
            <span className={`flex items-center gap-1 text-[10px] ${textMuted}`} title={probe.error}>
              <span className={`h-2 w-2 rounded-full ${STATUS_DOT[probe.status]}`} aria-hidden />
              Upstream {STATUS_TEXT[probe.status].toLowerCase()}
            </span>
          )}
        </div>
      </div>

      {entry.notes && (
        <p className={`text-xs mt-2 leading-relaxed ${textSec}`}>{entry.notes}</p>
      )}

      {entry.seriesIds && entry.seriesIds.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {entry.seriesIds.slice(0, 6).map(id => (
            <code
              key={id}
              className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                isDarkMode ? 'bg-gray-900 text-gray-400' : 'bg-gray-100 text-gray-600'
              }`}
            >
              {id}
            </code>
          ))}
          {entry.seriesIds.length > 6 && (
            <span className={`text-[10px] ${textMuted}`}>
              +{entry.seriesIds.length - 6} more
            </span>
          )}
        </div>
      )}

      {usedOn.length > 0 && (
        <p className={`mt-3 text-[11px] ${textSec}`}>
          <span className="font-medium">Used on: </span>
          {usedOn.slice(0, 6).map((r, i) => (
            <span key={r}>
              {i > 0 && ', '}
              {r.includes('[') ? routeLabel(r) : <Link href={r} className={`underline underline-offset-2 ${link}`}>{routeLabel(r)}</Link>}
            </span>
          ))}
          {usedOn.length > 6 && ` and ${usedOn.length - 6} more`}
        </p>
      )}

      <div className={`mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] ${textMuted}`}>
        <span>
          {entry.live ? 'Refreshed daily' : `Snapshot: ${entry.lastUpdated}`}
          {' · '}
          Licence:{' '}
          {info.licenceUrl.startsWith('/') ? (
            <Link href={info.licenceUrl} className={`underline underline-offset-2 ${link}`}>{info.licence}</Link>
          ) : (
            <a href={info.licenceUrl} target="_blank" rel="noopener noreferrer" className={`underline underline-offset-2 ${link}`}>{info.licence}</a>
          )}
        </span>
        <span className="flex items-center gap-3">
          <button type="button" onClick={onCite} className={`underline underline-offset-2 ${link}`} aria-label={`Cite ${entry.name}`}>
            Cite
          </button>
          {entry.sourceUrl && (
            <a
              href={entry.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`underline underline-offset-2 ${link}`}
            >
              Source ↗
            </a>
          )}
        </span>
      </div>
    </div>
  );
}
