/**
 * Builds the published data snapshot that every page reads.
 *
 *   npx tsx scripts/build-snapshot.ts
 *
 * Runs the same multi-source pipeline the browser used to run on every visit
 * (World Bank, FRED, BIS, OECD, IMF), but once, on a schedule, from the
 * GitHub Action in .github/workflows/refresh-data.yml. The client services
 * call relative /api/* URLs; an axios adapter routes those straight to the
 * shared upstream modules in src/server/upstream so no Next.js server is
 * needed.
 *
 * Output (only rewritten when the data actually changed):
 *   public/data/snapshots/global.json  the GlobalData object
 *   public/data/snapshots/meta.json    generation time, coverage, and any
 *                                      series carried over from the previous
 *                                      snapshot because the refresh failed
 *
 * Exit code 1 (and no files written) if too many series failed, so a bad
 * upstream day never replaces good data with empty charts. Set
 * SNAPSHOT_FORCE=1 to skip the comparison with the previous snapshot.
 */
import fs from 'fs';
import path from 'path';
import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { dispatchApiRequest } from '../src/server/upstream/dispatch';

const OUT_DIR = path.join(process.cwd(), 'public', 'data', 'snapshots');
const DATA_FILE = path.join(OUT_DIR, 'global.json');
const META_FILE = path.join(OUT_DIR, 'meta.json');

/** A series that shrinks below this share of its previous size is treated as a failed fetch. */
const SHRINK_THRESHOLD = 0.5;
/** Abort without writing if more than this share of series failed. */
const MAX_FAILED_SHARE = 0.25;

const verbose = process.env.VERBOSE === '1';
const log = (msg: string) => process.stdout.write(`${msg}\n`);
if (!verbose) {
  console.log = () => {};
  console.info = () => {};
  console.debug = () => {};
}

// --- route relative /api/* calls to the upstream modules ---------------------

const CONCURRENCY: Record<string, number> = {
  '/api/worldbank': 6,
  '/api/fred': 2,
  '/api/bis': 3,
  '/api/oecd': 1,
};

// FRED allows 120 requests a minute per API key.
const MIN_INTERVAL_MS: Record<string, number> = {
  '/api/fred': 550,
  '/api/oecd': 15000,
};

const queues = new Map<string, { active: number; waiting: Array<() => void>; nextStart: number }>();

async function withLimit<T>(key: string, task: () => Promise<T>): Promise<T> {
  const limit = CONCURRENCY[key] ?? 4;
  let q = queues.get(key);
  if (!q) {
    q = { active: 0, waiting: [], nextStart: 0 };
    queues.set(key, q);
  }
  const queue = q;
  if (queue.active >= limit) await new Promise<void>(resolve => queue.waiting.push(resolve));
  queue.active++;
  const interval = MIN_INTERVAL_MS[key] ?? 0;
  if (interval > 0) {
    const startAt = Math.max(Date.now(), queue.nextStart);
    queue.nextStart = startAt + interval;
    await new Promise(resolve => setTimeout(resolve, Math.max(0, startAt - Date.now())));
  }
  try {
    return await task();
  } finally {
    queue.active--;
    queue.waiting.shift()?.();
  }
}

const httpAdapter = axios.getAdapter('http');

axios.defaults.adapter = async (config: InternalAxiosRequestConfig): Promise<AxiosResponse> => {
  const url = config.url ?? '';
  if (!url.startsWith('/api/')) return httpAdapter(config);

  const pathname = url.split('?')[0];
  const { status, data } = await withLimit(pathname, () => dispatchApiRequest(url));
  const response: AxiosResponse = { data, status, statusText: String(status), headers: {}, config, request: {} };
  if (status >= 200 && status < 300) return response;
  throw new AxiosError(
    `Request failed with status code ${status}`,
    status >= 500 ? AxiosError.ERR_BAD_RESPONSE : AxiosError.ERR_BAD_REQUEST,
    config,
    {},
    response,
  );
};

// --- helpers ----------------------------------------------------------------

type Row = { year: number; [country: string]: number | string };
type Snapshot = Record<string, Row[]>;

/** Six significant figures is well beyond what any source publishes and keeps the file small. */
function roundDeep(value: unknown): unknown {
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || Number.isInteger(value)) return value;
    return Number(value.toPrecision(6));
  }
  if (Array.isArray(value)) return value.map(roundDeep);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) out[k] = roundDeep(v);
    return out;
  }
  return value;
}

function cellCount(rows: Row[]): number {
  let n = 0;
  for (const row of rows) for (const [k, v] of Object.entries(row)) if (k !== 'year' && typeof v === 'number') n++;
  return n;
}

/** Latest year in which at least `minShare` of the series' countries report a value. */
function dataThrough(rows: Row[], minShare = 0.5): number | null {
  const countries = new Set<string>();
  for (const row of rows) for (const k of Object.keys(row)) if (k !== 'year') countries.add(k);
  if (countries.size === 0) return null;
  for (let i = rows.length - 1; i >= 0; i--) {
    const reported = Object.entries(rows[i]).filter(([k, v]) => k !== 'year' && typeof v === 'number').length;
    if (reported / countries.size >= minShare) return rows[i].year;
  }
  return null;
}

function latestYear(rows: Row[]): number | null {
  for (let i = rows.length - 1; i >= 0; i--) {
    if (Object.entries(rows[i]).some(([k, v]) => k !== 'year' && typeof v === 'number')) return rows[i].year;
  }
  return null;
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch {
    return null;
  }
}

// Headline World Bank series used to state "World Bank data through <year>".
const WORLD_BANK_HEADLINE = ['gdpGrowth', 'inflationRates', 'unemploymentRates', 'governmentDebt', 'gdpPerCapitaPPP'];

// --- main -------------------------------------------------------------------

async function main() {
  const started = Date.now();
  log('Building data snapshot...');

  // Imported after the adapter is installed so every service uses it.
  const { fetchGlobalDataLive } = await import('../src/app/services/worldbank');
  const fresh = roundDeep(await fetchGlobalDataLive(true)) as Snapshot;

  // SNAPSHOT_FORCE=1 accepts the fresh data as is, for runs that follow an
  // intentional change of source or unit.
  const previous = process.env.SNAPSHOT_FORCE === '1' ? null : readJson<Snapshot>(DATA_FILE);
  const merged: Snapshot = {};
  const carriedOver: string[] = [];
  const failed: string[] = [];

  for (const [key, rows] of Object.entries(fresh)) {
    const prevRows = previous?.[key];
    const newCells = cellCount(rows);
    const prevCells = prevRows ? cellCount(prevRows) : 0;
    if (prevCells > 0 && newCells < prevCells * SHRINK_THRESHOLD) {
      merged[key] = prevRows!;
      carriedOver.push(key);
    } else {
      merged[key] = rows;
      if (newCells === 0) failed.push(key);
    }
  }

  const keys = Object.keys(merged);
  const brokenShare = (carriedOver.length + failed.length) / keys.length;
  log(`Fetched ${keys.length} series in ${Math.round((Date.now() - started) / 1000)}s`);
  if (carriedOver.length) log(`Kept previous data for ${carriedOver.length}: ${carriedOver.join(', ')}`);
  if (failed.length) log(`Empty series ${failed.length}: ${failed.join(', ')}`);

  if (brokenShare > MAX_FAILED_SHARE) {
    log(`Aborting: ${(brokenShare * 100).toFixed(0)}% of series failed (limit ${MAX_FAILED_SHARE * 100}%). Snapshot not written.`);
    process.exit(1);
  }

  const serialized = JSON.stringify(merged);
  if (previous && JSON.stringify(previous) === serialized) {
    log('No data changes; snapshot left as is.');
    return;
  }

  const series: Record<string, { latestYear: number | null; countries: number }> = {};
  for (const [key, rows] of Object.entries(merged)) {
    const countries = new Set<string>();
    for (const row of rows) for (const k of Object.keys(row)) if (k !== 'year') countries.add(k);
    series[key] = { latestYear: latestYear(rows), countries: countries.size };
  }

  const wbThrough = median(
    WORLD_BANK_HEADLINE.map(k => dataThrough(merged[k] ?? [])).filter((y): y is number => y != null),
  );

  const meta = {
    generatedAt: new Date().toISOString(),
    coverage: {
      worldBankThrough: wbThrough,
      policyRatesThrough: dataThrough(merged.interestRates ?? [], 0.3),
    },
    carriedOver,
    emptySeries: failed,
    series,
  };

  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, serialized);
  fs.writeFileSync(META_FILE, `${JSON.stringify(meta, null, 2)}\n`);
  log(`Wrote ${path.relative(process.cwd(), DATA_FILE)} (${(serialized.length / 1024).toFixed(0)} KB)`);
}

main().catch(err => {
  process.stderr.write(`Snapshot build failed: ${err?.stack ?? err}\n`);
  process.exit(1);
});
