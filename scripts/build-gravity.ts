/**
 * Builds src/app/data/economicGravity.json: the GDP-weighted centre of the
 * world economy and regional GDP shares, from 1 CE to the latest year.
 *
 *   npm run data:gravity
 *
 * Sources
 * - 1, 1000, 1500, 1600, 1700: Maddison (2010) regional and country estimates,
 *   extracted once into scripts/data/maddison2010-benchmarks.csv.
 * - 1820-2022: Maddison Project Database 2023 (Bolt and van Zanden), via Our
 *   World in Data. Before 1950 not every country is reported, so each Maddison
 *   region's unreported remainder is placed at a representative point.
 * - 2023 onwards: each country's 2022 level carried forward with World Bank
 *   real GDP growth (NY.GDP.MKTP.KD.ZG).
 * - Locations: World Bank capital coordinates, with approximate population
 *   centres for the largest countries.
 *
 * The centre is the GDP-weighted mean of locations as unit vectors on a sphere,
 * projected back to the surface (the method used by Quah, 2011).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const OUT = join(process.cwd(), 'src', 'app', 'data', 'economicGravity.json');
const BENCHMARKS = join(process.cwd(), 'scripts', 'data', 'maddison2010-benchmarks.csv');
const MPD_URL = 'https://ourworldindata.org/grapher/gdp-maddison-project-database.csv?v=1&csvType=full&useColumnShortNames=true';
const WB = 'https://api.worldbank.org/v2';
const MIN_PRE1950_COVERAGE = 0.6;
const MIN_EXTENSION_COVERAGE = 0.8;
const NOMINAL_CODES = ['USA', 'CHN', 'DEU', 'JPN', 'IND', 'GBR', 'WLD'];

type LatLon = [number, number];
type Region = 'WE' | 'WO' | 'EE' | 'LA' | 'EA' | 'SSEA' | 'MENA' | 'SSA';
type Continent = 'Asia' | 'Europe' | 'Americas' | 'Africa' | 'Oceania';
const CONTINENTS: Continent[] = ['Asia', 'Europe', 'Americas', 'Africa', 'Oceania'];

// Approximate population centres for countries whose capital sits far from
// where their output is produced.
const LOCATION_OVERRIDES: Record<string, LatLon> = {
  USA: [37.4, -92.4], // US Census 2020 mean centre of population
  CHN: [32.0, 114.0],
  IND: [23.0, 79.0],
  BRA: [-18.0, -46.0],
  CAN: [45.5, -77.0],
  AUS: [-33.0, 146.0],
  RUS: [55.0, 45.0],
  OWID_USS: [54.0, 42.0],
  OWID_CZS: [50.08, 14.44],
  OWID_YGS: [44.82, 20.46],
  OWID_SDN: [15.5, 32.56],
  TWN: [25.03, 121.56],
  PSE: [31.9, 35.2],
};

// Where each region's unreported remainder is placed before 1950.
const REGION_POINTS: Record<Region, LatLon> = {
  WE: [48.5, 5.0],
  WO: [39.0, -90.0],
  EE: [50.0, 30.0],
  LA: [-10.0, -60.0],
  EA: [33.0, 112.0],
  SSEA: [18.0, 88.0],
  MENA: [30.0, 38.0],
  SSA: [5.0, 18.0],
};
const REGION_CONTINENT: Record<Region, Continent> = {
  WE: 'Europe', WO: 'Americas', EE: 'Europe', LA: 'Americas',
  EA: 'Asia', SSEA: 'Asia', MENA: 'Asia', SSA: 'Africa',
};

const EA = new Set(['CHN', 'JPN', 'KOR', 'PRK', 'TWN', 'HKG', 'MNG', 'MAC']);
const WO = new Set(['USA', 'CAN', 'AUS', 'NZL']);
const USSR_SUCCESSORS = ['RUS', 'UKR', 'BLR', 'MDA', 'EST', 'LVA', 'LTU', 'GEO', 'ARM', 'AZE', 'KAZ', 'UZB', 'TKM', 'KGZ', 'TJK'];
const CZS_SUCCESSORS = ['CZE', 'SVK'];
const YGS_SUCCESSORS = ['SRB', 'HRV', 'SVN', 'BIH', 'MKD', 'MNE', 'XKX'];
const SDN_SUCCESSORS = ['SDN', 'SSD'];
// Former states are used for their whole history, so their successors are dropped.
const SUCCESSORS: Record<string, string[]> = {
  OWID_USS: USSR_SUCCESSORS, OWID_CZS: CZS_SUCCESSORS, OWID_YGS: YGS_SUCCESSORS, OWID_SDN: SDN_SUCCESSORS,
};
const DROPPED = new Set(Object.values(SUCCESSORS).flat());
const EE = new Set(['ALB', 'BGR', 'POL', 'HUN', 'ROU', 'OWID_CZS', 'OWID_YGS', 'OWID_USS']);
const OCEANIA = new Set(['AUS', 'NZL', 'PNG', 'FJI', 'SLB', 'VUT', 'WSM', 'TON', 'KIR', 'FSM', 'MHL', 'PLW', 'NRU', 'TUV']);
const NORTH_AFRICA = new Set(['DZA', 'EGY', 'LBY', 'MAR', 'TUN', 'DJI']);

// World Bank region for economies the World Bank does not list.
const MISSING_WB_REGION: Record<string, string> = { TWN: 'EAS' };

interface WbCountry { iso3: string; name: string; region: string; capital: string; at: LatLon | null }

async function getJson<T>(url: string): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return (await res.json()) as T;
    } catch (err) {
      if (attempt >= 3) throw err;
      await new Promise(r => setTimeout(r, 2000 * attempt));
    }
  }
}

async function wbCountries(): Promise<Map<string, WbCountry>> {
  const [, list] = await getJson<[unknown, Array<{ id: string; name: string; region: { id: string }; capitalCity: string; latitude: string; longitude: string }>]>(
    `${WB}/country?format=json&per_page=400`,
  );
  const out = new Map<string, WbCountry>();
  for (const c of list) {
    if (c.region.id === 'NA') continue; // aggregates
    const lat = parseFloat(c.latitude), lon = parseFloat(c.longitude);
    out.set(c.id, {
      iso3: c.id, name: c.name, region: c.region.id, capital: c.capitalCity,
      at: Number.isFinite(lat) && Number.isFinite(lon) ? [lat, lon] : null,
    });
  }
  return out;
}

async function wbIndicator(code: string, from: number, to: number): Promise<Map<string, Map<number, number>>> {
  const [, rows] = await getJson<[unknown, Array<{ countryiso3code: string; date: string; value: number | null }> | null]>(
    `${WB}/country/all/indicator/${code}?format=json&per_page=20000&date=${from}:${to}`,
  );
  const out = new Map<string, Map<number, number>>();
  for (const r of rows ?? []) {
    if (r.value == null || !r.countryiso3code) continue;
    if (!out.has(r.countryiso3code)) out.set(r.countryiso3code, new Map());
    out.get(r.countryiso3code)!.set(Number(r.date), r.value);
  }
  return out;
}

function maddisonRegion(code: string, wb?: WbCountry): Region {
  if (WO.has(code)) return 'WO';
  if (EA.has(code)) return 'EA';
  if (EE.has(code)) return 'EE';
  if (code === 'OWID_SDN') return 'SSA';
  switch (wb?.region ?? MISSING_WB_REGION[code]) {
    case 'NAC': return 'WO';
    case 'LCN': return 'LA';
    case 'SAS': case 'EAS': return 'SSEA';
    case 'MEA': return 'MENA';
    case 'SSF': return 'SSA';
    case 'ECS': return code === 'TUR' || code === 'CYP' ? 'MENA' : 'WE';
    default: throw new Error(`No region for ${code}`);
  }
}

function continentOf(code: string, wb?: WbCountry): Continent {
  if (OCEANIA.has(code)) return 'Oceania';
  if (NORTH_AFRICA.has(code) || code === 'OWID_SDN') return 'Africa';
  if (code === 'OWID_USS' || EE.has(code)) return 'Europe';
  switch (wb?.region ?? MISSING_WB_REGION[code]) {
    case 'NAC': case 'LCN': return 'Americas';
    case 'SSF': return 'Africa';
    case 'ECS': return code === 'TUR' ? 'Asia' : 'Europe';
    case 'MEA': return code === 'MLT' ? 'Europe' : 'Asia';
    case 'EAS': case 'SAS': return 'Asia';
    default: throw new Error(`No continent for ${code}`);
  }
}

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

function centre(points: Array<{ at: LatLon; w: number }>): LatLon {
  let x = 0, y = 0, z = 0;
  for (const { at: [lat, lon], w } of points) {
    x += w * Math.cos(rad(lat)) * Math.cos(rad(lon));
    y += w * Math.cos(rad(lat)) * Math.sin(rad(lon));
    z += w * Math.sin(rad(lat));
  }
  return [Number(deg(Math.atan2(z, Math.hypot(x, y))).toFixed(2)), Number(deg(Math.atan2(y, x)).toFixed(2))];
}

function km(a: LatLon, b: LatLon): number {
  const dLat = rad(b[0] - a[0]), dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

function sharesOf(parts: Array<{ continent: Continent; w: number }>) {
  const total = parts.reduce((s, p) => s + p.w, 0);
  const out = Object.fromEntries(CONTINENTS.map(c => [c, 0])) as Record<Continent, number>;
  for (const p of parts) out[p.continent] += p.w;
  for (const c of CONTINENTS) out[c] = Number(((out[c] / total) * 100).toFixed(1));
  return out;
}

function parseCsv(text: string): string[][] {
  return text.trim().split(/\r?\n/).filter(l => !l.startsWith('#')).map(line => {
    const cells: string[] = [];
    let cur = '', quoted = false;
    for (const ch of line) {
      if (ch === '"') quoted = !quoted;
      else if (ch === ',' && !quoted) { cells.push(cur); cur = ''; }
      else cur += ch;
    }
    cells.push(cur);
    return cells;
  });
}

interface Point { year: number; lat: number; lon: number; coverage: number | null; nearest: { place: string; km: number } }
interface ShareRow { year: number; Asia: number; Europe: number; Americas: number; Africa: number; Oceania: number }

function nearestCapital(at: LatLon, countries: Map<string, WbCountry>) {
  let best = { place: '', km: Infinity };
  for (const c of countries.values()) {
    if (!c.at || !c.capital) continue;
    const d = km(at, c.at);
    if (d < best.km) best = { place: `${c.capital}, ${c.name}`, km: d };
  }
  return { place: best.place, km: Math.round(best.km) };
}

function benchmarkYears(countries: Map<string, WbCountry>, locate: (code: string) => LatLon) {
  const rows = parseCsv(readFileSync(BENCHMARKS, 'utf8'));
  const years = [1, 1000, 1500, 1600, 1700];
  const byLabel = new Map(rows.slice(1).map(r => [r[0], r.slice(1).map(v => (v === '' ? 0 : Number(v)))]));
  const v = (label: string, i: number) => {
    const row = byLabel.get(label);
    if (!row) throw new Error(`Benchmark row missing: ${label}`);
    return row[i];
  };
  const COUNTRY_ROWS: Record<string, string> = {
    Austria: 'AUT', Belgium: 'BEL', Denmark: 'DNK', Finland: 'FIN', France: 'FRA', Germany: 'DEU', Italy: 'ITA',
    Netherlands: 'NLD', Norway: 'NOR', Sweden: 'SWE', Switzerland: 'CHE', 'United Kingdom': 'GBR', Ireland: 'IRL',
    Greece: 'GRC', Portugal: 'PRT', Spain: 'ESP', Australia: 'AUS', 'New Zealand': 'NZL', Canada: 'CAN',
    'United States': 'USA', Brazil: 'BRA', Mexico: 'MEX', China: 'CHN', India: 'IND',
    'Indonesia (including Timor until 1999)': 'IDN', Japan: 'JPN', 'South Korea': 'KOR', 'North Korea': 'PRK',
    Iran: 'IRN', Iraq: 'IRQ', Turkey: 'TUR', Algeria: 'DZA', Egypt: 'EGY', Libya: 'LBY', Morocco: 'MAR', Tunisia: 'TUN',
  };
  const points: Point[] = [];
  const shares: ShareRow[] = [];
  years.forEach((year, i) => {
    const sum = (labels: string[]) => labels.reduce((s, l) => s + v(l, i), 0);
    const parts: Array<{ at: LatLon; w: number }> = Object.entries(COUNTRY_ROWS)
      .map(([label, iso]) => ({ at: locate(iso), w: v(label, i) }));
    const westAsia = v('Total 15 West Asian countries', i);
    parts.push(
      { at: REGION_POINTS.WE, w: v('Total 14 small west European countries', i) },
      { at: [48.0, 21.0], w: v('Total 7 East European Countries', i) },
      { at: LOCATION_OVERRIDES.OWID_USS, w: v('Total Former USSR', i) },
      { at: [-12.0, -72.0], w: v('Total Latin America', i) - sum(['Brazil', 'Mexico']) },
      { at: [32.0, 40.0], w: westAsia - sum(['Iran', 'Iraq', 'Turkey']) },
      { at: [14.0, 102.0], w: v('Total Asia', i) - westAsia - sum(['China', 'India', 'Japan', 'Indonesia (including Timor until 1999)', 'South Korea', 'North Korea']) },
      { at: [8.0, 15.0], w: v('Total Africa', i) - sum(['Algeria', 'Egypt', 'Libya', 'Morocco', 'Tunisia']) },
    );
    const total = parts.reduce((s, p) => s + p.w, 0);
    const world = v('World Total', i);
    if (parts.some(p => p.w < 0) || Math.abs(total - world) / world > 0.01) {
      throw new Error(`Benchmark ${year}: parts ${total} do not match world ${world}`);
    }
    const at = centre(parts);
    points.push({ year, lat: at[0], lon: at[1], coverage: 1, nearest: nearestCapital(at, countries) });
    shares.push({
      year,
      ...sharesOf([
        { continent: 'Asia', w: v('Total Asia', i) },
        { continent: 'Europe', w: sum(['Total 30 Western Europe', 'Total 7 East European Countries', 'Total Former USSR']) },
        { continent: 'Americas', w: sum(['United States', 'Canada', 'Total Latin America']) },
        { continent: 'Oceania', w: sum(['Australia', 'New Zealand']) },
        { continent: 'Africa', w: v('Total Africa', i) },
      ]),
    });
  });
  return { points, shares };
}

async function main() {
  console.log('Fetching World Bank country list...');
  const countries = await wbCountries();
  const locate = (code: string): LatLon => {
    const at = LOCATION_OVERRIDES[code] ?? countries.get(code)?.at;
    if (!at) throw new Error(`No location for ${code}`);
    return at;
  };

  const bench = benchmarkYears(countries, locate);

  console.log('Fetching Maddison Project Database 2023...');
  const csv = await (await fetch(MPD_URL)).text();
  const gdp = new Map<number, Map<string, number>>();
  const regionTotals = new Map<number, Map<Region, number>>();
  const worldTotal = new Map<number, number>();
  // Weights for carrying former states forward with their successors' growth.
  const successors2022 = new Map<string, number>();
  const REGION_CODES: Record<string, Region> = {
    MADDISON_WE: 'WE', MADDISON_WO: 'WO', MADDISON_EE: 'EE', MADDISON_LA: 'LA',
    MADDISON_EA: 'EA', MADDISON_SSEA: 'SSEA', MADDISON_MENA: 'MENA', MADDISON_SSA: 'SSA',
  };
  for (const [, code, yearStr, value] of parseCsv(csv).slice(1)) {
    const year = Number(yearStr), v = Number(value);
    if (!Number.isFinite(v) || year < 1820) continue;
    if (code === 'OWID_WRL') { worldTotal.set(year, v); continue; }
    if (REGION_CODES[code]) {
      if (!regionTotals.has(year)) regionTotals.set(year, new Map());
      regionTotals.get(year)!.set(REGION_CODES[code], v);
      continue;
    }
    if (!code) continue;
    if (DROPPED.has(code)) {
      if (year === 2022) successors2022.set(code, v);
      continue;
    }
    if (!gdp.has(year)) gdp.set(year, new Map());
    gdp.get(year)!.set(code, v);
  }

  // Some benchmark years lack a regional total (Sub-Saharan Africa 1850-1940,
  // MENA 1850-1920). Each is estimated from its share of the world total,
  // interpolated between the nearest years that report it. The world total
  // minus the known regions is not used: it also absorbs other discrepancies
  // and overstates the missing regions by up to three times.
  const estimatedRegions = new Map<number, Region[]>();
  for (const [year, totals] of regionTotals) {
    const world = worldTotal.get(year);
    if (!world) continue;
    const missing = (Object.keys(REGION_POINTS) as Region[]).filter(r => !totals.has(r));
    if (missing.length === 0) continue;
    const share = (region: Region) => {
      const known = [...regionTotals]
        .filter(([y, t]) => t.has(region) && worldTotal.has(y))
        .map(([y, t]) => [y, t.get(region)! / worldTotal.get(y)!] as const)
        .sort((a, b) => a[0] - b[0]);
      const before = [...known].reverse().find(([y]) => y < year);
      const after = known.find(([y]) => y > year);
      if (!before || !after) throw new Error(`Cannot interpolate ${region} for ${year}`);
      return before[1] + ((after[1] - before[1]) * (year - before[0])) / (after[0] - before[0]);
    };
    for (const r of missing) totals.set(r, share(r) * world);
    estimatedRegions.set(year, missing);
  }

  const modernYears = [...gdp.keys()].filter(y => y >= 1950 || regionTotals.has(y)).sort((a, b) => a - b);
  const points: Point[] = [];
  const shares: ShareRow[] = [];
  const lastLevels = new Map<string, number>();

  for (const year of modernYears) {
    const levels = gdp.get(year)!;
    const parts: Array<{ at: LatLon; w: number; continent: Continent }> = [];
    const covered = new Map<Region, number>();
    for (const [code, v] of levels) {
      const wb = countries.get(code);
      parts.push({ at: locate(code), w: v, continent: continentOf(code, wb) });
      const region = maddisonRegion(code, wb);
      covered.set(region, (covered.get(region) ?? 0) + v);
    }
    let coverage: number | null = null;
    const totals = regionTotals.get(year);
    if (year < 1950) {
      if (!totals) continue;
      for (const [region, total] of totals) {
        const rest = total - (covered.get(region) ?? 0);
        if (rest > 0) parts.push({ at: REGION_POINTS[region], w: rest, continent: REGION_CONTINENT[region] });
      }
      const countrySum = [...levels.values()].reduce((s, v) => s + v, 0);
      coverage = countrySum / (worldTotal.get(year) ?? countrySum);
      if (coverage < MIN_PRE1950_COVERAGE) throw new Error(`${year}: country coverage ${coverage.toFixed(2)} too low`);
    } else if (worldTotal.has(year)) {
      coverage = Math.min(1, [...levels.values()].reduce((s, v) => s + v, 0) / worldTotal.get(year)!);
    }
    const at = centre(parts);
    points.push({ year, lat: at[0], lon: at[1], coverage: coverage == null ? null : Number(coverage.toFixed(3)), nearest: nearestCapital(at, countries) });
    shares.push({ year, ...sharesOf(parts) });
    if (year === 2022) for (const [code, v] of levels) lastLevels.set(code, v);
  }
  if (lastLevels.size === 0) throw new Error('Maddison 2022 levels missing');

  console.log('Extending past 2022 with World Bank real GDP growth...');
  const thisYear = new Date().getUTCFullYear();
  const growth = await wbIndicator('NY.GDP.MKTP.KD.ZG', 2023, thisYear);
  const growthFor = (code: string, year: number): number | undefined => {
    const direct = growth.get(code)?.get(year);
    if (direct !== undefined) return direct;
    const parts = SUCCESSORS[code];
    if (!parts) return undefined;
    let w = 0, g = 0;
    for (const p of parts) {
      const pg = growth.get(p)?.get(year);
      const base = successors2022.get(p) ?? 0;
      if (pg === undefined || !base) continue;
      w += base; g += base * pg;
    }
    return w ? g / w : undefined;
  };

  let levels = new Map(lastLevels);
  let extendedThrough = 2022;
  for (let year = 2023; year <= thisYear; year++) {
    const total = [...levels.values()].reduce((s, v) => s + v, 0);
    let reported = 0, weighted = 0;
    const g = new Map<string, number>();
    for (const [code, v] of levels) {
      const r = growthFor(code, year);
      if (r === undefined) continue;
      g.set(code, r); reported += v; weighted += v * r;
    }
    if (reported / total < MIN_EXTENSION_COVERAGE) break;
    const imputed = weighted / reported;
    const next = new Map<string, number>();
    for (const [code, v] of levels) next.set(code, v * (1 + (g.get(code) ?? imputed) / 100));
    levels = next;
    const parts = [...levels].map(([code, v]) => ({ at: locate(code), w: v, continent: continentOf(code, countries.get(code)) }));
    const at = centre(parts);
    points.push({ year, lat: at[0], lon: at[1], coverage: Number((reported / total).toFixed(3)), nearest: nearestCapital(at, countries) });
    shares.push({ year, ...sharesOf(parts) });
    extendedThrough = year;
    console.log(`  ${year}: growth reported for ${(reported / total * 100).toFixed(1)}% of GDP`);
  }

  console.log('Fetching latest nominal GDP...');
  const nominal = await wbIndicator('NY.GDP.MKTP.CD', thisYear - 4, thisYear);
  const nominalYear = Math.max(...[...(nominal.get('WLD')?.keys() ?? [])].filter(y => NOMINAL_CODES.every(c => nominal.get(c)?.has(y))));
  if (!Number.isFinite(nominalYear)) throw new Error('No common year for nominal GDP');
  const nominalGdp = Object.fromEntries(NOMINAL_CODES.map(c => [c, Math.round(nominal.get(c)!.get(nominalYear)! / 1e9)]));

  const allPoints = [...bench.points, ...points];
  const allShares = [...bench.shares, ...shares];
  for (const s of allShares) {
    const sum = CONTINENTS.reduce((t, c) => t + s[c], 0);
    if (Math.abs(sum - 100) > 0.5) throw new Error(`${s.year}: shares sum to ${sum}`);
  }

  const out = {
    generatedAt: new Date().toISOString(),
    sources: {
      benchmarks: 'Maddison (2010), Historical Statistics of the World Economy: 1-2008 AD, 1990 international dollars',
      modern: 'Maddison Project Database 2023 (Bolt and van Zanden), 2011 international dollars, via Our World in Data',
      extension: `World Bank real GDP growth (NY.GDP.MKTP.KD.ZG), 2023-${extendedThrough}`,
      nominal: `World Bank GDP in current US dollars (NY.GDP.MKTP.CD), ${nominalYear}`,
    },
    extendedThrough,
    estimatedRegionTotals: Object.fromEntries(estimatedRegions),
    centroid: allPoints,
    shares: allShares,
    latest: { nominalYear, nominalGdpBillionUsd: nominalGdp },
  };
  writeFileSync(OUT, JSON.stringify(out, null, 1) + '\n');

  const show = (y: number) => allPoints.find(p => p.year === y);
  for (const y of [1, 1000, 1500, 1700, 1820, 1870, 1913, 1950, 1980, 2000, 2022, extendedThrough]) {
    const p = show(y);
    if (p) console.log(`  ${y}: ${p.lat}, ${p.lon} (nearest ${p.nearest.place}, ${p.nearest.km} km)`);
  }
  console.log(`Wrote ${OUT}: ${allPoints.length} points, through ${extendedThrough}; nominal GDP ${nominalYear}`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
