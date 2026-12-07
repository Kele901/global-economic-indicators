'use client';

import { useEffect, useState } from 'react';
import type { CountryKey } from '../utils/countryMappings';

// Monthly measures behind the Domino Ledger, published by scripts/build-domino.ts.
export const DOMINO_SNAPSHOT_URL = '/data/snapshots/domino.json';

/** [YYYY-MM, value] */
export type MonthPoint = [string, number];

export interface MonthSeries {
  label: string;
  points: MonthPoint[];
}

export interface SnapshotSection<T> {
  asOf: string;
  source: string;
  data: T;
}

export interface CoupRecord {
  country: string;
  key?: CountryKey;
  date: string;
  successful: boolean;
}

export interface DominoSnapshot {
  generatedAt: string;
  epu: SnapshotSection<Record<string, MonthSeries>> | null;
  yields: SnapshotSection<Record<string, MonthSeries>> | null;
  food: SnapshotSection<Record<'food' | 'cereals' | 'oils' | 'wheat' | 'brent', MonthSeries | undefined>> | null;
  unrest: SnapshotSection<{ series: Record<string, MonthSeries>; events: Record<string, string[]> }> | null;
  coups: SnapshotSection<{
    byYear: { year: number; successful: number; failed: number }[];
    recent: CoupRecord[];
    featured: CoupRecord[];
    version: string;
  }> | null;
  conflict: SnapshotSection<{
    byYear: { year: number; deaths: number; byRegion: Record<string, number> }[];
    latest: { deaths: number; region: string; location: string; conflict: string }[];
    /** [year, deaths] since 2000 in conflicts each featured country is a main party to. */
    byCountry: Record<string, [number, number][]>;
    version: string;
  }> | null;
}

let request: Promise<DominoSnapshot> | null = null;

export function loadDominoSnapshot(): Promise<DominoSnapshot> {
  request ??= fetch(DOMINO_SNAPSHOT_URL)
    .then(res => {
      if (!res.ok) throw new Error(`Domino snapshot HTTP ${res.status}`);
      return res.json() as Promise<DominoSnapshot>;
    })
    .catch(err => {
      request = null;
      throw err;
    });
  return request;
}

/** The Domino snapshot, or null while loading or on failure. */
export function useDominoSnapshot(): { data: DominoSnapshot | null; error: boolean } {
  const [data, setData] = useState<DominoSnapshot | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    loadDominoSnapshot().then(
      d => live && setData(d),
      () => live && setError(true),
    );
    return () => {
      live = false;
    };
  }, []);
  return { data, error };
}

/** Average of a monthly series over a calendar year, when at least six months exist. */
export function annualMean(series: MonthSeries | undefined, year: number): number | null {
  if (!series) return null;
  const vals = series.points.filter(([d]) => d.startsWith(`${year}-`)).map(([, v]) => v);
  return vals.length >= 6 ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

/** Latest point of a monthly series. */
export function latestPoint(series: MonthSeries | undefined): MonthPoint | null {
  return series?.points.length ? series.points[series.points.length - 1] : null;
}
