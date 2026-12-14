'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchGlobalData, type CountryData } from '../services/worldbank';
import { loadDominoSnapshot, type DominoSnapshot, type MonthSeries } from '../lib/dominoSnapshot';
import { sourceOf, type Reading, type WatchlistItem } from '../utils/watchlist';

const EURO_AREA = ['Germany', 'France', 'Italy', 'Spain', 'Netherlands', 'Portugal', 'Belgium', 'Greece', 'Finland', 'Ireland'];

const CURRENCY_COUNTRIES: Record<string, string[]> = {
  USD: ['USA'], EUR: EURO_AREA, JPY: ['Japan'], GBP: ['UK'], CHF: ['Switzerland'], CAD: ['Canada'],
  AUD: ['Australia'], CNY: ['China'], SEK: ['Sweden'], NOK: ['Norway'], INR: ['India'], BRL: ['Brazil'],
  MXN: ['Mexico'], ZAR: ['SouthAfrica'], TRY: ['Turkey'], PLN: ['Poland'], KRW: ['SouthKorea'],
};

interface PolicyRate {
  currency: string;
  rate: number;
  previousRate: number;
  lastUpdated: string;
}

let ratesRequest: Promise<PolicyRate[]> | null = null;
function loadPolicyRates(): Promise<PolicyRate[]> {
  ratesRequest ??= fetch('/api/central-bank-rates')
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json() as Promise<{ rates: PolicyRate[] }>;
    })
    .then(d => d.rates ?? [])
    .catch(err => {
      ratesRequest = null;
      throw err;
    });
  return ratesRequest;
}

function annualHistory(series: CountryData[] | undefined, country: string): [string, number][] {
  if (!series) return [];
  const out: [string, number][] = [];
  for (const row of series) {
    const raw = row[country];
    if (raw === null || raw === undefined || raw === '') continue;
    const v = Number(raw);
    if (Number.isFinite(v)) out.push([String(row.year), v]);
  }
  return out.sort((a, b) => Number(a[0]) - Number(b[0]));
}

const monthly = (s: MonthSeries | undefined): [string, number][] => (s ? s.points.map(([p, v]) => [p, v]) : []);

function monthlyReading(item: WatchlistItem, snap: DominoSnapshot | null, rates: PolicyRate[] | null): Reading | undefined {
  switch (item.metric) {
    case 'bondYield10y':
      return snap ? { history: monthly(snap.yields?.data[item.country]) } : undefined;
    case 'policyUncertainty':
      return snap ? { history: monthly(snap.epu?.data[item.country]) } : undefined;
    case 'unrestIndex':
      return snap ? { history: monthly(snap.unrest?.data.series[item.country]) } : undefined;
    case 'policyRate': {
      if (!rates) return undefined;
      const r = rates.find(x => CURRENCY_COUNTRIES[x.currency]?.includes(item.country));
      if (!r) return { history: [] };
      return {
        history: [[r.lastUpdated.slice(0, 7), r.rate]],
        previous: r.previousRate !== r.rate ? { period: 'previous decision', value: r.previousRate } : undefined,
      };
    }
    default:
      return { history: [] };
  }
}

/** Latest readings for every watchlist item. Only the sources the list needs are fetched. */
export function useWatchlistReadings(items: WatchlistItem[], enabled = true) {
  const [annual, setAnnual] = useState<Record<string, CountryData[]> | null>(null);
  const [snap, setSnap] = useState<DominoSnapshot | null>(null);
  const [rates, setRates] = useState<PolicyRate[] | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  const needsAnnual = items.some(i => sourceOf(i) === 'annual');
  const needsSnap = items.some(i => sourceOf(i) === 'monthly' && i.metric !== 'policyRate');
  const needsRates = items.some(i => sourceOf(i) === 'monthly' && i.metric === 'policyRate');

  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const fail = () => live && setError(true);
    if (needsAnnual && !annual) {
      fetchGlobalData()
        .then(d => live && setAnnual(d as unknown as Record<string, CountryData[]>))
        .catch(fail);
    }
    if (needsSnap && !snap) loadDominoSnapshot().then(d => live && setSnap(d)).catch(fail);
    if (needsRates && !rates) loadPolicyRates().then(d => live && setRates(d)).catch(fail);
    return () => {
      live = false;
    };
  }, [enabled, needsAnnual, needsSnap, needsRates, annual, snap, rates, attempt]);

  const loading = enabled && ((needsAnnual && !annual) || (needsSnap && !snap) || (needsRates && !rates)) && !error;

  const readings = useMemo(() => {
    const out: Record<string, Reading | undefined> = {};
    for (const item of items) {
      out[item.id] = sourceOf(item) === 'monthly'
        ? monthlyReading(item, snap, rates)
        : annual
          ? { history: annualHistory(annual[item.metric], item.country) }
          : undefined;
    }
    return out;
  }, [items, annual, snap, rates]);

  const retry = useCallback(() => {
    setError(false);
    setAttempt(a => a + 1);
  }, []);

  return { readings, loading, error, retry };
}
