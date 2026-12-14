import { COUNTRY_KEYS } from './countryMappings';
import { ALL_METRICS, formatMetricValue, getMetricByKey } from './metricCategories';

export type WatchSource = 'annual' | 'monthly';
export type ThresholdDirection = 'above' | 'below';

export interface WatchlistItem {
  id: string;
  country: string;
  metric: string;
  /** Missing on items saved before monthly metrics existed; treat as annual. */
  source?: WatchSource;
  threshold?: { direction: ThresholdDirection; value: number };
  addedAt: number;
}

export interface MonthlyMetric {
  key: string;
  label: string;
  unit: '%' | 'index';
  decimals: number;
}

export const MONTHLY_METRICS: MonthlyMetric[] = [
  { key: 'policyRate', label: 'Policy rate (latest decision)', unit: '%', decimals: 2 },
  { key: 'bondYield10y', label: '10-year bond yield', unit: '%', decimals: 2 },
  { key: 'policyUncertainty', label: 'Economic policy uncertainty index', unit: 'index', decimals: 0 },
  { key: 'unrestIndex', label: 'Social unrest index', unit: 'index', decimals: 0 },
];

const MONTHLY_BY_KEY = new Map(MONTHLY_METRICS.map(m => [m.key, m]));
const ANNUAL_KEYS = new Set(ALL_METRICS.map(m => m.key));
const COUNTRY_SET = new Set<string>(COUNTRY_KEYS);

export const MAX_ITEMS = 30;

export function sourceOf(item: Pick<WatchlistItem, 'source'>): WatchSource {
  return item.source ?? 'annual';
}

export function metricLabel(item: Pick<WatchlistItem, 'metric' | 'source'>): string {
  return sourceOf(item) === 'monthly'
    ? MONTHLY_BY_KEY.get(item.metric)?.label ?? item.metric
    : getMetricByKey(item.metric)?.label ?? item.metric;
}

export function formatReading(item: Pick<WatchlistItem, 'metric' | 'source'>, value: number): string {
  if (sourceOf(item) === 'monthly') {
    const m = MONTHLY_BY_KEY.get(item.metric);
    const v = value.toFixed(m?.decimals ?? 1);
    return m?.unit === '%' ? `${v}%` : v;
  }
  return formatMetricValue(item.metric, value);
}

/** One resolved value for an item: its history (oldest first) and the period of the latest reading. */
export interface Reading {
  history: [string, number][];
  /** For series with no history, the value before the latest (e.g. the previous policy decision). */
  previous?: { period: string; value: number };
}

export function latestOf(r: Reading | undefined): { period: string; value: number } | null {
  if (!r || r.history.length === 0) return null;
  const [period, value] = r.history[r.history.length - 1];
  return { period, value };
}

export function isTriggered(item: WatchlistItem, value: number | null): boolean {
  if (!item.threshold || value === null) return false;
  return item.threshold.direction === 'above' ? value > item.threshold.value : value < item.threshold.value;
}

/** The change over a year: 12 months back for monthly series, one year back for annual ones. */
export function yearOnYear(item: WatchlistItem, r: Reading | undefined): { value: number; from: string } | null {
  const latest = latestOf(r);
  if (!r || !latest) return null;
  let target: string;
  if (sourceOf(item) === 'monthly') {
    const [y, m] = latest.period.split('-').map(Number);
    if (!y || !m) return null;
    target = `${y - 1}-${String(m).padStart(2, '0')}`;
  } else {
    target = String(Number(latest.period) - 1);
  }
  const prior = r.history.find(([p]) => p === target);
  return prior ? { value: latest.value - prior[1], from: target } : null;
}

/** "Highest in 12 years" style note when the latest value is at an extreme of its recent history. */
export function extremeNote(item: WatchlistItem, r: Reading | undefined): string | null {
  const latest = latestOf(r);
  if (!r || !latest || r.history.length < 6) return null;
  const past = r.history.slice(0, -1);
  const unit = sourceOf(item) === 'monthly' ? 12 : 1;
  for (const kind of ['highest', 'lowest'] as const) {
    const beats = (v: number) => (kind === 'highest' ? v >= latest.value : v <= latest.value);
    let i = past.length - 1;
    while (i >= 0 && !beats(past[i][1])) i--;
    const span = past.length - 1 - i;
    if (i < 0) return `${kind === 'highest' ? 'Highest' : 'Lowest'} since records here began (${r.history[0][0]})`;
    const years = Math.floor(span / unit);
    if (years >= 5) return `${kind === 'highest' ? 'Highest' : 'Lowest'} in ${years} years`;
  }
  return null;
}

// ---------- Visit state: what the user saw last time ----------

export interface WatchState {
  lastVisit: string | null;
  values: Record<string, { period: string; value: number }>;
  triggered: string[];
  /** Alerts already announced by a browser notification; cleared when they stop triggering. */
  notified: string[];
}

export const EMPTY_STATE: WatchState = { lastVisit: null, values: {}, triggered: [], notified: [] };

export function parseState(raw: string | null): WatchState {
  if (!raw) return EMPTY_STATE;
  try {
    const s = JSON.parse(raw) as Partial<WatchState>;
    return {
      lastVisit: typeof s.lastVisit === 'string' ? s.lastVisit : null,
      values: s.values && typeof s.values === 'object' ? s.values : {},
      triggered: Array.isArray(s.triggered) ? s.triggered.filter(x => typeof x === 'string') : [],
      notified: Array.isArray(s.notified) ? s.notified.filter(x => typeof x === 'string') : [],
    };
  } catch {
    return EMPTY_STATE;
  }
}

/** Ids triggered now that were not triggered at the previous visit. */
export function newlyTriggered(triggeredNow: string[], previous: WatchState): string[] {
  const before = new Set(previous.triggered);
  return triggeredNow.filter(id => !before.has(id));
}

/** Ids to announce now, and the notified list to store (ids that stopped triggering drop out). */
export function toNotify(triggeredNow: string[], state: WatchState): { announce: string[]; notified: string[] } {
  const now = new Set(triggeredNow);
  const kept = state.notified.filter(id => now.has(id));
  const announce = triggeredNow.filter(id => !kept.includes(id));
  return { announce, notified: [...kept, ...announce] };
}

export function changeSinceVisit(id: string, current: { period: string; value: number } | null, previous: WatchState) {
  const seen = previous.values[id];
  if (!seen || !current) return null;
  if (seen.period === current.period && seen.value === current.value) return { value: 0, newReading: false, since: seen.period };
  return { value: current.value - seen.value, newReading: seen.period !== current.period, since: seen.period };
}

// ---------- Validation, import, export and share links ----------

type Draft = Omit<WatchlistItem, 'id' | 'addedAt'>;

function validDraft(x: unknown): Draft | null {
  if (!x || typeof x !== 'object') return null;
  const o = x as Record<string, unknown>;
  const country = typeof o.country === 'string' ? o.country : null;
  const metric = typeof o.metric === 'string' ? o.metric : null;
  const source: WatchSource = o.source === 'monthly' ? 'monthly' : 'annual';
  if (!country || !metric || !COUNTRY_SET.has(country)) return null;
  if (source === 'annual' ? !ANNUAL_KEYS.has(metric) : !MONTHLY_BY_KEY.has(metric)) return null;
  let threshold: Draft['threshold'];
  const t = o.threshold as Record<string, unknown> | undefined;
  if (t && (t.direction === 'above' || t.direction === 'below') && typeof t.value === 'number' && Number.isFinite(t.value)) {
    threshold = { direction: t.direction, value: t.value };
  }
  return { country, metric, ...(source === 'monthly' ? { source } : {}), ...(threshold ? { threshold } : {}) };
}

export function makeItem(d: Draft, now = Date.now(), i = 0): WatchlistItem {
  return { ...d, id: `${d.country}-${d.metric}-${now}-${i}`, addedAt: now };
}

/** Validates an imported file (an array, or { items: [...] }). Invalid entries are skipped. */
export function parseImport(text: string): Draft[] | null {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  const arr = Array.isArray(data) ? data : (data as { items?: unknown })?.items;
  if (!Array.isArray(arr)) return null;
  return arr.map(validDraft).filter((d): d is Draft => d !== null).slice(0, MAX_ITEMS);
}

export function exportJson(items: WatchlistItem[]): string {
  return JSON.stringify(
    { version: 1, items: items.map(({ country, metric, source, threshold }) => ({ country, metric, ...(source ? { source } : {}), ...(threshold ? { threshold } : {}) })) },
    null,
    2,
  );
}

type Compact = [string, string, 0 | 1, ('a' | 'b')?, number?];

function toBase64Url(s: string): string {
  let bin = '';
  new TextEncoder().encode(s).forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): string {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0)));
}

export function encodeShare(items: WatchlistItem[]): string {
  const compact: Compact[] = items.slice(0, MAX_ITEMS).map(i => {
    const c: Compact = [i.country, i.metric, sourceOf(i) === 'monthly' ? 1 : 0];
    if (i.threshold) c.push(i.threshold.direction === 'above' ? 'a' : 'b', i.threshold.value);
    return c;
  });
  return toBase64Url(JSON.stringify(compact));
}

export function decodeShare(param: string): Draft[] | null {
  if (!param || param.length > 4000 || !/^[A-Za-z0-9_-]+$/.test(param)) return null;
  let data: unknown;
  try {
    data = JSON.parse(fromBase64Url(param));
  } catch {
    return null;
  }
  if (!Array.isArray(data) || data.length === 0 || data.length > MAX_ITEMS) return null;
  const drafts: Draft[] = [];
  for (const row of data) {
    if (!Array.isArray(row)) return null;
    const [country, metric, monthly, dir, value] = row;
    const d = validDraft({
      country,
      metric,
      source: monthly === 1 ? 'monthly' : 'annual',
      threshold: dir === 'a' || dir === 'b' ? { direction: dir === 'a' ? 'above' : 'below', value } : undefined,
    });
    if (!d) return null;
    drafts.push(d);
  }
  return drafts;
}

const keyOf = (d: Draft) => `${d.country}|${d.metric}|${d.source ?? 'annual'}`;

/** Adds incoming items that aren't already watched, up to the item cap. */
export function mergeDrafts(existing: WatchlistItem[], incoming: Draft[], now = Date.now()): WatchlistItem[] {
  const seen = new Set(existing.map(keyOf));
  const out = [...existing];
  incoming.forEach((d, i) => {
    if (out.length >= MAX_ITEMS || seen.has(keyOf(d))) return;
    seen.add(keyOf(d));
    out.push(makeItem(d, now, i));
  });
  return out;
}
