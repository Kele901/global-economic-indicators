'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useLocalStorage } from '../hooks/useLocalStorage';
import ThemeToggle from '../components/ThemeToggle';
import PageTakeaways from '../components/PageTakeaways';
import CountryFlag from '../components/CountryFlag';
import RelatedPages from '../components/RelatedPages';
import SocialShareMenu from '../components/SocialShareMenu';
import { useWatchlist } from '../hooks/useWatchlist';
import { useWatchlistReadings } from '../hooks/useWatchlistReadings';
import { COUNTRY_KEYS, COUNTRY_DISPLAY_NAMES, COUNTRY_KEY_TO_SLUG, type CountryKey } from '../utils/countryMappings';
import { METRIC_CATEGORIES } from '../utils/metricCategories';
import { POLITICS_BY_KEY } from '../services/politicsCurated';
import { absoluteUrl } from '../lib/site';
import { WATCHLIST_PRESETS } from '../data/watchlistPresets';
import {
  MAX_ITEMS,
  MONTHLY_METRICS,
  changeSinceVisit,
  decodeShare,
  encodeShare,
  exportJson,
  extremeNote,
  formatReading,
  isTriggered,
  latestOf,
  metricLabel,
  newlyTriggered,
  parseImport,
  sourceOf,
  yearOnYear,
  type Reading,
  type ThresholdDirection,
  type WatchState,
  type WatchlistItem,
} from '../utils/watchlist';
import {
  announceTriggers,
  disableNotifications,
  enableNotifications,
  notificationsOn,
  notificationsSupported,
  readWatchState,
  writeWatchState,
} from '../lib/watchlistState';

const COUNTRIES_BY_NAME = [...COUNTRY_KEYS].sort((a, b) => COUNTRY_DISPLAY_NAMES[a].localeCompare(COUNTRY_DISPLAY_NAMES[b]));
const TODAY = new Date().toISOString().slice(0, 10);

type Draft = Omit<WatchlistItem, 'id' | 'addedAt'>;

function MiniSparkline({ data, color, label }: { data: number[]; color: string; label: string }) {
  if (data.length < 2) return null;
  const mn = Math.min(...data);
  const range = Math.max(...data) - mn || 1;
  const h = 24;
  const w = 60;
  const points = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - mn) / range) * h}`).join(' ');
  return (
    <svg width={w} height={h} className="inline-block shrink-0" role="img" aria-label={label}>
      <polyline points={points} fill="none" stroke={color} strokeWidth={1.5} />
    </svg>
  );
}

function signed(v: number, item: WatchlistItem): string {
  const s = formatReading(item, Math.abs(v));
  return `${v > 0 ? '+' : v < 0 ? '−' : '±'}${s.endsWith('%') ? `${s.slice(0, -1)} pts` : s}`;
}

function ThresholdEditor({
  item, inputCls, onSave, onCancel,
}: {
  item: WatchlistItem;
  inputCls: string;
  onSave: (t?: WatchlistItem['threshold']) => void;
  onCancel: () => void;
}) {
  const [dir, setDir] = useState<ThresholdDirection>(item.threshold?.direction ?? 'above');
  const [val, setVal] = useState(item.threshold ? String(item.threshold.value) : '');
  const id = `edit-${item.id}`;
  return (
    <div className="mt-2 flex flex-wrap items-end gap-1.5">
      <label htmlFor={`${id}-dir`} className="sr-only">Alert direction</label>
      <select id={`${id}-dir`} value={dir} onChange={e => setDir(e.target.value as ThresholdDirection)} className={`px-2 py-1 rounded border text-xs ${inputCls}`}>
        <option value="above">Above</option>
        <option value="below">Below</option>
      </select>
      <label htmlFor={`${id}-val`} className="sr-only">Alert value</label>
      <input id={`${id}-val`} type="number" inputMode="decimal" value={val} onChange={e => setVal(e.target.value)}
        className={`w-20 px-2 py-1 rounded border text-xs ${inputCls}`} />
      <button type="button" onClick={() => {
        const n = parseFloat(val);
        onSave(Number.isFinite(n) ? { direction: dir, value: n } : undefined);
      }} className="px-2 py-1 rounded bg-blue-600 text-white text-xs hover:bg-blue-700">Save</button>
      {item.threshold && (
        <button type="button" onClick={() => onSave(undefined)} className="px-2 py-1 rounded border text-xs border-current opacity-80 hover:opacity-100">Clear</button>
      )}
      <button type="button" onClick={onCancel} className="px-2 py-1 text-xs underline underline-offset-2">Cancel</button>
    </div>
  );
}

export default function WatchlistPage() {
  const [isDarkMode] = useLocalStorage('isDarkMode', false);
  const { items, loaded, addItem, removeItem, updateThreshold, mergeItems, replaceItems } = useWatchlist();
  const { readings, loading, error, retry } = useWatchlistReadings(items, loaded);

  const [showAdd, setShowAdd] = useState(false);
  const [newCountry, setNewCountry] = useState<string>('USA');
  const [newMetric, setNewMetric] = useState('annual:gdpGrowth');
  const [newDirection, setNewDirection] = useState<ThresholdDirection>('above');
  const [newThresholdValue, setNewThresholdValue] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [shared, setShared] = useState<Draft[] | null>(null);
  const [notifyOn, setNotifyOn] = useState(false);
  const [canNotify, setCanNotify] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const prevState = useRef<WatchState | null>(null);
  const recorded = useRef(false);

  useEffect(() => {
    prevState.current = readWatchState();
    setCanNotify(notificationsSupported());
    setNotifyOn(notificationsOn());
    const param = new URLSearchParams(window.location.search).get('items');
    if (param) {
      const drafts = decodeShare(param);
      if (drafts) setShared(drafts);
      else setStatus('That shared watchlist link is not valid.');
    }
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      document.body.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
      document.body.classList.remove('dark');
    }
  }, [isDarkMode]);

  const enriched = useMemo(() => items.map(item => {
    const reading: Reading | undefined = readings[item.id];
    const latest = latestOf(reading);
    const sparkLen = sourceOf(item) === 'monthly' ? 36 : 10;
    return {
      item,
      reading,
      latest,
      spark: reading ? reading.history.slice(-sparkLen).map(([, v]) => v) : [],
      triggered: isTriggered(item, latest?.value ?? null),
    };
  }), [items, readings]);

  // Once everything has loaded, announce new alerts and record this visit for next time.
  useEffect(() => {
    if (!loaded || loading || recorded.current || items.length === 0) return;
    if (enriched.some(e => e.reading === undefined) && !error) return;
    recorded.current = true;
    const triggeredNow = enriched.filter(e => e.triggered).map(e => e.item.id);
    const values: Record<string, { period: string; value: number }> = {};
    const plain: Record<string, number> = {};
    for (const e of enriched) {
      if (e.latest) {
        values[e.item.id] = e.latest;
        plain[e.item.id] = e.latest.value;
      }
    }
    announceTriggers(items, triggeredNow, plain);
    const after = readWatchState();
    writeWatchState({ ...after, lastVisit: new Date().toISOString(), values, triggered: triggeredNow });
  }, [loaded, loading, error, items, enriched]);

  const say = (msg: string) => {
    setStatus(msg);
    window.setTimeout(() => setStatus(s => (s === msg ? '' : s)), 4000);
  };

  const handleAdd = () => {
    const [source, metric] = newMetric.split(':') as ['annual' | 'monthly', string];
    const n = parseFloat(newThresholdValue);
    addItem({
      country: newCountry,
      metric,
      ...(source === 'monthly' ? { source } : {}),
      ...(Number.isFinite(n) ? { threshold: { direction: newDirection, value: n } } : {}),
    });
    setShowAdd(false);
    setNewThresholdValue('');
    say('Added to your watchlist.');
  };

  const toggleNotify = async () => {
    if (notifyOn) {
      disableNotifications();
      setNotifyOn(false);
      say('Browser notifications turned off.');
      return;
    }
    const on = await enableNotifications();
    setNotifyOn(on);
    say(on ? 'Browser notifications are on while the site is open.' : 'Notifications were blocked. You can allow them in your browser settings.');
  };

  const downloadExport = () => {
    const blob = new Blob([exportJson(items)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `watchlist-${TODAY}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    const drafts = parseImport(await file.text());
    if (!drafts) say('That file is not a watchlist export.');
    else if (drafts.length === 0) say('No valid items found in that file.');
    else {
      mergeItems(drafts);
      say(`Imported ${drafts.length} item${drafts.length === 1 ? '' : 's'} (duplicates skipped).`);
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const copyShareLink = async () => {
    const url = `${window.location.origin}/watchlist?items=${encodeShare(items)}`;
    try {
      await navigator.clipboard.writeText(url);
      say('Share link copied.');
    } catch {
      say(url);
    }
  };

  const resolveShared = (mode: 'merge' | 'replace' | 'dismiss') => {
    if (shared && mode === 'merge') mergeItems(shared);
    if (shared && mode === 'replace') replaceItems(shared);
    setShared(null);
    window.history.replaceState(null, '', '/watchlist');
    if (mode !== 'dismiss') say(mode === 'merge' ? 'Shared items added.' : 'Watchlist replaced with the shared list.');
  };

  const tc = isDarkMode ? {
    bg: 'bg-gray-900', card: 'bg-gray-800 border-gray-700', text: 'text-white',
    textSec: 'text-gray-400', inputBg: 'bg-gray-700 border-gray-600 text-white',
    alertTriggered: 'bg-red-500/10 border-red-500/30', link: 'text-blue-400 hover:text-blue-300',
    btn: 'border-gray-600 text-gray-200 hover:border-gray-400',
  } : {
    bg: 'bg-gray-50', card: 'bg-white border-gray-200', text: 'text-gray-900',
    textSec: 'text-gray-600', inputBg: 'bg-white border-gray-300 text-gray-900',
    alertTriggered: 'bg-red-50 border-red-200', link: 'text-blue-700 hover:text-blue-800',
    btn: 'border-gray-300 text-gray-700 hover:border-gray-500',
  };

  const prev = prevState.current;
  const newIds = prev ? new Set(newlyTriggered(enriched.filter(e => e.triggered).map(e => e.item.id), prev)) : new Set<string>();
  const triggered = enriched.filter(e => e.triggered);
  const normal = enriched.filter(e => !e.triggered);
  const full = items.length >= MAX_ITEMS;

  const renderCard = (e: typeof enriched[number]) => {
    const { item, reading, latest, spark } = e;
    const key = item.country as CountryKey;
    const countryName = COUNTRY_DISPLAY_NAMES[key] || item.country;
    const profilePath = `/country/${COUNTRY_KEY_TO_SLUG[key]}`;
    const label = metricLabel(item);
    const since = prev ? changeSinceVisit(item.id, latest, prev) : null;
    const yoy = yearOnYear(item, reading);
    const extreme = extremeNote(item, reading);
    const next = POLITICS_BY_KEY[key]?.leadership.nextElection;
    const nextDate = next?.date && next.date >= TODAY ? next.date : null;
    return (
      <div key={item.id} className={`rounded-xl border p-4 transition-all ${e.triggered ? tc.alertTriggered : tc.card}`}>
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span aria-hidden="true" className="inline-flex shrink-0"><CountryFlag countryKey={item.country} className="w-6 h-4 rounded shadow-sm shrink-0" title={countryName} /></span>
            <span className="font-medium text-sm truncate">{countryName}</span>
            {newIds.has(item.id) && <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-red-600 text-white">New</span>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <SocialShareMenu
              title={`${countryName}: ${label}`}
              url={absoluteUrl(profilePath)}
              metric={latest ? formatReading(item, latest.value) : undefined}
              series={spark}
              isDarkMode={isDarkMode}
              iconOnly
            />
            <button type="button" onClick={() => removeItem(item.id)} className="text-xs text-red-600 dark:text-red-400 hover:underline" aria-label={`Remove ${countryName} ${label}`}>
              Remove
            </button>
          </div>
        </div>
        <p className={`text-xs ${tc.textSec}`}>
          {label}
          {sourceOf(item) === 'monthly' && <span className="ml-1 rounded px-1 text-[10px] border border-current">monthly</span>}
        </p>
        <div className="flex items-center justify-between gap-2 mt-2">
          <p className="text-xl font-bold tabular-nums">
            {latest ? formatReading(item, latest.value) : reading ? 'No data' : '…'}
            {latest && <span className={`ml-1.5 text-xs font-normal ${tc.textSec}`}>{latest.period}</span>}
          </p>
          <MiniSparkline data={spark} color={e.triggered ? '#ef4444' : '#3b82f6'}
            label={`${label} for ${countryName}, last ${spark.length} ${sourceOf(item) === 'monthly' ? 'months' : 'years'}`} />
        </div>
        <ul className={`mt-2 space-y-0.5 text-xs ${tc.textSec}`}>
          {since && since.value !== 0 && (
            <li>Since your last visit: {signed(since.value, item)}{since.newReading ? ` (new ${latest?.period} reading)` : ''}</li>
          )}
          {since && since.value === 0 && <li>No change since your last visit</li>}
          {yoy && <li>Over the year: {signed(yoy.value, item)} since {yoy.from}</li>}
          {!yoy && reading?.previous && latest && <li>Change at the last decision: {signed(latest.value - reading.previous.value, item)}</li>}
          {extreme && <li className="font-medium">{extreme}</li>}
        </ul>
        {editing === item.id ? (
          <ThresholdEditor item={item} inputCls={tc.inputBg}
            onSave={t => { updateThreshold(item.id, t); setEditing(null); say(t ? 'Alert saved.' : 'Alert cleared.'); }}
            onCancel={() => setEditing(null)} />
        ) : (
          <div className="mt-2 flex items-center gap-2 text-xs">
            {item.threshold ? (
              <span className={e.triggered ? 'text-red-600 dark:text-red-400 font-medium' : tc.textSec}>
                Alert: {item.threshold.direction} {item.threshold.value} {e.triggered ? '· triggered' : '· not triggered'}
              </span>
            ) : (
              <span className={tc.textSec}>No alert set</span>
            )}
            <button type="button" onClick={() => setEditing(item.id)} className={`underline underline-offset-2 ${tc.link}`}>
              {item.threshold ? 'Edit alert' : 'Set alert'}
            </button>
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs">
          <Link href={profilePath} className={`underline underline-offset-2 ${tc.link}`}>Country profile</Link>
          <Link href={`/domino-ledger?country=${item.country}`} className={`underline underline-offset-2 ${tc.link}`}>Pressure gauges</Link>
          {nextDate && (
            <Link href={`/politics-ledger/${COUNTRY_KEY_TO_SLUG[key]}`} className={`underline underline-offset-2 ${tc.link}`}>
              Next vote: {new Date(`${nextDate}T00:00:00Z`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric', timeZone: 'UTC' })}
            </Link>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className={`min-h-screen transition-colors duration-200 ${tc.bg} ${tc.text}`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4">
          <div>
            <h1 className="text-3xl font-bold">Watchlist &amp; Alerts</h1>
            <p className={tc.textSec}>
              Track metrics and see when they cross your thresholds. Alerts show here and on the homepage; browser notifications arrive only while the site is open.
            </p>
          </div>
          <div className="flex items-center gap-4 flex-shrink-0">
            <ThemeToggle isDarkMode={isDarkMode} />
            <button type="button" onClick={() => setShowAdd(!showAdd)} disabled={full} aria-expanded={showAdd}
              className="px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700 transition-colors disabled:opacity-50">
              + Add item
            </button>
          </div>
        </div>

        <PageTakeaways page="watchlist" isDarkMode={isDarkMode} />

        <p role="status" aria-live="polite" className={`min-h-[1.25rem] text-sm mb-2 ${tc.textSec}`}>{status}</p>

        {shared && (
          <div className={`rounded-xl border p-4 mb-6 ${isDarkMode ? 'bg-blue-500/10 border-blue-500/30' : 'bg-blue-50 border-blue-200'}`}>
            <p className="text-sm font-medium mb-2">Someone shared a watchlist with {shared.length} item{shared.length === 1 ? '' : 's'}.</p>
            <ul className={`text-xs mb-3 ${tc.textSec}`}>
              {shared.slice(0, 6).map((d, i) => (
                <li key={i}>{COUNTRY_DISPLAY_NAMES[d.country as CountryKey]}: {metricLabel(d)}{d.threshold ? ` (alert ${d.threshold.direction} ${d.threshold.value})` : ''}</li>
              ))}
              {shared.length > 6 && <li>and {shared.length - 6} more</li>}
            </ul>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => resolveShared('merge')} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700">Add to my list</button>
              <button type="button" onClick={() => resolveShared('replace')} className={`px-3 py-1.5 rounded-lg border text-sm ${tc.btn}`}>Replace my list</button>
              <button type="button" onClick={() => resolveShared('dismiss')} className="px-3 py-1.5 text-sm underline underline-offset-2">Dismiss</button>
            </div>
          </div>
        )}

        <div className={`rounded-xl border p-4 sm:p-6 mb-6 ${isDarkMode ? 'bg-gray-800 border-gray-700' : 'bg-blue-50 border-blue-200'}`}>
          <h2 className="text-lg sm:text-xl font-semibold mb-3">Your economic watchlist</h2>
          <p className={`text-sm sm:text-base mb-3 ${isDarkMode ? 'text-gray-300' : 'text-gray-700'}`}>
            Add any country and metric, and optionally an alert that triggers when the value crosses your target. Annual figures
            change about once a year; the monthly measures (policy rates, bond yields, policy uncertainty and unrest) can move between
            visits. Your list is stored in this browser only. Use a share link or an export to move it to another device.
          </p>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {canNotify && (
              <button type="button" onClick={toggleNotify} aria-pressed={notifyOn} className={`px-3 py-1.5 rounded-lg border ${tc.btn}`}>
                {notifyOn ? 'Notifications on' : 'Notify me in this browser'}
              </button>
            )}
            <button type="button" onClick={copyShareLink} disabled={items.length === 0} className={`px-3 py-1.5 rounded-lg border disabled:opacity-50 ${tc.btn}`}>Copy share link</button>
            <button type="button" onClick={downloadExport} disabled={items.length === 0} className={`px-3 py-1.5 rounded-lg border disabled:opacity-50 ${tc.btn}`}>Export JSON</button>
            <label className={`px-3 py-1.5 rounded-lg border cursor-pointer focus-within:ring-2 focus-within:ring-blue-500 ${tc.btn}`}>
              Import JSON
              <input ref={fileRef} type="file" accept="application/json,.json" className="sr-only" onChange={e => onImport(e.target.files?.[0])} />
            </label>
            <span className={`text-xs ${tc.textSec}`}>{items.length} of {MAX_ITEMS} items</span>
          </div>
        </div>

        {showAdd && (
          <div className={`rounded-xl border p-5 mb-6 ${tc.card}`}>
            <h3 className="font-semibold mb-4">Add to watchlist</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label htmlFor="wl-country" className={`block text-xs mb-1 ${tc.textSec}`}>Country</label>
                <select id="wl-country" value={newCountry} onChange={e => setNewCountry(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border text-sm ${tc.inputBg}`}>
                  {COUNTRIES_BY_NAME.map(ck => <option key={ck} value={ck}>{COUNTRY_DISPLAY_NAMES[ck]}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="wl-metric" className={`block text-xs mb-1 ${tc.textSec}`}>Metric</label>
                <select id="wl-metric" value={newMetric} onChange={e => setNewMetric(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border text-sm ${tc.inputBg}`}>
                  <optgroup label="Monthly (can change between visits)">
                    {MONTHLY_METRICS.map(m => <option key={m.key} value={`monthly:${m.key}`}>{m.label}</option>)}
                  </optgroup>
                  {METRIC_CATEGORIES.map(cat => (
                    <optgroup key={cat.id} label={`${cat.label} (annual)`}>
                      {cat.metrics.map(m => <option key={`${cat.id}-${m.key}`} value={`annual:${m.key}`}>{m.label}</option>)}
                    </optgroup>
                  ))}
                </select>
              </div>
              <fieldset>
                <legend className={`block text-xs mb-1 ${tc.textSec}`}>Alert (optional)</legend>
                <div className="flex gap-1">
                  <label htmlFor="wl-dir" className="sr-only">Alert direction</label>
                  <select id="wl-dir" value={newDirection} onChange={e => setNewDirection(e.target.value as ThresholdDirection)}
                    className={`px-2 py-2 rounded-l-lg border text-sm ${tc.inputBg}`}>
                    <option value="above">Above</option>
                    <option value="below">Below</option>
                  </select>
                  <label htmlFor="wl-value" className="sr-only">Alert value</label>
                  <input id="wl-value" type="number" inputMode="decimal" placeholder="value" value={newThresholdValue} onChange={e => setNewThresholdValue(e.target.value)}
                    className={`w-full px-2 py-2 rounded-r-lg border text-sm ${tc.inputBg}`} />
                </div>
              </fieldset>
              <div className="flex items-end">
                <button type="button" onClick={handleAdd} className="w-full px-4 py-2 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700">
                  Add
                </button>
              </div>
            </div>
            <p className={`mt-3 text-xs ${tc.textSec}`}>
              Policy rates cover the countries with a tracked central bank (euro-area members share the ECB rate). Bond yields, policy
              uncertainty and unrest come from the Domino Ledger&apos;s monthly snapshot and don&apos;t cover every country.
            </p>
          </div>
        )}

        {error && (
          <div role="alert" className={`rounded-xl border p-4 mb-6 text-sm flex flex-wrap items-center gap-3 ${tc.alertTriggered}`}>
            <span>Some data couldn&apos;t be loaded, so a few readings may be missing.</span>
            <button type="button" onClick={retry} className="px-3 py-1 rounded-lg bg-blue-600 text-white text-sm hover:bg-blue-700">Try again</button>
          </div>
        )}

        {loading && items.length > 0 && (
          <p className={`text-sm mb-4 ${tc.textSec}`}>Loading the latest readings…</p>
        )}

        {triggered.length > 0 && (
          <section className="mb-8" aria-labelledby="wl-triggered">
            <h2 id="wl-triggered" className="text-lg font-semibold mb-3 text-red-600 dark:text-red-400">
              Triggered alerts ({triggered.length}){newIds.size > 0 ? ` · ${newIds.size} new since your last visit` : ''}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{triggered.map(renderCard)}</div>
          </section>
        )}

        {normal.length > 0 && (
          <section aria-labelledby="wl-normal">
            <h2 id="wl-normal" className="text-lg font-semibold mb-3">Watchlist ({normal.length})</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">{normal.map(renderCard)}</div>
          </section>
        )}

        {loaded && items.length === 0 && (
          <div className="text-center py-10">
            <p className={`text-lg ${tc.textSec}`}>Your watchlist is empty</p>
            <p className={`text-sm mt-2 ${tc.textSec}`}>Start with a preset below, or use &quot;+ Add item&quot;.</p>
          </div>
        )}

        <section className="mt-10" aria-labelledby="wl-presets">
          <h2 id="wl-presets" className="text-lg font-semibold mb-1">Preset watchlists</h2>
          <p className={`text-sm mb-3 ${tc.textSec}`}>Add a ready-made set in one click. Items you already watch are skipped.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {WATCHLIST_PRESETS.map(p => (
              <div key={p.id} className={`rounded-xl border p-4 flex flex-col ${tc.card}`}>
                <h3 className="font-medium text-sm">{p.title}</h3>
                <p className={`text-xs mt-1 mb-3 flex-1 ${tc.textSec}`}>{p.description}</p>
                <button type="button" disabled={full}
                  onClick={() => { mergeItems(p.items); say(`Added the ${p.title} preset.`); }}
                  className={`self-start px-3 py-1.5 rounded-lg border text-xs disabled:opacity-50 ${tc.btn}`}>
                  Add {p.items.length} items
                </button>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-10">
          <RelatedPages currentPath="/watchlist" isDarkMode={isDarkMode} />
        </div>
      </div>
    </div>
  );
}
