'use client';

import { useState } from 'react';
import type { AnomalyReading } from '../services/anomalyDetection';
import { getMetricByKey } from '../utils/metricCategories';
import { COUNTRY_DISPLAY_NAMES, type CountryKey } from '../utils/countryMappings';
import SocialShareMenu from './SocialShareMenu';
import { slugify } from '../lib/share';

interface Props {
  isDarkMode: boolean;
  anomalies: AnomalyReading[];
}

const TITLE = 'Unusual latest readings';

function formatValue(metric: string, value: number): string {
  const unit = getMetricByKey(metric)?.unit ?? '';
  return unit === '%' ? `${value.toFixed(1)}%` : value.toFixed(1);
}

// Banner listing the readings furthest from their own five-year average
// (|z| >= 2). Anomalies are computed from the snapshot on the server.
export default function AnomalyBanner({ isDarkMode, anomalies }: Props) {
  const [dismissed, setDismissed] = useState(false);

  if (dismissed || anomalies.length === 0) return null;

  return (
    <div
      id={slugify(TITLE)}
      className={`rounded-lg border px-4 py-3 mb-6 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 ${
        isDarkMode
          ? 'bg-amber-500/10 border-amber-500/30 text-amber-100'
          : 'bg-amber-50 border-amber-200 text-amber-900'
      }`}
      role="status"
    >
      <div className="min-w-0 sm:flex-1">
        <div className={`text-[11px] uppercase tracking-widest font-medium mb-1 ${isDarkMode ? 'text-amber-300' : 'text-amber-700'}`}>
          {TITLE}
        </div>
        <ul className="text-sm space-y-0.5">
          {anomalies.map(a => {
            const label = getMetricByKey(a.metric)?.label ?? a.metric;
            const country = COUNTRY_DISPLAY_NAMES[a.country as CountryKey] ?? a.country;
            const sigma = Math.abs(a.zScore).toFixed(1);
            return (
              <li key={`${a.country}-${a.metric}`}>
                • {country}: {label} was {formatValue(a.metric, a.latestValue)} in {a.latestYear},{' '}
                {sigma} standard deviations {a.direction} its five-year average of {formatValue(a.metric, a.meanFiveYear)}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="flex items-center gap-2 flex-wrap shrink-0">
        <SocialShareMenu title={TITLE} isDarkMode={isDarkMode} />
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss anomaly banner"
          className={`text-xs px-2 py-1 rounded border shrink-0 ${
            isDarkMode ? 'border-amber-500/40 hover:bg-amber-500/10' : 'border-amber-300 hover:bg-amber-100/60'
          }`}
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
