import type { Metadata } from 'next';
import Link from 'next/link';
import { METRIC_GROUPS, ALL_DASHBOARD_METRICS } from '../data/dashboardMetrics';
import { getSnapshotMeta } from '../../server/snapshot';
import { describeSnapshot } from '../lib/snapshotMeta';
import { withOgImage } from '../lib/og';
import { COUNTRY_KEYS } from '../utils/countryMappings';

export const metadata: Metadata = withOgImage('/indicators', {
  title: 'All indicators by topic | Global Economic Indicators',
  description: `Every chart on the site grouped into ${METRIC_GROUPS.length} topics: ${ALL_DASHBOARD_METRICS.length} indicators for ${COUNTRY_KEYS.length} economies, from interest rates and inflation to governance and health.`,
  alternates: { canonical: '/indicators' },
});

export default function IndicatorsIndexPage() {
  const meta = getSnapshotMeta();
  return (
    <main className="min-h-screen p-4">
      <div className="w-full max-w-4xl mx-auto p-3 sm:p-4">
        <h1 className="text-xl sm:text-2xl font-bold mb-2">All indicators by topic</h1>
        <p className="text-sm sm:text-base text-gray-700 dark:text-gray-200 mb-1">
          {ALL_DASHBOARD_METRICS.length} indicators for {COUNTRY_KEYS.length} economies, grouped into {METRIC_GROUPS.length}{' '}
          topics. Each topic page charts every country you select and explains what the measure captures.
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mb-6">{describeSnapshot(meta)}.</p>
        <div className="space-y-4">
          {METRIC_GROUPS.map(group => (
            <section key={group.slug} className="rounded-lg border border-gray-200 dark:border-gray-700 p-4">
              <h2 className="text-lg font-semibold mb-1">
                <Link href={`/indicators/${group.slug}`} className="text-blue-700 dark:text-blue-400 hover:underline">
                  {group.title}
                </Link>
              </h2>
              <p className="text-sm text-gray-700 dark:text-gray-300 mb-2">{group.description}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {group.metrics.map(metric => metric.label).join(' · ')}
              </p>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
