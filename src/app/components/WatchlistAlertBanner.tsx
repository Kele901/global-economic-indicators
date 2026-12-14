'use client';

// Homepage summary of triggered watchlist alerts. Only loads data when the
// reader has alerts set, and never records a visit: that is the Watchlist
// page's job, so "new since your last visit" stays accurate there.

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useWatchlist } from '../hooks/useWatchlist';
import { useWatchlistReadings } from '../hooks/useWatchlistReadings';
import { isTriggered, latestOf, newlyTriggered } from '../utils/watchlist';
import { announceTriggers, readWatchState } from '../lib/watchlistState';

export default function WatchlistAlertBanner() {
  const { items, loaded } = useWatchlist();
  const withAlerts = useMemo(() => items.filter(i => i.threshold), [items]);
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    if (!loaded || withAlerts.length === 0) return;
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(() => setIdle(true));
    else window.setTimeout(() => setIdle(true), 1500);
  }, [loaded, withAlerts.length]);

  const { readings, loading } = useWatchlistReadings(withAlerts, idle);

  const triggered = useMemo(
    () => withAlerts.filter(i => isTriggered(i, latestOf(readings[i.id])?.value ?? null)).map(i => i.id),
    [withAlerts, readings],
  );
  const [fresh, setFresh] = useState(0);
  const announced = useRef(false);

  useEffect(() => {
    if (!idle || loading || triggered.length === 0 || announced.current) return;
    announced.current = true;
    setFresh(newlyTriggered(triggered, readWatchState()).length);
    const values: Record<string, number> = {};
    for (const id of triggered) {
      const v = latestOf(readings[id])?.value;
      if (v !== undefined) values[id] = v;
    }
    announceTriggers(withAlerts, triggered, values);
  }, [idle, loading, triggered, readings, withAlerts]);

  if (!idle || loading || triggered.length === 0) return null;

  return (
    <div
      role="region"
      aria-label="Watchlist alerts"
      className="max-w-7xl mx-auto mb-4 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-900/20 px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3"
    >
      <p className="flex-1 text-sm text-gray-800 dark:text-gray-200">
        <span className="font-semibold">
          {triggered.length} watchlist alert{triggered.length === 1 ? '' : 's'} triggered
        </span>
        {fresh > 0 && <>, {fresh} new since your last visit</>}.
      </p>
      <Link
        href="/watchlist"
        className="self-start sm:self-auto text-xs font-semibold px-3 py-2.5 sm:py-1.5 rounded-md bg-red-600 text-white hover:bg-red-700 transition-colors shrink-0"
      >
        Open watchlist →
      </Link>
    </div>
  );
}
