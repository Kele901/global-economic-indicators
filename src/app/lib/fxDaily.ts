'use client';

import { useEffect, useState } from 'react';
import type { HistoricalRate } from '../data/currencyHierarchyData';

// Daily exchange rates published by scripts/build-fx-snapshot.ts.
export const FX_DAILY_URL = '/data/snapshots/fx-daily.json';

interface FxDailyFile {
  source: string;
  generatedAt: string;
  dates: string[];
  pairs: Record<string, (number | null)[]>;
}

export interface FxDaily {
  source: string;
  asOf: string;
  pairs: Record<string, HistoricalRate[]>;
}

let request: Promise<FxDaily> | null = null;

function loadFxDaily(): Promise<FxDaily> {
  request ??= fetch(FX_DAILY_URL)
    .then(res => {
      if (!res.ok) throw new Error(`FX snapshot HTTP ${res.status}`);
      return res.json() as Promise<FxDailyFile>;
    })
    .then(file => {
      const pairs: Record<string, HistoricalRate[]> = {};
      for (const [pair, values] of Object.entries(file.pairs)) {
        pairs[pair] = file.dates.flatMap((date, i) => (values[i] == null ? [] : [{ date, rate: values[i] as number }]));
      }
      return { source: file.source, asOf: file.dates[file.dates.length - 1], pairs };
    })
    .catch(err => {
      request = null;
      throw err;
    });
  return request;
}

/** Daily rates by pair ('EUR/USD', 'USD/JPY', ...), or null while loading or on failure. */
export function useFxDaily(): { data: FxDaily | null; error: boolean } {
  const [data, setData] = useState<FxDaily | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    loadFxDaily().then(
      d => live && setData(d),
      () => live && setError(true),
    );
    return () => {
      live = false;
    };
  }, []);
  return { data, error };
}
