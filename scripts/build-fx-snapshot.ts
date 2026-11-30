/**
 * Builds public/data/snapshots/fx-daily.json: five years of daily exchange
 * rates for the Historical Rates and Currency Strength charts on
 * /currency-hierarchy.
 *
 *   npx tsx scripts/build-fx-snapshot.ts
 *
 * Source: Federal Reserve H.10 noon buying rates in New York, via FRED. The
 * three crosses (EUR/GBP, EUR/JPY, GBP/JPY) are derived from the dollar rates
 * on the same day. The file is left untouched if any dollar series comes back
 * short, so a bad FRED day never replaces good data.
 */
import fs from 'fs';
import path from 'path';
import { fetchFredObservations } from '../src/server/upstream/fred';

const OUT_FILE = path.join(process.cwd(), 'public', 'data', 'snapshots', 'fx-daily.json');
const YEARS = 5;
const MIN_POINTS = 200;

// Pair label -> FRED series quoted the same way (units of quote currency per base).
const DOLLAR_PAIRS: Record<string, string> = {
  'EUR/USD': 'DEXUSEU',
  'GBP/USD': 'DEXUSUK',
  'USD/JPY': 'DEXJPUS',
  'USD/CHF': 'DEXSZUS',
  'AUD/USD': 'DEXUSAL',
  'USD/CAD': 'DEXCAUS',
  'NZD/USD': 'DEXUSNZ',
};

interface FredResponse {
  observations?: { date: string; value: string }[];
}

const round = (value: number, pair: string) => Number(value.toFixed(pair.endsWith('JPY') ? 3 : 5));

async function main() {
  const end = new Date();
  const start = new Date(end);
  start.setFullYear(start.getFullYear() - YEARS);
  const iso = (d: Date) => d.toISOString().slice(0, 10);

  const byPair: Record<string, Map<string, number>> = {};
  for (const [pair, seriesId] of Object.entries(DOLLAR_PAIRS)) {
    const json = (await fetchFredObservations({
      seriesId,
      observationStart: iso(start),
      observationEnd: iso(end),
    })) as FredResponse;
    const points = new Map<string, number>();
    for (const obs of json.observations ?? []) {
      const value = Number(obs.value);
      if (obs.value !== '.' && Number.isFinite(value) && value > 0) points.set(obs.date, value);
    }
    if (points.size < MIN_POINTS) {
      process.stderr.write(`${seriesId} returned only ${points.size} points; fx-daily.json not written.\n`);
      process.exit(1);
    }
    byPair[pair] = points;
  }

  const dates = [...new Set(Object.values(byPair).flatMap(m => [...m.keys()]))].sort();
  const pairs: Record<string, (number | null)[]> = {};
  for (const [pair, points] of Object.entries(byPair)) {
    pairs[pair] = dates.map(d => (points.has(d) ? round(points.get(d)!, pair) : null));
  }
  const cross = (pair: string, f: (d: string) => number | undefined) => {
    pairs[pair] = dates.map(d => {
      const v = f(d);
      return v === undefined || !Number.isFinite(v) ? null : round(v, pair);
    });
  };
  const eu = byPair['EUR/USD'], gu = byPair['GBP/USD'], uj = byPair['USD/JPY'];
  cross('EUR/GBP', d => (eu.has(d) && gu.has(d) ? eu.get(d)! / gu.get(d)! : undefined));
  cross('EUR/JPY', d => (eu.has(d) && uj.has(d) ? eu.get(d)! * uj.get(d)! : undefined));
  cross('GBP/JPY', d => (gu.has(d) && uj.has(d) ? gu.get(d)! * uj.get(d)! : undefined));

  const out = {
    source: 'Federal Reserve H.10 via FRED; EUR/GBP, EUR/JPY and GBP/JPY derived from the dollar rates',
    generatedAt: new Date().toISOString(),
    dates,
    pairs,
  };
  const serialized = JSON.stringify(out);
  const previous = fs.existsSync(OUT_FILE) ? JSON.parse(fs.readFileSync(OUT_FILE, 'utf8')) : null;
  if (previous && JSON.stringify(previous.dates) === JSON.stringify(dates) && JSON.stringify(previous.pairs) === JSON.stringify(pairs)) {
    process.stdout.write('No FX changes; fx-daily.json left as is.\n');
    return;
  }
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, serialized);
  process.stdout.write(`Wrote ${path.relative(process.cwd(), OUT_FILE)}: ${dates.length} days to ${dates[dates.length - 1]} (${(serialized.length / 1024).toFixed(0)} KB)\n`);
}

main().catch(err => {
  process.stderr.write(`FX snapshot failed: ${err?.stack ?? err}\n`);
  process.exit(1);
});
