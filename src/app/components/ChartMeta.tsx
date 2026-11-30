'use client';

// Small "last updated + source" stamp rendered under any chart to make
// data provenance one glance away. Reads the source entry directly from
// data/dataProvenance.ts. Live series show when the daily data snapshot was
// refreshed; curated ones show the date they were last checked.

import { DATA_SOURCES } from '../data/dataProvenance';
import { formatRefreshDate } from '../lib/snapshotMeta';
import snapshotMeta from '../../../public/data/snapshots/meta.json';

interface Props {
  sourceId: string;
  isDarkMode?: boolean;
  updatedAt?: string; // Optional override, otherwise reads from registry.
  className?: string;
}

function stampLabel(iso: string): string {
  if (iso === 'live') return `Data refreshed ${formatRefreshDate(snapshotMeta.generatedAt)}`;
  const parsed = Date.parse(iso);
  if (Number.isNaN(parsed)) return `Last updated ${iso}`;
  return `Last updated ${formatRefreshDate(iso)}`;
}

export default function ChartMeta({ sourceId, isDarkMode, updatedAt, className = '' }: Props) {
  const entry = DATA_SOURCES.find(s => s.id === sourceId);
  if (!entry) return null;

  const stamp = updatedAt ?? entry.lastUpdated;

  const muted = isDarkMode ? 'text-gray-500' : 'text-gray-500';
  const provLink = isDarkMode ? 'text-gray-400 hover:text-white' : 'text-gray-600 hover:text-gray-900';

  return (
    <div className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] leading-snug ${muted} ${className}`}>
      <span className="whitespace-nowrap">{stampLabel(stamp)}</span>
      <span aria-hidden>·</span>
      <a href="/data-sources" className={`whitespace-nowrap underline underline-offset-2 py-2 -my-2 sm:py-0 sm:my-0 ${provLink}`} title={`Source: ${entry.provider}`}>
        source: {entry.provider}
      </a>
    </div>
  );
}
