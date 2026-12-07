/**
 * Builds public/data/snapshots/domino.json: the live measures behind the
 * Domino Ledger.
 *
 *   npm run snapshot:domino
 *
 * Sources (each fetched independently; if one fails, the previous snapshot's
 * section is kept, and a section that has never loaded is written as null)
 * - Economic Policy Uncertainty (Baker, Bloom and Davis) via FRED
 * - 10-year government bond yields (OECD MEI) via FRED
 * - FAO Food Price Index (monthly CSV), plus IMF wheat and Brent prices via FRED
 * - IMF Reported Social Unrest Index (RSUI), via the IMF SDMX 3.0 API
 * - Powell and Thyne global coups dataset (globalcoups.com)
 * - UCDP battle-related deaths, conflict level
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { inflateRawSync } from 'node:zlib';
import { fetchFredObservations } from '../src/server/upstream/fred';
import { COUNTRY_DISPLAY_NAMES, COUNTRY_ISO3, COUNTRY_KEYS, type CountryKey } from '../src/app/utils/countryMappings';

const OUT_DIR = join(process.cwd(), 'public', 'data', 'snapshots');
const OUT = join(OUT_DIR, 'domino.json');
const UA = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36' };
const START = '2000-01-01';
const TODAY = new Date().toISOString().slice(0, 10);

type Point = [string, number];
interface Series { label: string; points: Point[] }
interface Section<T> { asOf: string; source: string; data: T }

const EPU: Record<string, { id: string; label: string }> = {
  Global: { id: 'GEPUCURRENT', label: 'Global' },
  USA: { id: 'USEPUINDXM', label: 'United States' },
  UK: { id: 'UKEPUINDXM', label: 'United Kingdom' },
  Europe: { id: 'EUEPUINDXM', label: 'Europe' },
  Germany: { id: 'DEEPUINDXM', label: 'Germany' },
  Italy: { id: 'ITEPUINDXM', label: 'Italy' },
  Canada: { id: 'CANEPUINDXM', label: 'Canada' },
  India: { id: 'INDEPUINDXM', label: 'India' },
  Russia: { id: 'RUSEPUINDXM', label: 'Russia' },
};

const YIELDS: Partial<Record<CountryKey, string>> = {
  USA: 'US', UK: 'GB', Germany: 'DE', France: 'FR', Italy: 'IT', Spain: 'ES', Portugal: 'PT', Greece: 'GR',
  Japan: 'JP', Canada: 'CA', Australia: 'AU', SouthKorea: 'KR', Mexico: 'MX', Chile: 'CL', SouthAfrica: 'ZA', Poland: 'PL',
};

const UNREST_EXTRA: Record<string, string> = { SriLanka: 'LKA', Tunisia: 'TUN', Kazakhstan: 'KAZ' };

const UCDP_REGIONS: Record<string, string> = { '1': 'Europe', '2': 'Middle East', '3': 'Asia', '4': 'Africa', '5': 'Americas' };

const round = (v: number, dp = 1) => Math.round(v * 10 ** dp) / 10 ** dp;

async function getText(url: string, timeout = 60000): Promise<string> {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.text();
}

async function getBuffer(url: string, timeout = 60000): Promise<Buffer> {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(timeout) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return Buffer.from(await r.arrayBuffer());
}

async function fred(seriesId: string): Promise<Point[]> {
  const json = (await fetchFredObservations({ seriesId, observationStart: START, observationEnd: TODAY })) as { observations?: { date: string; value: string }[] };
  return (json.observations ?? [])
    .filter(o => o.value !== '.' && Number.isFinite(Number(o.value)))
    .map(o => [o.date.slice(0, 7), round(Number(o.value))] as Point);
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const lastDate = (series: Record<string, Series>) =>
  Object.values(series).reduce((m, s) => (s.points.length && s.points[s.points.length - 1][0] > m ? s.points[s.points.length - 1][0] : m), '');

async function fredGroup(ids: Record<string, { id: string; label: string }>): Promise<Record<string, Series>> {
  const out: Record<string, Series> = {};
  for (const [key, { id, label }] of Object.entries(ids)) {
    try {
      const points = await fred(id);
      if (points.length) out[key] = { label, points };
    } catch (e) {
      console.warn(`  ${id}: ${(e as Error).message}`);
    }
    await sleep(300);
  }
  if (!Object.keys(out).length) throw new Error('no series loaded');
  return out;
}

async function buildEpu(): Promise<Section<Record<string, Series>>> {
  const data = await fredGroup(EPU);
  return { asOf: lastDate(data), source: 'Baker, Bloom and Davis, Economic Policy Uncertainty Index, via FRED', data };
}

async function buildYields(): Promise<Section<Record<string, Series>>> {
  const ids = Object.fromEntries(
    Object.entries(YIELDS).map(([k, iso2]) => [k, { id: `IRLTLT01${iso2}M156N`, label: COUNTRY_DISPLAY_NAMES[k as CountryKey] }]),
  );
  const data = await fredGroup(ids);
  return { asOf: lastDate(data), source: 'OECD Main Economic Indicators, 10-year government bond yields, via FRED', data };
}

const MONTHS: Record<string, string> = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };

function parseFaoCsv(csv: string): Record<string, Series> {
  const rows = csv.split(/\r?\n/).map(l => l.split(','));
  const header = rows.findIndex(r => r[0]?.trim() === 'Date');
  if (header < 0) throw new Error('FAO CSV header not found');
  const cols = rows[header].map(c => c.trim().replace(/ Price Index$/, ''));
  const want: Record<string, string> = { Food: 'food', 'Food Price Index': 'food', Cereals: 'cereals', Oils: 'oils' };
  const labels: Record<string, string> = { food: 'FAO Food Price Index', cereals: 'FAO Cereals Price Index', oils: 'FAO Vegetable Oils Price Index' };
  const out: Record<string, Series> = {};
  for (const [col, key] of Object.entries(want)) {
    if (cols.indexOf(col) > 0) out[key] = { label: labels[key], points: [] };
  }
  for (const r of rows.slice(header + 1)) {
    const d = r[0]?.trim();
    const m = d?.match(/^([A-Za-z]{3})-(\d{2})$/) ?? d?.match(/^(\d{4})-(\d{2})/);
    if (!m) continue;
    let month: string;
    if (MONTHS[m[1]]) {
      const yy = Number(m[2]);
      month = `${yy >= 90 ? 1900 + yy : 2000 + yy}-${MONTHS[m[1]]}`;
    } else {
      month = `${m[1]}-${m[2]}`;
    }
    if (month < START.slice(0, 7)) continue;
    for (const [col, key] of Object.entries(want)) {
      const idx = cols.indexOf(col);
      const v = Number(r[idx]);
      if (idx > 0 && Number.isFinite(v) && r[idx]?.trim() !== '') out[key].points.push([month, round(v)]);
    }
  }
  const last = out.food?.points[out.food.points.length - 1]?.[0];
  if (!last) throw new Error('FAO CSV had no food index rows');
  const staleBefore = new Date();
  staleBefore.setMonth(staleBefore.getMonth() - 6);
  if (last < staleBefore.toISOString().slice(0, 7)) throw new Error(`FAO CSV is stale (last month ${last})`);
  return out;
}

async function buildFood(): Promise<Section<Record<string, Series>>> {
  let data: Record<string, Series> = {};
  let source = 'FAO Food Price Index (2014–2016 = 100)';
  try {
    data = parseFaoCsv(await getText('https://www.fao.org/media/docs/worldfoodsituationlibraries/wfs-library/food_price_indices_data.csv'));
  } catch (e) {
    console.warn(`  FAO: ${(e as Error).message}; falling back to the IMF food index`);
    data.food = { label: 'IMF global food price index (2016 = 100)', points: await fred('PFOODINDEXM') };
    source = 'IMF Primary Commodity Prices, via FRED';
  }
  for (const [key, id, label] of [['wheat', 'PWHEAMTUSDM', 'Wheat ($ per tonne)'], ['brent', 'POILBREUSDM', 'Brent crude ($ per barrel)']] as const) {
    try {
      data[key] = { label, points: await fred(id) };
    } catch (e) {
      console.warn(`  ${id}: ${(e as Error).message}`);
    }
    await sleep(300);
  }
  return { asOf: data.food.points[data.food.points.length - 1]?.[0] ?? '', source: `${source}; wheat and Brent from IMF Primary Commodity Prices via FRED`, data };
}

interface UnrestData { series: Record<string, Series>; events: Record<string, string[]> }

async function buildUnrest(): Promise<Section<UnrestData>> {
  const codes: Record<string, string> = { ...Object.fromEntries(COUNTRY_KEYS.map(k => [COUNTRY_ISO3[k], k])), ...Object.fromEntries(Object.entries(UNREST_EXTRA).map(([k, iso]) => [iso, k])) };
  const url = `https://api.imf.org/external/sdmx/3.0/data/dataflow/IMF.WHD/RSUI/+/${Object.keys(codes).join('+')}.*.M?c%5BTIME_PERIOD%5D=ge:2010-01`;
  const json = JSON.parse(await getText(url, 120000)) as {
    data: {
      structures: { dimensions: { series: { id: string; values: { id: string }[] }[]; observation: { values: { value: string }[] }[] } }[];
      dataSets: { series: Record<string, { observations: Record<string, [string]> }> }[];
    };
  };
  const dims = json.data.structures[0].dimensions;
  const countryDim = dims.series.find(d => d.id === 'COUNTRY')!;
  const indicatorDim = dims.series.find(d => d.id === 'INDICATOR')!;
  const ci = dims.series.indexOf(countryDim);
  const ii = dims.series.indexOf(indicatorDim);
  const periods = dims.observation[0].values.map(v => v.value.replace('-M', '-'));
  const series: Record<string, Series> = {};
  const events: Record<string, string[]> = {};
  for (const [key, s] of Object.entries(json.data.dataSets[0].series)) {
    const parts = key.split(':').map(Number);
    const iso = countryDim.values[parts[ci]]?.id;
    const indicator = indicatorDim.values[parts[ii]]?.id;
    const ck = codes[iso];
    if (!ck) continue;
    const obs = Object.entries(s.observations)
      .map(([pi, [v]]) => [periods[Number(pi)], Number(v)] as [string, number])
      .filter(([d, v]) => d && Number.isFinite(v))
      .sort((a, b) => a[0].localeCompare(b[0]));
    if (indicator === 'HEADLINE') {
      series[ck] = { label: COUNTRY_DISPLAY_NAMES[ck as CountryKey] ?? ck, points: obs.map(([d, v]) => [d, round(v, 0)]) };
    } else if (indicator === 'EVENT') {
      const flagged = obs.filter(([, v]) => v > 0).map(([d]) => d);
      if (flagged.length) events[ck] = flagged;
    }
  }
  if (!Object.keys(series).length) throw new Error('RSUI returned no headline series');
  return { asOf: lastDate(series), source: 'IMF Reported Social Unrest Index (Barrett and others, 2020)', data: { series, events } };
}

interface CoupData {
  byYear: { year: number; successful: number; failed: number }[];
  recent: { country: string; key?: CountryKey; date: string; successful: boolean }[];
  /** Every coup attempt since 1961 in one of the site's 47 countries. */
  featured: { country: string; key?: CountryKey; date: string; successful: boolean }[];
  version: string;
}

const NAME_TO_KEY: Record<string, CountryKey> = {
  ...Object.fromEntries(COUNTRY_KEYS.map(k => [COUNTRY_DISPLAY_NAMES[k].toLowerCase(), k])),
  turkey: 'Turkey',
  'united states of america': 'USA',
  'united states': 'USA',
  'united kingdom': 'UK',
  'south korea': 'SouthKorea',
  'korea, south': 'SouthKorea',
  'south africa': 'SouthAfrica',
  'saudi arabia': 'SaudiArabia',
  'united arab emirates': 'UAE',
};

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let q = false;
  for (const ch of line) {
    if (ch === '"') q = !q;
    else if (ch === ',' && !q) {
      out.push(cur);
      cur = '';
    } else cur += ch;
  }
  out.push(cur);
  return out.map(s => s.trim());
}

async function buildCoups(): Promise<Section<CoupData>> {
  const csv = await getText('https://www.globalcoups.com/downloads/coups-by-country.csv');
  const lines = csv.split(/\r?\n/).filter(Boolean);
  const head = parseCsvLine(lines[0]);
  const col = (n: string) => head.indexOf(n);
  const [cCountry, cYear, cMonth, cDay, cCoup, cVersion] = ['country', 'year', 'month', 'day', 'coup', 'version'].map(col);
  if ([cCountry, cYear, cCoup].some(i => i < 0)) throw new Error('unexpected coups CSV header');
  const byYear = new Map<number, { successful: number; failed: number }>();
  const all: CoupData['recent'] = [];
  let version = '';
  for (const line of lines.slice(1)) {
    const r = parseCsvLine(line);
    const year = Number(r[cYear]);
    const coup = Number(r[cCoup]);
    if (!Number.isInteger(year) || (coup !== 1 && coup !== 2)) continue;
    const y = byYear.get(year) ?? { successful: 0, failed: 0 };
    if (coup === 2) y.successful++;
    else y.failed++;
    byYear.set(year, y);
    version = r[cVersion] || version;
    const pad = (s: string | undefined) => (s && Number(s) > 0 ? s.padStart(2, '0') : '01');
    const country = r[cCountry];
    const key = NAME_TO_KEY[country.toLowerCase()];
    all.push({ country, ...(key ? { key } : {}), date: `${year}-${pad(r[cMonth])}-${pad(r[cDay])}`, successful: coup === 2 });
  }
  const years = Array.from(byYear.keys());
  const min = Math.min(...years);
  const max = Math.max(...years, Number(TODAY.slice(0, 4)));
  const series = [];
  for (let y = min; y <= max; y++) series.push({ year: y, ...(byYear.get(y) ?? { successful: 0, failed: 0 }) });
  const recent = all.filter(c => c.date >= '2010-01-01').sort((a, b) => b.date.localeCompare(a.date));
  const featured = all.filter(c => c.key && c.date >= '1961-01-01').sort((a, b) => a.date.localeCompare(b.date));
  return { asOf: recent[0]?.date ?? '', source: 'Powell and Thyne, Global Instances of Coups (globalcoups.com)', data: { byYear: series, recent, featured, version } };
}

/** Extracts the first file from a zip archive (stored or deflated). */
function unzipFirst(buf: Buffer): string {
  const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error('not a zip file');
  const cdOffset = buf.readUInt32LE(eocd + 16);
  if (buf.readUInt32LE(cdOffset) !== 0x02014b50) throw new Error('bad central directory');
  const method = buf.readUInt16LE(cdOffset + 10);
  const compSize = buf.readUInt32LE(cdOffset + 20);
  const localOffset = buf.readUInt32LE(cdOffset + 42);
  const nameLen = buf.readUInt16LE(localOffset + 26);
  const extraLen = buf.readUInt16LE(localOffset + 28);
  const start = localOffset + 30 + nameLen + extraLen;
  const data = buf.subarray(start, start + compSize);
  return (method === 0 ? data : inflateRawSync(data)).toString('utf8');
}

interface ConflictData {
  byYear: { year: number; deaths: number; byRegion: Record<string, number> }[];
  latest: { conflict: string; location: string; region: string; deaths: number }[];
  /** [year, deaths] since 2000 in conflicts each featured country is a main party to. */
  byCountry: Record<string, [number, number][]>;
  version: string;
}

async function ucdpZip(): Promise<{ csv: string; version: string }> {
  const year = Number(TODAY.slice(2, 4));
  for (const v of [`${year}1`, `${year - 1}1`, `${year - 2}1`]) {
    try {
      return { csv: unzipFirst(await getBuffer(`https://ucdp.uu.se/downloads/brd/ucdp-brd-conf-${v}-csv.zip`)), version: `${v.slice(0, 2)}.${v.slice(2)}` };
    } catch {
      /* try the previous release */
    }
  }
  throw new Error('no UCDP release found');
}

async function buildConflict(): Promise<Section<ConflictData>> {
  const { csv, version } = await ucdpZip();
  const lines = csv.split(/\r?\n/).filter(Boolean);
  const head = parseCsvLine(lines[0]);
  const [cYear, cDeaths, cRegion, cLoc, cA, cB] = ['year', 'bd_best', 'region', 'location_inc', 'side_a', 'side_b'].map(n => head.indexOf(n));
  if ([cYear, cDeaths, cRegion].some(i => i < 0)) throw new Error('unexpected UCDP header');
  const byYear = new Map<number, { deaths: number; byRegion: Record<string, number> }>();
  const rows: { year: number; deaths: number; region: string; location: string; conflict: string }[] = [];
  for (const line of lines.slice(1)) {
    const r = parseCsvLine(line);
    const year = Number(r[cYear]);
    const deaths = Number(r[cDeaths]);
    if (!Number.isInteger(year) || !Number.isFinite(deaths)) continue;
    const region = UCDP_REGIONS[(r[cRegion] ?? '').split(',')[0].trim()] ?? 'Other';
    const y = byYear.get(year) ?? { deaths: 0, byRegion: {} };
    y.deaths += deaths;
    y.byRegion[region] = (y.byRegion[region] ?? 0) + deaths;
    byYear.set(year, y);
    rows.push({ year, deaths, region, location: r[cLoc] ?? '', conflict: `${r[cA] ?? ''} vs ${r[cB] ?? ''}`.trim() });
  }
  const series = Array.from(byYear.entries()).sort((a, b) => a[0] - b[0]).map(([year, v]) => ({ year, ...v }));
  const lastYear = series[series.length - 1]?.year ?? 0;
  const latest = rows.filter(r => r.year === lastYear).sort((a, b) => b.deaths - a.deaths).slice(0, 10).map(({ year: _y, ...r }) => r);
  // Deaths in conflicts each featured country is a main party to (UCDP's
  // location_inc lists the governments with a primary claim in the dispute).
  // A conflict with several such countries counts in full for each.
  const byCountry: Record<string, [number, number][]> = {};
  for (const r of rows) {
    if (r.year < 2000) continue;
    const places = r.location.split(',').map(s => s.replace(/\(.*?\)/g, '').trim().toLowerCase());
    for (const p of places) {
      const key = NAME_TO_KEY[p];
      if (!key) continue;
      const list = (byCountry[key] ??= []);
      const hit = list.find(([y]) => y === r.year);
      if (hit) hit[1] += r.deaths;
      else list.push([r.year, r.deaths]);
    }
  }
  for (const list of Object.values(byCountry)) list.sort((a, b) => a[0] - b[0]);
  return { asOf: String(lastYear), source: `UCDP Battle-Related Deaths Dataset, version ${version}`, data: { byYear: series, latest, byCountry, version } };
}

async function main() {
  const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : {};
  const builders: [string, () => Promise<Section<unknown>>][] = [
    ['epu', buildEpu],
    ['yields', buildYields],
    ['food', buildFood],
    ['unrest', buildUnrest],
    ['coups', buildCoups],
    ['conflict', buildConflict],
  ];
  const out: Record<string, unknown> = { generatedAt: new Date().toISOString() };
  let failures = 0;
  for (const [name, build] of builders) {
    try {
      console.log(`Building ${name}...`);
      out[name] = await build();
    } catch (e) {
      failures++;
      console.warn(`  ${name} failed: ${(e as Error).message}${previous[name] ? ' (keeping previous data)' : ''}`);
      out[name] = previous[name] ?? null;
    }
  }
  if (failures === builders.length) process.exit(1);
  const { generatedAt: _prevAt, ...prevBody } = previous;
  const { generatedAt: _at, ...body } = out;
  if (JSON.stringify(prevBody) === JSON.stringify(body)) {
    console.log('No Domino data changes; domino.json left as is.');
    return;
  }
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(OUT, `${JSON.stringify(out)}\n`);
  const size = (Buffer.byteLength(JSON.stringify(out)) / 1024).toFixed(0);
  console.log(`Wrote ${OUT} (${size} KB, ${builders.length - failures}/${builders.length} sections fresh)`);
}

main();
